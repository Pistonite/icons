import { describe, it, expect } from "mono-dev/vitest";

import { ICON_SIZE, type PistconPalette } from "#defs";

import { RgbaArray } from "./rgba.ts";

import { nibFromRgba, nibToRgba } from "./nib.ts";

// 0xAABBGGRR
const PALETTE: PistconPalette = {
    data: [
        { outline: 0xff028022, fill: 0xff038033 },
        { outline: 0xff048044, fill: 0xff058055 },
        { outline: 0xff068066, fill: 0xff078077 },
        { outline: 0xff088088, fill: 0xff098099 },
        { outline: 0xff0a80aa, fill: 0xff0b80bb },
        { outline: 0xff0c80cc, fill: 0xff0d80dd },
        { outline: 0xff0e80ee, fill: 0xff0f80ff },
    ],
};
// index 0 is transparent, 1..14 are palette entries
const COLORS = [0, ...PALETTE.data.flatMap((c) => (c ? [c.outline, c.fill] : [0, 0]))];
// f returns an index into COLORS
const makeImage = (f: (x: number, y: number) => number) => {
    const data = new Uint32Array(ICON_SIZE * ICON_SIZE);
    for (let y = 0; y < ICON_SIZE; y++) {
        for (let x = 0; x < ICON_SIZE; x++) {
            data[y * ICON_SIZE + x] = COLORS[f(x, y)];
        }
    }
    return new RgbaArray(ICON_SIZE, data);
};
const roundTrip = (image: RgbaArray) => {
    const serialized = nibFromRgba(image, PALETTE);
    if ("err" in serialized) {
        throw new Error(`serialize failed: ${serialized.err}`);
    }
    const deserialized = nibToRgba(serialized.val, PALETTE);
    if ("err" in deserialized) {
        throw new Error(`deserialize failed: ${deserialized.err}`);
    }
    expect(deserialized.val.width).toBe(ICON_SIZE);
    expect(deserialized.val.height).toBe(ICON_SIZE);
    const index = deserialized.val.data.findIndex((v, i) => v !== image.data[i]);
    expect(index).toBe(-1);
};

describe("nib round trip", () => {
    it("all transparent", () => {
        roundTrip(makeImage(() => 0));
    });
    it("all one color", () => {
        roundTrip(makeImage(() => 3));
    });
    // every way to label the 4 quadrants with up to 4 values, at multiple scales
    const quadCases: [string, number][] = [];
    for (let p = 0; p < 256; p++) {
        const labels = [p & 3, (p >> 2) & 3, (p >> 4) & 3, (p >> 6) & 3];
        for (const scale of [1, 2, 8, 32]) {
            quadCases.push([labels.join(""), scale]);
        }
    }
    it.each(quadCases)("quadrants %s at scale %i", (labels, scale) => {
        const values = [0, 5, 9, 14];
        roundTrip(
            makeImage((x, y) => {
                const q = (Math.floor(x / scale) & 1) + 2 * (Math.floor(y / scale) & 1);
                return values[Number(labels[q])];
            }),
        );
    });
    it("pseudo-random images", () => {
        let seed = 12345;
        const rand = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff);
        for (let t = 0; t < 100; t++) {
            const colors = 1 + (t % 15);
            const cell = 1 << (t % 6);
            const cells = new Map<number, number>();
            roundTrip(
                makeImage((x, y) => {
                    const key = Math.floor(y / cell) * ICON_SIZE + Math.floor(x / cell);
                    let v = cells.get(key);
                    if (v === undefined) {
                        v = rand() % colors;
                        cells.set(key, v);
                    }
                    return v;
                }),
            );
        }
    });
});

describe("nibToRgba", () => {
    it("errors on bad control code", () => {
        expect(nibToRgba(new Uint8Array([0b1110]), PALETTE)).toEqual({
            err: "nib_bad_control",
        });
    });
});
