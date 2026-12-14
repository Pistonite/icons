import type { Result } from "@pistonite/pure/result";

import { ICON_SIZE, NUM_PALETTE_COLORS, type PistconErr, type PistconPalette } from "#defs";

import { type Nib, Nibs, PatternControlCodes } from "./nib_defs.ts";
import { type NibStream, nibStreamWrite } from "./nib_stream.ts";

export const nibCreateRgbaToNibMap = (
    palette: PistconPalette,
): Result<Record<number, Nib>, PistconErr> => {
    const out: Record<number, Nib> = {};
    let nib = Nibs.Palette1_0;
    for (let i = 0; i < NUM_PALETTE_COLORS; i++) {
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
};

export const nibStreamSerializeRecur = (
    stream: NibStream,
    raw: Uint8Array,
    x: number,
    y: number,
    block: number,
) => {
    if (block === 1) {
        nibStreamWrite(stream, raw[y * ICON_SIZE + x] as Nib);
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
    let iA = y * ICON_SIZE + x;
    const offB = half;
    const offC = half * ICON_SIZE;
    const offD = offC + half;
    for (let row = 0; row < half; row++, iA += ICON_SIZE) {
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
