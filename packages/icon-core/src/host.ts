import type { Result, Void } from "@pistonite/pure/result";

import type { PistconErr } from "#defs";
import type { PistconLibraryConfig, PistconLibraryConfigData } from "#config";

export interface NativeHost {
    // /** Import a PNG image to the maker. Return encoded PNG bytes */
    // importPngImage(): Promise<Result<Uint8Array, PistconErr>>;
    // /** Export a PNG image. Data is encoded PNG bytes */
    // exportPngImage(data: Uint8Array): Promise<Void<PistconErr>>;
    //
    /** Check if host is running in local development */
    isLocalDev(): boolean;

    /** Load the icon builtin library data from cache (i.e. fast) */
    loadIconLibraryConfigCached(): Promise<PistconLibraryConfig | undefined>;
    /** Load the icon builtin library data (i.e. slow) */
    loadIconLibraryConfig(signal: AbortSignal): Promise<Result<PistconLibraryConfig, PistconErr>>;
    /** Load the icon builtin library hash */
    loadIconLibraryConfigHash(): Promise<string>;
    /** Save the loaded icon library to cache */
    saveIconLibraryConfigCached(config: PistconLibraryConfig): Promise<void>;
    /** Save the icon builtin library data (only called in local development mode) */
    saveIconLibraryConfig(config: PistconLibraryConfigData): Promise<Void<PistconErr>>;

    // TODO: config API
    // loadConfig()
    // saveConfig()
    // importConfig()
    // exportConfig()
}
