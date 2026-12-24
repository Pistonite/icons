import { tryCatch, type Result, type Void } from "@pistonite/pure/result";
import { create } from "zustand";

import {
    configLoad,
    type PistconColorConfig,
    rgbaToHex,
    type NativeHost,
    type PistconErr,
    type PistconLibrary,
    type PistconLibraryConfig,
    NUM_PALETTE_COLORS,
    type PistconPaletteConfig,
} from "pistcon-core";

import { log } from "./util.ts";

export interface LibraryStore {
    /** The current library. Empty until initLibraryStore loads it */
    library: PistconLibrary;
    setLibrary: (library: PistconLibrary) => void;
    setColor: (name: string, outline: number, fill: number) => void,
    setPalette: (name: string, index: number, colorName: string) => void,
}

export const useLibraryStore = create<LibraryStore>()((set) => ({
    library: { colors: {}, colorConfig: [],palettes: {}, paletteConfig: [],tags: [], icons: {}, modifiers: {} },
    setLibrary: (library) => set({ library }),
    setColor: (name, outline, fill) => {
        set(({ library }) => {
            if (!(name in library.colors)) {
                return {};
            }
            const colorConfig: PistconColorConfig[] = library.colorConfig.map((config) => {
                if (config.name === name) {
                    return { outline: "#" + rgbaToHex(outline), fill: "#" + rgbaToHex(fill), name };
                } else {
                    return config;
                }
            });
            const colors = {
                ...library.colors,
                [name]: { outline, fill }
            };
            return {
                library: { ...library, colors, colorConfig }
            }
        });
    },
    setPalette: (name, index, colorName) => {
        set(({ library }) => {
            if (!(name in library.palettes)) {
                return {};
            }
            if (index < 0 || index >= NUM_PALETTE_COLORS) {
                return {};
            }
            if (!(colorName in library.colors)) {
                return {};
            }
            const paletteConfig: PistconPaletteConfig[] = library.paletteConfig.map((config) => {
                if (config.name === name) {
                    const colors = config.colors.map((currColor, i) => i === index ? colorName : currColor);
                    return {name, colors};
                } else {
                    return config;
                }
            });
            const palette = library.palettes[name].map((currColor, i) => i === index?
            library.colors[colorName]
            : currColor);
            const palettes = {
                ...library.palettes,
                [name]: palette
            };
            return {
                library: { ...library, palettes, paletteConfig }
            }
        })
    }
}));

/**
 * Load the library into the store, from the IndexedDB cache if possible,
 * then from the server if the cache is missing or stale.
 *
 * If the cache was loaded but the server can't provide a usable update (for example, when offline),
 * the cached library is kept and this is still a success.
 */
export const initLibraryStore = async (host: NativeHost): Promise<Void<PistconErr>> => {
    log.info("initializing icon library");
    // start the requests first, so they run while the cache is being read
    const abortController = new AbortController();
    const configPromise = host.loadIconLibraryConfig(abortController.signal);
    const sha256Promise = host.loadIconLibraryConfigHash();

    const cachedConfig = await host.loadIconLibraryConfigCached();
    let isCacheLoaded = false;
    if (cachedConfig) {
        const loaded = loadIntoStore(cachedConfig);
        if (loaded.err) {
            log.warn("ignoring bad library cache: " + loaded.err);
        } else {
            isCacheLoaded = true;
            const sha256 = await sha256Promise;
            if (sha256 === cachedConfig.sha256) {
                // up to date, no need for the full response
                abortController.abort();
                log.info("icon library loaded from cache");
                return {};
            }
            log.info("icon library is outdated, updating!");
        }
    }

    const updated = await updateFromServer(host, configPromise);
    if (updated.err && isCacheLoaded) {
        log.warn("failed to update icon library: " + updated.err + "; using cached version");
        return {};
    } else if (!updated.err) {
        log.info("icon library updated");
    }

    return updated;
};

const updateFromServer = async (
    host: NativeHost,
    configPromise: Promise<Result<PistconLibraryConfig, PistconErr>>,
): Promise<Void<PistconErr>> => {
    const config = await configPromise;
    if (config.err) {
        return config;
    }
    const loaded = loadIntoStore(config.val);
    if (loaded.err) {
        return loaded;
    }
    // the cache is only for the next visit, don't block on writing it
    void host.saveIconLibraryConfigCached(config.val);
    return {};
};

const loadIntoStore = (config: PistconLibraryConfig): Void<PistconErr> => {
    const library = tryCatch(() => configLoad(config.version, config.data));
    if (library.err) {
        console.error(library.err);
        return { err: "config_bad_format" };
    }
    if (library.val.err) {
        return library.val;
    }
    useLibraryStore.getState().setLibrary(library.val.val);
    return {};
};
