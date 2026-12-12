
import { Result } from "@pistonite/pure/result";
import { decode as pngDecodeRaw, type DecodedPng } from "fast-png";


import { PistconErr } from "../error";
import { RgbaArray } from "./rgba";

export const pngDecode = (pngBytes: Uint8Array): Result<RgbaArray, PistconErr> => {
    if (pngBytes.byteLength > 10_485_760) {
        return { err: "png_size_too_big" };
    }
    let png: DecodedPng;
    try{
        png = pngDecodeRaw(pngBytes);
    }catch(e) {
        console.error(e);
        return {err: "png_decode_error"};
    }

}

if (import.meta.vitest) {
    const { describe, it, expect } = import.meta.vitest;
    describe("pngDecode", async () => {
        const {default: expectedData} =  await import("./png_test/expected.json");
        const fs = await import("node:fs");
        it.each(Object.entries(expectedData))("decode test file %s", (fileName, {width, height, rgba}) => {
        })
        it("should load the data", () => {
            expect(Object.keys(expectedData).length).toBe(32);
        })
    });
}
