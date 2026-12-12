import type { Result, Void } from "@pistonite/pure/result";

import type { PistconErr } from "./error.ts";
import { PistconLibraryData } from "./codec/defs.ts";

export interface NativeHost {
    /** Import a PNG image to the maker. Return encoded PNG bytes */
    importPngImage(): Promise<Result<Uint8Array, PistconErr>>;
    /** Export a PNG image. Data is encoded PNG bytes */
    exportPngImage(data: Uint8Array): Promise<Void<PistconErr>>;

    /** Check if host is running in local development */
    isLocalDev(): boolean;

    /** Load the icon builtin library data */
    loadIconLibrary(): Promise<PistconLibraryData>;
    /** Save the icon builtin library data (only called in local development mode) */
    saveIconLibrary(): Promise<PistconLibraryData>;

    // TODO: config API
    // loadConfig()
    // saveConfig()
    // importConfig()
    // exportConfig()
}
