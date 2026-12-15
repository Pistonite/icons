import type { Result, Void} from "@pistonite/pure/result";
import type { PistconErr, PistconLibraryConfig } from "pistcon-core";
import { appCoreMain } from "pistcon-app-core";

import { loadCachedLibraryConfig, saveCachedLibraryConfig } from "./library_cache.ts";
import { httpGetNoCache, httpPostJson } from "./util.ts";

const loadIconLibraryConfig = async (
    signal: AbortSignal,
): Promise<Result<PistconLibraryConfig, PistconErr>> => {
    return httpGetNoCache(
        "/api/library.json",
        async (response) => (await response.json()) as PistconLibraryConfig,
        signal,
    );
};

const loadIconLibraryConfigHash = async (): Promise<string> => {
    const result = await httpGetNoCache("/api/library.json.sha256", async (response) => (await response.text()).trim());
    return result.val || "";
};

const saveIconLibraryConfig = async (config: PistconLibraryConfig): Promise<Void<PistconErr>> => {
    if (!import.meta.env.DEV) {
        return {};
    }
    // post the config to the dev server
    const { configJson, iconsJson, modifiersJson } = config;
    const payload = JSON.stringify({ configJson, iconsJson, modifiersJson });
    const result = await httpPostJson("/api-dev/save-library", payload);
    if (result.err) {
        return result;
    }
    return {};
};


void appCoreMain(document.getElementById("-root-") as HTMLDivElement, {
    isLocalDev: () => import.meta.env.DEV,
    loadIconLibraryConfigCached: loadCachedLibraryConfig,
    loadIconLibraryConfig,
    loadIconLibraryConfigHash,
    saveIconLibraryConfigCached: saveCachedLibraryConfig,
    saveIconLibraryConfig,
});
