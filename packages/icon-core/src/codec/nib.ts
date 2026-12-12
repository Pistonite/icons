import type { Result, Void } from "@pistonite/pure/result";

import type { PistconErr } from "../error.ts";
import { RgbaArray } from "./rgba.ts";
import type { PistconPalette } from "./defs.ts";

/** Number of pixels of the image (64x64) */
const SIZE = 64;

export const Nibs = {
    Transparent: 0b0000,
    Escape: 0b0001, // Unused
    Palette1_0: 0b0010,
    Palette1_1: 0b0011,
    Palette2_0: 0b0100,
    Palette2_1: 0b0101,
    Palette3_0: 0b0110,
    Palette3_1: 0b0111,
    Palette4_0: 0b1000,
    Palette4_1: 0b1001,
    Palette5_0: 0b1010,
    Palette5_1: 0b1011,
    Palette6_0: 0b1100,
    Palette6_1: 0b1101,
    Palette7_0: 0b1110,
    Palette7_1: 0b1111,
} as const;
// oxlint-disable-next-line mono-dev/no-keyof-typeof-alias
export type NibType = keyof typeof Nibs;
export type Nib = (typeof Nibs)[NibType];
export type NonEscNib = (typeof Nibs)[Exclude<NibType, "Transparent" | "Escape">];

const PatternControlCodes = {
    AllSame: 0,
    Two_0001: 0b0001,
    Two_0010: 0b0010,
    Two_0011: 0b0011,
    Two_0100: 0b0100,
    Two_0101: 0b0101,
    Two_0110: 0b0110,
    Two_0111: 0b0111,
    Three_0012: 0b1000,
    Three_0102: 0b1001,
    Three_0120: 0b1010,
    Three_1002: 0b1011,
    Three_1020: 0b1100,
    Three_1200: 0b1101,
    Four: 0b1111,
} as const;

export const nibFromRgba = (
    rgba: RgbaArray,
    palette: PistconPalette
): Result<Uint8Array, PistconErr> => {
    if (rgba.width !== SIZE || rgba.height !== SIZE) {
        return { err: "nib_bad_dimension" };
    }
    const rgbaToNibMap = nibCreateRgbaToNibMap(palette);
    if (rgbaToNibMap.err) {
        return rgbaToNibMap;
    }
    const rgbaToNibMapVal=rgbaToNibMap.val;
    
    // serialize the raw pattern
    const raw = new Uint8Array(SIZE * SIZE);
    for (let i = 0; i < rgba.data.length; i++) {
        const px = rgba.data[i];
        const a = px >>> 24;
        if (a === 0) {
            raw[i] = Nibs.Transparent;
        } else {
            const nib = rgbaToNibMapVal[px] || Nibs.Transparent;
            raw[i] = nib;
        }
    }

    const stream: NibStream = {
        data: new Uint8Array(2048),
        nibIndex: 0,
    };
    nibStreamSerializeRecur(stream, raw, 0, 0, SIZE);
    return { val: nibStreamDone(stream) };
};

// prettier-ignore
const nibCreateRgbaToNibMap = (palette: PistconPalette): Result<Record<number, Nib>, PistconErr> => {
    const out: Record<number, Nib> = { };
    let nib = Nibs.Palette1_0;
    for (let i =0;i<7;i++) {
        const n1 = palette.data[i]?.outline;
        if (n1) {
            if (out[n1]) return { err: "nib_bad_palette" };
            out[n1] = nib;
        }
        const n2 = palette.data[i]?.fill;
        if (n2) {
            if (out[n2]) return { err: "nib_bad_palette" };
            out[n2] = (nib + 1) as Nib;
        }
        nib += 2;
    } 
    return { val: out };
}

export const nibToRgba = (
    nib: Uint8Array,
    palette: PistconPalette
): Result<RgbaArray, PistconErr> => {
    const stream: NibStream = {
        data: nib,
        nibIndex: 0,
    };
    try {
        const rgba = new RgbaArray(SIZE, new Uint32Array(SIZE * SIZE));
        const result = nibStreamDeserializeRecur(stream, rgba, nibCreateNibToRgbaMap(palette), 0, 0, SIZE);
        if (result.err) {
            return result;
        }
        return { val: rgba };
    } catch (e) {
        console.error(e);
        return { err: "nib_bad_data" };
    }
};

// prettier-ignore
const nibCreateNibToRgbaMap = (palette: PistconPalette): Record<NonEscNib, number> => {
    return {
        [Nibs.Palette1_0]: palette.data[0]?.outline || 0,
        [Nibs.Palette1_1]: palette.data[0]?.fill || 0,
        [Nibs.Palette2_0]: palette.data[1]?.outline || 0,
        [Nibs.Palette2_1]: palette.data[1]?.fill || 0,
        [Nibs.Palette3_0]: palette.data[2]?.outline || 0,
        [Nibs.Palette3_1]: palette.data[2]?.fill || 0,
        [Nibs.Palette4_0]: palette.data[3]?.outline || 0,
        [Nibs.Palette4_1]: palette.data[3]?.fill || 0,
        [Nibs.Palette5_0]: palette.data[4]?.outline || 0,
        [Nibs.Palette5_1]: palette.data[4]?.fill || 0,
        [Nibs.Palette6_0]: palette.data[5]?.outline || 0,
        [Nibs.Palette6_1]: palette.data[5]?.fill || 0,
        [Nibs.Palette7_0]: palette.data[6]?.outline || 0,
        [Nibs.Palette7_1]: palette.data[6]?.fill || 0,
    };
}

const nibStreamSerializeRecur = (
    stream: NibStream,
    raw: Uint8Array,
    x: number,
    y: number,
    block: number,
) => {
    if (block === 1) {
        nibStreamWrite(stream, raw[y * SIZE + x] as Nib);
        return;
    }
    const half = block >> 1;
    const { aEQb, aEQc, aEQd, bEQc, bEQd, cEQd } = nibCompare(raw, x, y, block);

    // quadrants:
    // ab
    // cd
    const A = 0;
    const B = 1;
    const C = 2;
    const D = 3;
    // write the control code, then each distinct quadrant in the order
    // of the labels in the pattern (0, 1, 2, 3)
    const emit = (code: Nib, ...quadrants: number[]) => {
        nibStreamWrite(stream, code);
        for (const q of quadrants) {
            nibStreamSerializeRecur(stream, raw, x + (q & 1) * half, y + (q >> 1) * half, half);
        }
    };

    if (aEQb) {
        if (aEQc) {
            if (aEQd) {
                // 00
                // 00
                return emit(PatternControlCodes.AllSame, A);
            }
            // 00
            // 01
            return emit(PatternControlCodes.Two_0001, A, D);
        }
        if (aEQd) {
            // 00
            // 10
            return emit(PatternControlCodes.Two_0010, A, C);
        }
        if (cEQd) {
            // 00
            // 11
            return emit(PatternControlCodes.Two_0011, A, C);
        }
        // 00
        // 12
        return emit(PatternControlCodes.Three_0012, A, C, D);
    }
    // a != b
    if (aEQc) {
        if (aEQd) {
            // 01
            // 00
            return emit(PatternControlCodes.Two_0100, A, B);
        }
        if (bEQd) {
            // 01
            // 01
            return emit(PatternControlCodes.Two_0101, A, B);
        }
        // 01
        // 02
        return emit(PatternControlCodes.Three_0102, A, B, D);
    }
    // a != b, a != c
    if (aEQd) {
        if (bEQc) {
            // 01
            // 10
            return emit(PatternControlCodes.Two_0110, A, B);
        }
        // 01
        // 20
        return emit(PatternControlCodes.Three_0120, A, B, C);
    }
    // a != b, a != c, a != d
    if (bEQc) {
        if (bEQd) {
            // 01
            // 11
            return emit(PatternControlCodes.Two_0111, A, B);
        }
        // 01    10
        // 12 -> 02
        return emit(PatternControlCodes.Three_1002, B, A, D);
    }
    if (bEQd) {
        // 01    10
        // 21 -> 20
        return emit(PatternControlCodes.Three_1020, B, A, C);
    }
    if (cEQd) {
        // 01    12
        // 22 -> 00
        return emit(PatternControlCodes.Three_1200, C, A, B);
    }
    // 01
    // 23
    return emit(PatternControlCodes.Four, A, B, C, D);
};

interface NibRawCompareResult {
    aEQb: boolean;
    aEQc: boolean;
    aEQd: boolean;
    bEQc: boolean;
    bEQd: boolean;
    cEQd: boolean;
}

/**
 * Compare the 4 quadrants (a b / c d) of the block of size `block` at (x, y),
 * where each quadrant has size `block / 2`.
 *
 * Does a single pass over the 4 quadrants at the same time, and stops
 * as soon as all 6 pairs are known to differ.
 */
const nibCompare = (raw: Uint8Array, x: number, y: number, block: number): NibRawCompareResult => {
    let aEQb = true;
    let aEQc = true;
    let aEQd = true;
    let bEQc = true;
    let bEQd = true;
    let cEQd = true;
    const half = block >> 1;
    let iA = y * SIZE + x;
    const offB = half;
    const offC = half * SIZE;
    const offD = offC + half;
    for (let row = 0; row < half; row++, iA += SIZE) {
        for (let i = iA, end = iA + half; i < end; i++) {
            const a = raw[i];
            const b = raw[i + offB];
            const c = raw[i + offC];
            const d = raw[i + offD];
            aEQb &&= a === b;
            aEQc &&= a === c;
            aEQd &&= a === d;
            bEQc &&= b === c;
            bEQd &&= b === d;
            cEQd &&= c === d;
            if (!(aEQb || aEQc || aEQd || bEQc || bEQd || cEQd)) {
                return { aEQb, aEQc, aEQd, bEQc, bEQd, cEQd };
            }
        }
    }
    return { aEQb, aEQc, aEQd, bEQc, bEQd, cEQd };
};

const nibStreamDeserializeRecur = (
    stream: NibStream,
    rgba: RgbaArray,
    palette: Partial<Record<NonEscNib, number>>,
    x: number,
    y: number,
    block: number,
): Void<PistconErr> => {
    if (block === 1) {
        const nib = nibStreamRead(stream);
        const pixel = palette[nib as NonEscNib] || 0;
        rgba.set(x, y, pixel);
        return {};
    }
    const half = block >> 1;
    // quadrants:
    // ab
    // cd
    const ax = x;
    const ay = y;
    const bx = x + half;
    const by = y;
    const cx = x;
    const cy = y + half;
    const dx = x + half;
    const dy = y + half;
    let result: Void<PistconErr>;

    // the distinct quadrants are in the stream in the order of the labels,
    // the rest are copied
    switch (nibStreamRead(stream)) {
        case PatternControlCodes.AllSame: {
            // 00
            // 00
            result = nibStreamDeserializeRecur(stream, rgba, palette, ax, ay, half);
            if (result.err) {
                return result;
            }
            rgba.drawData(rgba, ax, ay, bx, by, half, half);
            rgba.drawData(rgba, ax, ay, cx, cy, half, half);
            rgba.drawData(rgba, ax, ay, dx, dy, half, half);
            return {};
        }
        case PatternControlCodes.Two_0001: {
            // 00
            // 01
            result = nibStreamDeserializeRecur(stream, rgba, palette, ax, ay, half);
            if (result.err) {
                return result;
            }
            result = nibStreamDeserializeRecur(stream, rgba, palette, dx, dy, half);
            if (result.err) {
                return result;
            }
            rgba.drawData(rgba, ax, ay, bx, by, half, half);
            rgba.drawData(rgba, ax, ay, cx, cy, half, half);
            return {};
        }
        case PatternControlCodes.Two_0010: {
            // 00
            // 10
            result = nibStreamDeserializeRecur(stream, rgba, palette, ax, ay, half);
            if (result.err) {
                return result;
            }
            result = nibStreamDeserializeRecur(stream, rgba, palette, cx, cy, half);
            if (result.err) {
                return result;
            }
            rgba.drawData(rgba, ax, ay, bx, by, half, half);
            rgba.drawData(rgba, ax, ay, dx, dy, half, half);
            return {};
        }
        case PatternControlCodes.Two_0011: {
            // 00
            // 11
            result = nibStreamDeserializeRecur(stream, rgba, palette, ax, ay, half);
            if (result.err) {
                return result;
            }
            result = nibStreamDeserializeRecur(stream, rgba, palette, cx, cy, half);
            if (result.err) {
                return result;
            }
            rgba.drawData(rgba, ax, ay, bx, by, half, half);
            rgba.drawData(rgba, cx, cy, dx, dy, half, half);
            return {};
        }
        case PatternControlCodes.Two_0100: {
            // 01
            // 00
            result = nibStreamDeserializeRecur(stream, rgba, palette, ax, ay, half);
            if (result.err) {
                return result;
            }
            result = nibStreamDeserializeRecur(stream, rgba, palette, bx, by, half);
            if (result.err) {
                return result;
            }
            rgba.drawData(rgba, ax, ay, cx, cy, half, half);
            rgba.drawData(rgba, ax, ay, dx, dy, half, half);
            return {};
        }
        case PatternControlCodes.Two_0101: {
            // 01
            // 01
            result = nibStreamDeserializeRecur(stream, rgba, palette, ax, ay, half);
            if (result.err) {
                return result;
            }
            result = nibStreamDeserializeRecur(stream, rgba, palette, bx, by, half);
            if (result.err) {
                return result;
            }
            rgba.drawData(rgba, ax, ay, cx, cy, half, half);
            rgba.drawData(rgba, bx, by, dx, dy, half, half);
            return {};
        }
        case PatternControlCodes.Two_0110: {
            // 01
            // 10
            result = nibStreamDeserializeRecur(stream, rgba, palette, ax, ay, half);
            if (result.err) {
                return result;
            }
            result = nibStreamDeserializeRecur(stream, rgba, palette, bx, by, half);
            if (result.err) {
                return result;
            }
            rgba.drawData(rgba, ax, ay, dx, dy, half, half);
            rgba.drawData(rgba, bx, by, cx, cy, half, half);
            return {};
        }
        case PatternControlCodes.Two_0111: {
            // 01
            // 11
            result = nibStreamDeserializeRecur(stream, rgba, palette, ax, ay, half);
            if (result.err) {
                return result;
            }
            result = nibStreamDeserializeRecur(stream, rgba, palette, bx, by, half);
            if (result.err) {
                return result;
            }
            rgba.drawData(rgba, bx, by, cx, cy, half, half);
            rgba.drawData(rgba, bx, by, dx, dy, half, half);
            return {};
        }
        case PatternControlCodes.Three_0012: {
            // 00
            // 12
            result = nibStreamDeserializeRecur(stream, rgba, palette, ax, ay, half);
            if (result.err) {
                return result;
            }
            result = nibStreamDeserializeRecur(stream, rgba, palette, cx, cy, half);
            if (result.err) {
                return result;
            }
            result = nibStreamDeserializeRecur(stream, rgba, palette, dx, dy, half);
            if (result.err) {
                return result;
            }
            rgba.drawData(rgba, ax, ay, bx, by, half, half);
            return {};
        }
        case PatternControlCodes.Three_0102: {
            // 01
            // 02
            result = nibStreamDeserializeRecur(stream, rgba, palette, ax, ay, half);
            if (result.err) {
                return result;
            }
            result = nibStreamDeserializeRecur(stream, rgba, palette, bx, by, half);
            if (result.err) {
                return result;
            }
            result = nibStreamDeserializeRecur(stream, rgba, palette, dx, dy, half);
            if (result.err) {
                return result;
            }
            rgba.drawData(rgba, ax, ay, cx, cy, half, half);
            return {};
        }
        case PatternControlCodes.Three_0120: {
            // 01
            // 20
            result = nibStreamDeserializeRecur(stream, rgba, palette, ax, ay, half);
            if (result.err) {
                return result;
            }
            result = nibStreamDeserializeRecur(stream, rgba, palette, bx, by, half);
            if (result.err) {
                return result;
            }
            result = nibStreamDeserializeRecur(stream, rgba, palette, cx, cy, half);
            if (result.err) {
                return result;
            }
            rgba.drawData(rgba, ax, ay, dx, dy, half, half);
            return {};
        }
        case PatternControlCodes.Three_1002: {
            // 10
            // 02
            result = nibStreamDeserializeRecur(stream, rgba, palette, bx, by, half);
            if (result.err) {
                return result;
            }
            result = nibStreamDeserializeRecur(stream, rgba, palette, ax, ay, half);
            if (result.err) {
                return result;
            }
            result = nibStreamDeserializeRecur(stream, rgba, palette, dx, dy, half);
            if (result.err) {
                return result;
            }
            rgba.drawData(rgba, bx, by, cx, cy, half, half);
            return {};
        }
        case PatternControlCodes.Three_1020: {
            // 10
            // 20
            result = nibStreamDeserializeRecur(stream, rgba, palette, bx, by, half);
            if (result.err) {
                return result;
            }
            result = nibStreamDeserializeRecur(stream, rgba, palette, ax, ay, half);
            if (result.err) {
                return result;
            }
            result = nibStreamDeserializeRecur(stream, rgba, palette, cx, cy, half);
            if (result.err) {
                return result;
            }
            rgba.drawData(rgba, bx, by, dx, dy, half, half);
            return {};
        }
        case PatternControlCodes.Three_1200: {
            // 12
            // 00
            result = nibStreamDeserializeRecur(stream, rgba, palette, cx, cy, half);
            if (result.err) {
                return result;
            }
            result = nibStreamDeserializeRecur(stream, rgba, palette, ax, ay, half);
            if (result.err) {
                return result;
            }
            result = nibStreamDeserializeRecur(stream, rgba, palette, bx, by, half);
            if (result.err) {
                return result;
            }
            rgba.drawData(rgba, cx, cy, dx, dy, half, half);
            return {};
        }
        case PatternControlCodes.Four: {
            // 01
            // 23
            result = nibStreamDeserializeRecur(stream, rgba, palette, ax, ay, half);
            if (result.err) {
                return result;
            }
            result = nibStreamDeserializeRecur(stream, rgba, palette, bx, by, half);
            if (result.err) {
                return result;
            }
            result = nibStreamDeserializeRecur(stream, rgba, palette, cx, cy, half);
            if (result.err) {
                return result;
            }
            result = nibStreamDeserializeRecur(stream, rgba, palette, dx, dy, half);
            if (result.err) {
                return result;
            }
            return {};
        }
        default:
            return { err: "nib_bad_control" };
    }
};

interface NibStream {
    data: Uint8Array;
    nibIndex: number;
}
const nibStreamRead = (stream: NibStream): Nib => {
    const i = stream.nibIndex++;
    const byteI = i >> 1;
    // not checking on purpose - for performance
    const byte = stream.data[byteI];
    if (i % 2 === 0) {
        return (byte & 0xf) as Nib;
    }
    return ((byte & 0xf0) >> 4) as Nib;
};
const nibStreamWrite = (stream: NibStream, value: Nib) => {
    const i = stream.nibIndex++;
    const byteI = i >> 1;
    if (stream.data.byteLength === byteI) {
        const bigger = new Uint8Array(Math.max(2048, stream.data.byteLength * 2));
        bigger.set(stream.data);
        stream.data = bigger;
    }
    if (i % 2 === 0) {
        return (stream.data[byteI] = value);
    }
    return (stream.data[byteI] |= value << 4);
};
const nibStreamDone = (stream: NibStream): Uint8Array => {
    return stream.data.subarray(0, (stream.nibIndex + 1) >> 1);
};

if (import.meta.vitest) {
    const { describe, it, expect } = import.meta.vitest;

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
        const data = new Uint32Array(SIZE * SIZE);
        for (let y = 0; y < SIZE; y++) {
            for (let x = 0; x < SIZE; x++) {
                data[y * SIZE + x] = COLORS[f(x, y)];
            }
        }
        return new RgbaArray(SIZE, data);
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
        expect(deserialized.val.width).toBe(SIZE);
        expect(deserialized.val.height).toBe(SIZE);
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
                        const key = Math.floor(y / cell) * SIZE + Math.floor(x / cell);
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
}
