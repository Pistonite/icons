import { ICON_SIZE } from "#defs";

import { Picos } from "./pico_defs.ts";
import type { ByteStream } from "./stream.ts";

/** Serialize a raw pixel pico map into `stream`. Return true if successful, false if the stream buffer is too small. */
export const picoStreamSerializeRecur = (
    stream: ByteStream,
    raw: Uint8Array,
    index: number, // index into raw (y * SIZE + x)
    block: number, // size of the block being serialized (64, 32, 16, 8, 4, 2, 1)
): boolean => {
    // we are either writing a color pico byte, or a control byte + recursive call
    if (stream.len >= stream.data.length) {
        return false;
    }
    if (isSolid(raw, index, block)) {
        stream.data[stream.len++] = raw[index];
        return true;
    }

    // quadrants:
    // ab
    // cd
    const { aEQb, aEQc, aEQd, bEQc, bEQd, cEQd } = compareQuadrants(raw, index, block);
    const half = block >> 1;
    const a = index;
    const b = index + half;
    const c = index + half * ICON_SIZE;
    const d = c + half;

    if (aEQb && aEQc && aEQd) {
        stream.data[stream.len++] = Picos.ControlDiv4One;
        return picoStreamSerializeRecur(stream, raw, a, half);
    }

    if (aEQb && aEQc) {
        stream.data[stream.len++] = Picos.ControlDiv4Two_0001;
        return (
            picoStreamSerializeRecur(stream, raw, a, half) &&
            picoStreamSerializeRecur(stream, raw, d, half)
        );
    }
    if (aEQb && aEQd) {
        stream.data[stream.len++] = Picos.ControlDiv4Two_0010;
        return (
            picoStreamSerializeRecur(stream, raw, a, half) &&
            picoStreamSerializeRecur(stream, raw, c, half)
        );
    }
    if (aEQb && cEQd) {
        stream.data[stream.len++] = Picos.ControlDiv4Two_0011;
        return (
            picoStreamSerializeRecur(stream, raw, a, half) &&
            picoStreamSerializeRecur(stream, raw, c, half)
        );
    }
    if (aEQc && aEQd) {
        stream.data[stream.len++] = Picos.ControlDiv4Two_0100;
        return (
            picoStreamSerializeRecur(stream, raw, a, half) &&
            picoStreamSerializeRecur(stream, raw, b, half)
        );
    }
    if (aEQc && bEQd) {
        stream.data[stream.len++] = Picos.ControlDiv4Two_0101;
        return (
            picoStreamSerializeRecur(stream, raw, a, half) &&
            picoStreamSerializeRecur(stream, raw, b, half)
        );
    }
    if (aEQd && bEQc) {
        stream.data[stream.len++] = Picos.ControlDiv4Two_0110;
        return (
            picoStreamSerializeRecur(stream, raw, a, half) &&
            picoStreamSerializeRecur(stream, raw, b, half)
        );
    }
    if (bEQc && bEQd) {
        stream.data[stream.len++] = Picos.ControlDiv4Two_0111;
        return (
            picoStreamSerializeRecur(stream, raw, a, half) &&
            picoStreamSerializeRecur(stream, raw, b, half)
        );
    }

    // mirrors write the 2 quadrants in the half that is not mirrored:
    // horizontal:  vertical:
    //   a a'         a  b
    //   c c'         a' b'
    // note:
    // - horizontal is more likely than vertical, so compare that first
    // - always write 2 quadrants, since it's smaller on average than using an extra control byte
    //   to potentially save a quadrant
    if (isMirrorHorizontal(raw, index, block)) {
        stream.data[stream.len++] = Picos.ControlMirrorHorizontal;
        return (
            picoStreamSerializeRecur(stream, raw, a, half) &&
            picoStreamSerializeRecur(stream, raw, c, half)
        );
    }
    if (isMirrorVertical(raw, index, block)) {
        stream.data[stream.len++] = Picos.ControlMirrorVertical;
        return (
            picoStreamSerializeRecur(stream, raw, a, half) &&
            picoStreamSerializeRecur(stream, raw, b, half)
        );
    }

    // the quadrant that repeats (label 0) is written first
    if (aEQb) {
        stream.data[stream.len++] = Picos.ControlDiv4Three_0012;
        return (
            picoStreamSerializeRecur(stream, raw, a, half) &&
            picoStreamSerializeRecur(stream, raw, c, half) &&
            picoStreamSerializeRecur(stream, raw, d, half)
        );
    }
    if (aEQc) {
        stream.data[stream.len++] = Picos.ControlDiv4Three_0102;
        return (
            picoStreamSerializeRecur(stream, raw, a, half) &&
            picoStreamSerializeRecur(stream, raw, b, half) &&
            picoStreamSerializeRecur(stream, raw, d, half)
        );
    }
    if (aEQd) {
        stream.data[stream.len++] = Picos.ControlDiv4Three_0120;
        return (
            picoStreamSerializeRecur(stream, raw, a, half) &&
            picoStreamSerializeRecur(stream, raw, b, half) &&
            picoStreamSerializeRecur(stream, raw, c, half)
        );
    }
    if (bEQc) {
        stream.data[stream.len++] = Picos.ControlDiv4Three_1002;
        return (
            picoStreamSerializeRecur(stream, raw, b, half) &&
            picoStreamSerializeRecur(stream, raw, a, half) &&
            picoStreamSerializeRecur(stream, raw, d, half)
        );
    }
    if (bEQd) {
        stream.data[stream.len++] = Picos.ControlDiv4Three_1020;
        return (
            picoStreamSerializeRecur(stream, raw, b, half) &&
            picoStreamSerializeRecur(stream, raw, a, half) &&
            picoStreamSerializeRecur(stream, raw, c, half)
        );
    }
    if (cEQd) {
        stream.data[stream.len++] = Picos.ControlDiv4Three_1200;
        return (
            picoStreamSerializeRecur(stream, raw, c, half) &&
            picoStreamSerializeRecur(stream, raw, a, half) &&
            picoStreamSerializeRecur(stream, raw, b, half)
        );
    }

    stream.data[stream.len++] = Picos.ControlDiv4Four;
    return (
        picoStreamSerializeRecur(stream, raw, a, half) &&
        picoStreamSerializeRecur(stream, raw, b, half) &&
        picoStreamSerializeRecur(stream, raw, c, half) &&
        picoStreamSerializeRecur(stream, raw, d, half)
    );
};

/** If the block only has one color */
const isSolid = (raw: Uint8Array, index: number, block: number): boolean => {
    const color = raw[index];
    for (let y = 0; y < block; y++) {
        const yBlock = index + y * ICON_SIZE;
        for (let x = 0; x < block; x++) {
            if (raw[yBlock + x] !== color) {
                return false;
            }
        }
    }
    return true;
};

/** If the right half is the left half flipped (left <-> right) */
const isMirrorHorizontal = (raw: Uint8Array, index: number, block: number): boolean => {
    for (let y = 0; y < block; y++) {
        const row = index + y * ICON_SIZE;
        for (let x = 0; x < block >> 1; x++) {
            if (raw[row + x] !== raw[row + block - 1 - x]) return false;
        }
    }
    return true;
};

/** If the bottom half is the top half flipped (top <-> bottom) */
const isMirrorVertical = (raw: Uint8Array, index: number, block: number): boolean => {
    for (let y = 0; y < block >> 1; y++) {
        const row = index + y * ICON_SIZE;
        const mirrorRow = index + (block - 1 - y) * ICON_SIZE;
        for (let x = 0; x < block; x++) {
            if (raw[row + x] !== raw[mirrorRow + x]) return false;
        }
    }
    return true;
};

interface QuadrantCompareResult {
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
const compareQuadrants = (raw: Uint8Array, index: number, block: number): QuadrantCompareResult => {
    let aEQb = true;
    let aEQc = true;
    let aEQd = true;
    let bEQc = true;
    let bEQd = true;
    let cEQd = true;
    const half = block >> 1;
    const offB = half;
    const offC = half * ICON_SIZE;
    const offD = offC + half;
    for (let row = 0; row < half; row++, index += ICON_SIZE) {
        for (let i = index, end = index + half; i < end; i++) {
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

if (import.meta.vitest) {
    const { describe, test, expect } = import.meta.vitest;

    // the colors don't have any meaning here, these are just shorter names
    const COLORS = {
        A: Picos.FillIconPrimary,
        B: Picos.OutlineIconPrimary,
        C: Picos.FillIconSecondary,
        D: Picos.OutlineIconSecondary,
        E: Picos.FillFrame,
        F: Picos.OutlineFrame,
        G: Picos.FillModifier,
        H: Picos.OutlineModifier,
    };
    const { A, B, C, D, E, F, G, H } = COLORS;
    const FOUR = Picos.ControlDiv4Four;

    /** Draw a square grid of colors (space-separated rows) to fill the block. The outside is transparent */
    const draw = (grid: string, block: number = ICON_SIZE, index: number = 0): Uint8Array => {
        const raw = new Uint8Array(ICON_SIZE * ICON_SIZE);
        const rows = grid.split(" ");
        const cell = block / rows.length;
        for (let y = 0; y < block; y++) {
            for (let x = 0; x < block; x++) {
                const color = rows[Math.floor(y / cell)][Math.floor(x / cell)];
                raw[index + y * ICON_SIZE + x] = COLORS[color as keyof typeof COLORS];
            }
        }
        return raw;
    };

    const serialize = (raw: Uint8Array, block: number = ICON_SIZE, index: number = 0): number[] => {
        const stream: ByteStream = { data: new Uint8Array(ICON_SIZE * ICON_SIZE), len: 0 };
        expect(picoStreamSerializeRecur(stream, raw, index, block)).toBe(true);
        return Array.from(stream.data.subarray(0, stream.len));
    };

    describe("pico serialize", () => {
        test("solid block is only the color", () => {
            expect(serialize(new Uint8Array(ICON_SIZE * ICON_SIZE))).toEqual([Picos.Transparent]);
            for (let block = ICON_SIZE; block >= 1; block >>= 1) {
                expect(serialize(draw("A", block), block)).toEqual([A]);
            }
        });

        describe.each([
            // the smallest and the largest blocks, and one that's not at the start of the image
            { block: 2, index: 0 },
            { block: ICON_SIZE, index: 0 },
            { block: 8, index: 24 * ICON_SIZE + 40 },
        ])("solid quadrants, block $block at $index", ({ block, index }) => {
            test.each([
                ["AA AB", [Picos.ControlDiv4Two_0001, A, B]],
                ["AA BA", [Picos.ControlDiv4Two_0010, A, B]],
                ["AA BB", [Picos.ControlDiv4Two_0011, A, B]],
                ["AB AA", [Picos.ControlDiv4Two_0100, A, B]],
                ["AB AB", [Picos.ControlDiv4Two_0101, A, B]],
                ["AB BA", [Picos.ControlDiv4Two_0110, A, B]],
                ["AB BB", [Picos.ControlDiv4Two_0111, A, B]],
                // the repeated quadrant (A) is always the first
                ["AA BC", [Picos.ControlDiv4Three_0012, A, B, C]],
                ["AB AC", [Picos.ControlDiv4Three_0102, A, B, C]],
                ["AB CA", [Picos.ControlDiv4Three_0120, A, B, C]],
                ["BA AC", [Picos.ControlDiv4Three_1002, A, B, C]],
                ["BA CA", [Picos.ControlDiv4Three_1020, A, B, C]],
                ["BC AA", [Picos.ControlDiv4Three_1200, A, B, C]],
                ["AB CD", [FOUR, A, B, C, D]],
            ])("%s", (grid, expected) => {
                expect(serialize(draw(grid, block, index), block, index)).toEqual(expected);
            });
        });

        // each quadrant is 2x2 in the grid
        test.each([
            {
                name: "all quadrants are the same",
                grid: "ABAB CDCD ABAB CDCD",
                expected: [Picos.ControlDiv4One, FOUR, A, B, C, D],
            },
            {
                name: "all quadrants are different",
                grid: "ABEF CDGH BAFE DCHA",
                expected: [
                    FOUR,
                    FOUR,
                    A,
                    B,
                    C,
                    D,
                    FOUR,
                    E,
                    F,
                    G,
                    H,
                    FOUR,
                    B,
                    A,
                    D,
                    C,
                    FOUR,
                    F,
                    E,
                    H,
                    A,
                ],
            },
            {
                name: "horizontal mirror writes the left half",
                grid: "ABBA CDDC EFFE GHHG",
                expected: [Picos.ControlMirrorHorizontal, FOUR, A, B, C, D, FOUR, E, F, G, H],
            },
            {
                name: "vertical mirror writes the top half",
                grid: "ABCD EFGH EFGH ABCD",
                expected: [Picos.ControlMirrorVertical, FOUR, A, B, E, F, FOUR, C, D, G, H],
            },
            {
                name: "horizontal is preferred if mirrored in both directions",
                grid: "ABBA CDDC CDDC ABBA",
                expected: [Picos.ControlMirrorHorizontal, FOUR, A, B, C, D, FOUR, C, D, A, B],
            },
            {
                name: "Two is preferred over mirror",
                grid: "ABBA ABBA BAAB BAAB",
                // prettier-ignore
                expected: [
                    Picos.ControlDiv4Two_0110,
                    Picos.ControlDiv4Two_0101, A, B,
                    Picos.ControlDiv4Two_0101, B, A,
                ],
            },
            {
                name: "horizontal mirror is preferred over Three",
                grid: "AAAA AAAA BCCB BCCB",
                expected: [Picos.ControlMirrorHorizontal, A, Picos.ControlDiv4Two_0101, B, C],
            },
            {
                name: "vertical mirror is preferred over Three",
                grid: "AABB AACC AACC AABB",
                expected: [Picos.ControlMirrorVertical, A, Picos.ControlDiv4Two_0011, B, C],
            },
        ])("$name", ({ grid, expected }) => {
            for (const block of [4, ICON_SIZE]) {
                expect(serialize(draw(grid, block), block)).toEqual(expected);
            }
        });

        test("one different pixel is not a mirror", () => {
            const last = ICON_SIZE * ICON_SIZE - 1;
            for (const [grid, mirror] of [
                ["ABBA CDDC EFFE GHHG", Picos.ControlMirrorHorizontal],
                ["ABCD EFGH EFGH ABCD", Picos.ControlMirrorVertical],
            ] as const) {
                const raw = draw(grid);
                expect(serialize(raw)[0]).toBe(mirror);
                raw[last] = Picos.Transparent;
                expect(serialize(raw)[0]).toBe(FOUR);
            }
        });

        test("one different pixel divides all the way down", () => {
            const levels = Math.log2(ICON_SIZE);

            const last = draw("A");
            last[last.length - 1] = B;
            const lastExpected: number[] = [];
            for (let i = 0; i < levels; i++) {
                lastExpected.push(Picos.ControlDiv4Two_0001, A);
            }
            expect(serialize(last)).toEqual([...lastExpected, B]);

            const first = draw("A");
            first[0] = B;
            expect(serialize(first)).toEqual([
                ...Array.from({ length: levels }, () => Picos.ControlDiv4Two_0111),
                B,
                ...Array.from({ length: levels }, () => A),
            ]);
        });

        test("appends to the stream", () => {
            const stream: ByteStream = { data: new Uint8Array(8).fill(0xff), len: 2 };
            expect(picoStreamSerializeRecur(stream, draw("AA AB"), 0, ICON_SIZE)).toBe(true);
            expect(stream.len).toBe(5);
            // prettier-ignore
            expect(Array.from(stream.data)).toEqual([
                0xff, 0xff,
                Picos.ControlDiv4Two_0001, A, B,
                0xff, 0xff, 0xff,
            ]);
        });

        test.each([
            "A",
            "AA AB",
            "AA BC",
            "AB CD",
            "ABAB CDCD ABAB CDCD",
            "ABBA CDDC EFFE GHHG",
            "ABCD EFGH EFGH ABCD",
            "ABEF CDGH BAFE DCHA",
        ])("returns false if the buffer is too small: %s", (grid) => {
            const raw = draw(grid);
            const expected = serialize(raw);
            for (let size = 0; size < expected.length; size++) {
                const stream: ByteStream = { data: new Uint8Array(size), len: 0 };
                expect(picoStreamSerializeRecur(stream, raw, 0, ICON_SIZE)).toBe(false);
                expect(stream.len).toBeLessThanOrEqual(size);
            }
            // exactly enough
            const stream: ByteStream = { data: new Uint8Array(expected.length), len: 0 };
            expect(picoStreamSerializeRecur(stream, raw, 0, ICON_SIZE)).toBe(true);
            expect(Array.from(stream.data)).toEqual(expected);
        });

        test("returns false if the output is larger than the raw pixels", () => {
            // noise, which has almost no repeating blocks (fixed seed, so it's always the same)
            let seed = 1;
            const raw = Uint8Array.from({ length: ICON_SIZE * ICON_SIZE }, () => {
                seed = (Math.imul(seed, 1103515245) + 12345) >>> 0;
                return (seed >>> 16) % (Picos.OutlineModifier + 1);
            });
            const stream: ByteStream = { data: new Uint8Array(raw.length), len: 0 };
            expect(picoStreamSerializeRecur(stream, raw, 0, ICON_SIZE)).toBe(false);
        });
    });
}
