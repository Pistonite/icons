import type { Result } from "@pistonite/pure/result";
import {
    encode as pngEncodeRaw,
    decode as pngDecodeRaw,
    type DecodedPng,
    type ImageData,
} from "fast-png";

import type { PistconErr } from "#defs";

import { base64Decode } from "./base64.ts";
import { RgbaArray } from "./rgba.ts";

/**
 * Decode PNG bytes into an RGBA array, with each pixel packed as 0xRRGGBBAA.
 *
 * Every color type and bit depth is converted to 8-bit RGBA:
 * - 16-bit samples are reduced to 8-bit with `v >> 8`
 * - 1/2/4-bit greyscale samples are scaled up to the full 0-255 range
 * - indexed colors are looked up in the palette (with alpha from tRNS)
 * - for greyscale/truecolor, a pixel matching the tRNS key color gets alpha 0
 */
export const pngDecode = (pngBytes: Uint8Array): Result<RgbaArray, PistconErr> => {
    if (pngBytes.byteLength > 10_485_760) {
        return { err: "png_size_too_big" };
    }
    let png: DecodedPng;
    try {
        png = pngDecodeRaw(pngBytes);
    } catch (e) {
        if (!import.meta.vitest) {
            console.error(e);
        }
        return { err: "png_decode_error" };
    }
    const { width, height, depth, channels, data, palette, transparency } = png;
    if (depth !== 1 && depth !== 2 && depth !== 4 && depth !== 8 && depth !== 16) {
        return { err: "png_decode_unsupported_bitdepth" };
    }

    // sub-byte depths are only allowed for 1-channel (greyscale and indexed) images,
    // and fast-png keeps them packed, with each row padded to a whole byte
    const rowStride = depth < 8 ? Math.ceil((width * depth) / 8) : width * channels;
    const sampleMask = (1 << depth) - 1;
    const sample = (x: number, y: number, channel: number): number => {
        if (depth >= 8) {
            return data[y * rowStride + x * channels + channel];
        }
        const bit = x * depth;
        const byte = data[y * rowStride + (bit >> 3)];
        return (byte >> (8 - depth - (bit & 7))) & sampleMask;
    };
    const to8 =
        depth === 16
            ? (v: number) => v >> 8
            : depth === 8
              ? (v: number) => v
              : (v: number) => ((v * 255) / sampleMask) | 0;

    const out = new Uint32Array(width * height);
    const pack = (r: number, g: number, b: number, a: number) =>
        ((a << 24) | (b << 16) | (g << 8) | r) >>> 0;

    if (palette) {
        // indexed color; entries have alpha only if there was a tRNS chunk
        for (let y = 0; y < height; y++) {
            for (let x = 0; x < width; x++) {
                const color = palette[sample(x, y, 0)];
                if (!color) {
                    return { err: "png_decode_invalid_palette" };
                }
                const [r, g, b, a = 255] = color;
                out[y * width + x] = pack(r, g, b, a);
            }
        }
        return { val: new RgbaArray(width, out) };
    }

    switch (channels) {
        case 1: {
            const key = transparency?.[0];
            for (let y = 0; y < height; y++) {
                for (let x = 0; x < width; x++) {
                    const v = sample(x, y, 0);
                    const g = to8(v);
                    out[y * width + x] = pack(g, g, g, v === key ? 0 : 255);
                }
            }
            break;
        }
        case 2: {
            for (let y = 0; y < height; y++) {
                for (let x = 0; x < width; x++) {
                    const g = to8(sample(x, y, 0));
                    out[y * width + x] = pack(g, g, g, to8(sample(x, y, 1)));
                }
            }
            break;
        }
        case 3: {
            const hasKey = transparency !== undefined && transparency.length >= 3;
            for (let y = 0; y < height; y++) {
                for (let x = 0; x < width; x++) {
                    const r = sample(x, y, 0);
                    const g = sample(x, y, 1);
                    const b = sample(x, y, 2);
                    const isKey =
                        hasKey &&
                        r === transparency[0] &&
                        g === transparency[1] &&
                        b === transparency[2];
                    out[y * width + x] = pack(to8(r), to8(g), to8(b), isKey ? 0 : 255);
                }
            }
            break;
        }
        case 4: {
            for (let y = 0; y < height; y++) {
                for (let x = 0; x < width; x++) {
                    out[y * width + x] = pack(
                        to8(sample(x, y, 0)),
                        to8(sample(x, y, 1)),
                        to8(sample(x, y, 2)),
                        to8(sample(x, y, 3)),
                    );
                }
            }
            break;
        }
        default:
            return { err: "png_decode_unsupported_channels" };
    }
    return { val: new RgbaArray(width, out) };
};

/**
 * Encode to 8-bit PNG.
 *
 * If `indexed` is true, the PNG will have a palette and 1 byte per pixel, which is smaller and
 * faster to encode and produces smaller binaries.
 * Images with more than 256 colors can't be indexed, and are encoded as RGBA.
 *
 * If `indexed` is false, it's always encoded as RGBA, for better compatibility.
 */
export const pngEncode = (rgba: RgbaArray, indexed: boolean): Result<Uint8Array, PistconErr> => {
    if (indexed) {
        const indexedData = toIndexedImageData(rgba);
        if (indexedData) {
            try {
                return { val: pngEncodeRaw(indexedData) };
            } catch (e) {
                console.error(e);
                console.warn("encoding to indexed png failed; falling back to rgba");
            }
        }
    }
    const { width, height } = rgba;
    const data = toRgbaBytes(rgba);
    try {
        return { val: pngEncodeRaw({ width, height, depth: 8, channels: 4, data }) };
    } catch (e) {
        console.error(e);
        return { err: "png_encode_error" };
    }
};

const toRgbaBytes = (rgba: RgbaArray): Uint8Array => {
    const data = new Uint8Array(rgba.data.length * 4);
    for (let i = 0; i < rgba.data.length; i++) {
        const px = rgba.data[i];
        data[i * 4] = px & 0xff;
        data[i * 4 + 1] = (px >> 8) & 0xff;
        data[i * 4 + 2] = (px >> 16) & 0xff;
        data[i * 4 + 3] = (px >> 24) & 0xff;
    }
    return data;
};

/** Returns undefined if there are too many colors */
const toIndexedImageData = (rgba: RgbaArray): ImageData | undefined => {
    const { width, height } = rgba;
    const colors: number[] = [];
    const indices = new Map<number, number>();
    const data = new Uint8Array(rgba.data.length);
    let lastPx: number | undefined;
    let index = 0;
    for (let i = 0; i < data.length; i++) {
        const px = rgba.data[i];
        // neighboring pixels are usually the same
        if (px !== lastPx) {
            lastPx = px;
            index = indices.get(px) ?? colors.length;
            if (index === colors.length) {
                if (index === 256) {
                    return undefined;
                }
                indices.set(px, index);
                colors.push(px);
            }
        }
        data[i] = index;
    }

    // fast-png only writes the alpha of the non-opaque colors, and the PNG decoder
    // applies them from the start of the palette, so those colors must come first
    const translucent = colors.filter((px) => px >>> 24 !== 255);
    const sorted = [...translucent, ...colors.filter((px) => px >>> 24 === 255)];
    if (sorted.some((px, i) => px !== colors[i])) {
        const newIndices = colors.map((px) => sorted.indexOf(px));
        for (let i = 0; i < data.length; i++) {
            data[i] = newIndices[data[i]];
        }
    }

    const palette = sorted.map((px) => {
        const rgb = [px & 0xff, (px >> 8) & 0xff, (px >> 16) & 0xff];
        // without alpha, fast-png will not write the (empty) alpha chunk
        return translucent.length ? [...rgb, px >>> 24] : rgb;
    });
    return { width, height, depth: 8, channels: 1, data, palette };
};

if (import.meta.vitest) {
    const { describe, it, expect } = import.meta.vitest;
    describe("pngDecode", async () => {
        const { default: expectedData } = await import("../../../test-data/png_test/expected.json");
        const fs = await import("node:fs");

        it.each(Object.entries(expectedData))(
            "decode test file %s",
            (fileName, { width, height, rgba }) => {
                const pngBytes = fs.readFileSync(
                    new URL(`../../../test-data/png_test/${fileName}`, import.meta.url),
                );
                const result = pngDecode(pngBytes);
                if ("err" in result) {
                    throw new Error(`failed to decode ${fileName}: ${result.err}`);
                }
                const image = result.val;
                expect(image.width).toBe(width);
                expect(image.height).toBe(height);

                const { val: expectedBytes } = base64Decode(rgba);
                if (!expectedBytes) {
                    throw new Error(`bad expected data for ${fileName}`);
                }
                const expected = new Uint32Array(
                    expectedBytes.buffer,
                    expectedBytes.byteOffset,
                    expectedBytes.byteLength / 4,
                );
                expect(image.data.length).toBe(width * height);
                // find the first mismatch so the failure message stays readable
                const index = image.data.findIndex((v, i) => v !== expected[i]);
                if (index !== -1) {
                    const hex = (v: number) => v.toString(16).padStart(8, "0");
                    throw new Error(
                        `pixel (${index % width}, ${Math.floor(index / width)}) mismatch: ` +
                            `got 0x${hex(image.data[index])}, expected 0x${hex(expected[index])}`,
                    );
                }
            },
        );

        it("should error on invalid data", () => {
            expect(pngDecode(new Uint8Array([1, 2, 3]))).toEqual({ err: "png_decode_error" });
        });
    });

    describe("pngEncode", () => {
        // color type is the byte at offset 25
        const INDEXED = 3;
        const RGBA = 6;
        const roundTrip = (width: number, pixels: number[], indexed: boolean): number => {
            const { val: bytes, err } = pngEncode(
                new RgbaArray(width, new Uint32Array(pixels)),
                indexed,
            );
            if (err) {
                throw new Error(err);
            }
            const decoded = pngDecode(bytes);
            expect(decoded.val?.width).toBe(width);
            expect(Array.from(decoded.val?.data ?? [])).toEqual(pixels);
            return bytes[25];
        };
        const opaque = (count: number) => Array.from({ length: count }, (_, i) => 0xff000000 + i);

        it.each([
            ["opaque", [0xff112233, 0xff445566, 0xff112233, 0xff778899]],
            ["transparent first", [0, 0xff445566, 0xff112233, 0]],
            ["transparent after opaque", [0xff112233, 0xff445566, 0, 0xff112233]],
            ["translucent", [0xff112233, 0x80445566, 0, 0x01778899]],
            ["one color", [0, 0, 0, 0]],
        ])("should round trip: %s", (_, pixels) => {
            expect(roundTrip(2, pixels, false)).toBe(RGBA);
            expect(roundTrip(2, pixels, true)).toBe(INDEXED);
        });

        it("should use RGBA if there are too many colors to index", () => {
            expect(roundTrip(16, opaque(256), true)).toBe(INDEXED);
            expect(roundTrip(1, opaque(257), true)).toBe(RGBA);
        });
    });
}
