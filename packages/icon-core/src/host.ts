import type { Result, Void } from "@pistonite/pure/result";

import type { PistconErr } from "./error.ts";

export interface NativeHost {
    /** Import a PNG image to the maker. Return encoded PNG bytes */
    importPngImage(): Promise<Result<Uint8Array, PistconErr>>,
    /** Export a PNG image. Data is encoded PNG bytes */
    exportPngImage(data: Uint8Array): Promise<Void<PistconErr>>,

    // TODO: config API
    // loadConfig()
    // saveConfig()
    // importConfig()
    // exportConfig()
}
