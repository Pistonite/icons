import { ICON_SIZE } from "#defs";

import { Picos } from "./pico_defs.ts";
import type { ByteStream } from "./stream.ts";

export const picoStreamDeserializeRecur = (
    stream: ByteStream,
    colors: Uint32Array,
    out: Uint32Array,
    index: number,
    block: number,
): boolean => {
    if (stream.len >= stream.data.length) {
        return false;
    }
    const pico = stream.data[stream.len++];
    if (pico === Picos.Transparent) {
        // out is transparent to begin with
        return true;
    }
    if (pico < Picos.ControlDiv4One) {
        // solid color
        fillBlock(out, index, block, colors[pico]);
        return true;
    }

    if (block === 1) {
        // a pixel cannot be divided
        return false;
    }

    // quadrants:
    // ab
    // cd
    const half = block >> 1;
    const a = index;
    const b = index + half;
    const c = index + half * ICON_SIZE;
    const d = c + half;

    switch (pico) {
        case Picos.ControlDiv4One: {
            if (!picoStreamDeserializeRecur(stream, colors, out, a, half)) {
                return false;
            }
            copyBlock(out, a, b, half);
            copyBlock(out, a, c, half);
            copyBlock(out, a, d, half);
            return true;
        }
        case Picos.ControlDiv4Two_0001: {
            const ok =
                picoStreamDeserializeRecur(stream, colors, out, a, half) &&
                picoStreamDeserializeRecur(stream, colors, out, d, half);
            if (!ok) {
                return false;
            }
            copyBlock(out, a, b, half);
            copyBlock(out, a, c, half);
            return true;
        }
        case Picos.ControlDiv4Two_0010: {
            const ok =
                picoStreamDeserializeRecur(stream, colors, out, a, half) &&
                picoStreamDeserializeRecur(stream, colors, out, c, half);
            if (!ok) {
                return false;
            }
            copyBlock(out, a, b, half);
            copyBlock(out, a, d, half);
            return true;
        }
        case Picos.ControlDiv4Two_0011: {
            const ok =
                picoStreamDeserializeRecur(stream, colors, out, a, half) &&
                picoStreamDeserializeRecur(stream, colors, out, c, half);
            if (!ok) {
                return false;
            }
            copyBlock(out, a, b, half);
            copyBlock(out, c, d, half);
            return true;
        }
        case Picos.ControlDiv4Two_0100: {
            const ok =
                picoStreamDeserializeRecur(stream, colors, out, a, half) &&
                picoStreamDeserializeRecur(stream, colors, out, b, half);
            if (!ok) {
                return false;
            }
            copyBlock(out, a, c, half);
            copyBlock(out, a, d, half);
            return true;
        }
        case Picos.ControlDiv4Two_0101: {
            const ok =
                picoStreamDeserializeRecur(stream, colors, out, a, half) &&
                picoStreamDeserializeRecur(stream, colors, out, b, half);
            if (!ok) {
                return false;
            }
            copyBlock(out, a, c, half);
            copyBlock(out, b, d, half);
            return true;
        }
        case Picos.ControlDiv4Two_0110: {
            const ok =
                picoStreamDeserializeRecur(stream, colors, out, a, half) &&
                picoStreamDeserializeRecur(stream, colors, out, b, half);
            if (!ok) {
                return false;
            }
            copyBlock(out, b, c, half);
            copyBlock(out, a, d, half);
            return true;
        }
        case Picos.ControlDiv4Two_0111: {
            const ok =
                picoStreamDeserializeRecur(stream, colors, out, a, half) &&
                picoStreamDeserializeRecur(stream, colors, out, b, half);
            if (!ok) {
                return false;
            }
            copyBlock(out, b, c, half);
            copyBlock(out, b, d, half);
            return true;
        }
        case Picos.ControlMirrorHorizontal: {
            const ok =
                picoStreamDeserializeRecur(stream, colors, out, a, half) &&
                picoStreamDeserializeRecur(stream, colors, out, c, half);
            if (!ok) {
                return false;
            }
            mirrorHorizontal(out, index, block);
            return true;
        }
        case Picos.ControlMirrorVertical: {
            const ok =
                picoStreamDeserializeRecur(stream, colors, out, a, half) &&
                picoStreamDeserializeRecur(stream, colors, out, b, half);
            if (!ok) {
                return false;
            }
            mirrorVertical(out, index, block);
            return true;
        }
        // the quadrant that repeats (label 0) is always first in the stream
        case Picos.ControlDiv4Three_0012: {
            const ok =
                picoStreamDeserializeRecur(stream, colors, out, a, half) &&
                picoStreamDeserializeRecur(stream, colors, out, c, half) &&
                picoStreamDeserializeRecur(stream, colors, out, d, half);
            if (!ok) {
                return false;
            }
            copyBlock(out, a, b, half);
            return true;
        }
        case Picos.ControlDiv4Three_0102: {
            const ok =
                picoStreamDeserializeRecur(stream, colors, out, a, half) &&
                picoStreamDeserializeRecur(stream, colors, out, b, half) &&
                picoStreamDeserializeRecur(stream, colors, out, d, half);
            if (!ok) {
                return false;
            }
            copyBlock(out, a, c, half);
            return true;
        }
        case Picos.ControlDiv4Three_0120: {
            const ok =
                picoStreamDeserializeRecur(stream, colors, out, a, half) &&
                picoStreamDeserializeRecur(stream, colors, out, b, half) &&
                picoStreamDeserializeRecur(stream, colors, out, c, half);
            if (!ok) {
                return false;
            }
            copyBlock(out, a, d, half);
            return true;
        }
        case Picos.ControlDiv4Three_1002: {
            const ok =
                picoStreamDeserializeRecur(stream, colors, out, b, half) &&
                picoStreamDeserializeRecur(stream, colors, out, a, half) &&
                picoStreamDeserializeRecur(stream, colors, out, d, half);
            if (!ok) {
                return false;
            }
            copyBlock(out, b, c, half);
            return true;
        }
        case Picos.ControlDiv4Three_1020: {
            const ok =
                picoStreamDeserializeRecur(stream, colors, out, b, half) &&
                picoStreamDeserializeRecur(stream, colors, out, a, half) &&
                picoStreamDeserializeRecur(stream, colors, out, c, half);
            if (!ok) {
                return false;
            }
            copyBlock(out, b, d, half);
            return true;
        }
        case Picos.ControlDiv4Three_1200: {
            const ok =
                picoStreamDeserializeRecur(stream, colors, out, c, half) &&
                picoStreamDeserializeRecur(stream, colors, out, a, half) &&
                picoStreamDeserializeRecur(stream, colors, out, b, half);
            if (!ok) {
                return false;
            }
            copyBlock(out, c, d, half);
            return true;
        }
        case Picos.ControlDiv4Four:
            return (
                picoStreamDeserializeRecur(stream, colors, out, a, half) &&
                picoStreamDeserializeRecur(stream, colors, out, b, half) &&
                picoStreamDeserializeRecur(stream, colors, out, c, half) &&
                picoStreamDeserializeRecur(stream, colors, out, d, half)
            );
        default:
            return false;
    }
};

const fillBlock = (out: Uint32Array, index: number, block: number, rgba: number) => {
    for (let y = 0; y < block; y++) {
        const row = index + y * ICON_SIZE;
        for (let x = 0; x < block; x++) {
            out[row + x] = rgba;
        }
    }
};

/** Copy 1 block to another location. overlap is ignored */
const copyBlock = (out: Uint32Array, fromIndex: number, toIndex: number, block: number) => {
    for (let y = 0; y < block; y++) {
        const offset = y * ICON_SIZE;
        for (let x = 0; x < block; x++) {
            out[toIndex + offset + x] = out[fromIndex + offset + x];
        }
    }
};

/** Flip the left half (width block/2, height block) to the right half */
const mirrorHorizontal = (out: Uint32Array, start: number, block: number) => {
    for (let y = 0; y < block; y++) {
        const row = start + y * ICON_SIZE;
        for (let x = 0; x < block >> 1; x++) {
            out[row + block - 1 - x] = out[row + x];
        }
    }
};

/** Flip the top half (width block, height block/2) to the bottom half */
const mirrorVertical = (out: Uint32Array, start: number, block: number) => {
    for (let y = 0; y < block >> 1; y++) {
        const row = start + y * ICON_SIZE;
        const mirrorRow = start + (block - 1 - y) * ICON_SIZE;
        for (let x = 0; x < block; x++) {
            out[mirrorRow + x] = out[row + x];
        }
    }
};

if (import.meta.vitest) {
    const { describe, test, expect } = import.meta.vitest;

    // the colors don't have any meaning here, these are just shorter names
    const COLORS = {
        _: Picos.Transparent,
        A: Picos.FillIconPrimary,
        B: Picos.OutlineIconPrimary,
        C: Picos.FillIconSecondary,
        D: Picos.OutlineIconSecondary,
        E: Picos.FillFrame,
        F: Picos.OutlineFrame,
        G: Picos.FillModifier,
        H: Picos.OutlineModifier,
    };
    const { _, A, B, C, D, E, F, G, H } = COLORS;
    const FOUR = Picos.ControlDiv4Four;

    /** pico -> rgba, every color is different */
    const RGBA = Uint32Array.from({ length: Picos.ControlDiv4One }, (_, pico) =>
        pico === Picos.Transparent ? 0 : 0xff000000 + pico,
    );

    /** Draw a square grid of colors (space-separated rows) to fill the block. The outside is transparent */
    const draw = (grid: string, block: number = ICON_SIZE, index: number = 0): Uint32Array => {
        const out = new Uint32Array(ICON_SIZE * ICON_SIZE);
        const rows = grid.split(" ");
        const cell = block / rows.length;
        for (let y = 0; y < block; y++) {
            for (let x = 0; x < block; x++) {
                const color = rows[Math.floor(y / cell)][Math.floor(x / cell)];
                out[index + y * ICON_SIZE + x] = RGBA[COLORS[color as keyof typeof COLORS]];
            }
        }
        return out;
    };

    /** Deserialize, which must succeed and read all the picos. Returns the whole image */
    const deserialize = (
        picos: number[],
        block: number = ICON_SIZE,
        index: number = 0,
    ): Uint32Array => {
        const stream: ByteStream = { data: Uint8Array.from(picos), len: 0 };
        const out = new Uint32Array(ICON_SIZE * ICON_SIZE);
        expect(picoStreamDeserializeRecur(stream, RGBA, out, index, block)).toBe(true);
        expect(stream.len).toBe(picos.length);
        return out;
    };

    const isOk = (picos: number[], block: number = ICON_SIZE): boolean => {
        const stream: ByteStream = { data: Uint8Array.from(picos), len: 0 };
        const out = new Uint32Array(ICON_SIZE * ICON_SIZE);
        return picoStreamDeserializeRecur(stream, RGBA, out, 0, block);
    };

    describe("pico deserialize", () => {
        test.each(Object.entries(COLORS))("solid block of %s", (name, pico) => {
            for (let block = ICON_SIZE; block >= 1; block >>= 1) {
                expect(deserialize([pico], block)).toEqual(draw(name, block));
            }
        });

        describe.each([
            // the smallest and the largest blocks, and one that's not at the start of the image
            { block: 2, index: 0 },
            { block: ICON_SIZE, index: 0 },
            { block: 8, index: 24 * ICON_SIZE + 40 },
        ])("solid quadrants, block $block at $index", ({ block, index }) => {
            test.each([
                ["AA AA", [Picos.ControlDiv4One, A]],
                ["AA AB", [Picos.ControlDiv4Two_0001, A, B]],
                ["AA BA", [Picos.ControlDiv4Two_0010, A, B]],
                ["AA BB", [Picos.ControlDiv4Two_0011, A, B]],
                ["AB AA", [Picos.ControlDiv4Two_0100, A, B]],
                ["AB AB", [Picos.ControlDiv4Two_0101, A, B]],
                ["AB BA", [Picos.ControlDiv4Two_0110, A, B]],
                ["AB BB", [Picos.ControlDiv4Two_0111, A, B]],
                ["AA BB", [Picos.ControlMirrorHorizontal, A, B]],
                ["AB AB", [Picos.ControlMirrorVertical, A, B]],
                // the repeated quadrant (A) is always the first
                ["AA BC", [Picos.ControlDiv4Three_0012, A, B, C]],
                ["AB AC", [Picos.ControlDiv4Three_0102, A, B, C]],
                ["AB CA", [Picos.ControlDiv4Three_0120, A, B, C]],
                ["BA AC", [Picos.ControlDiv4Three_1002, A, B, C]],
                ["BA CA", [Picos.ControlDiv4Three_1020, A, B, C]],
                ["BC AA", [Picos.ControlDiv4Three_1200, A, B, C]],
                ["AB CD", [FOUR, A, B, C, D]],
                // transparent
                ["_A A_", [Picos.ControlDiv4Two_0110, _, A]],
                ["A_ _B", [Picos.ControlDiv4Three_1002, _, A, B]],
            ])("%s from %j", (grid, picos) => {
                expect(deserialize(picos, block, index)).toEqual(draw(grid, block, index));
            });
        });

        // each quadrant is 2x2 in the grid
        test.each([
            {
                name: "One copies the quadrant without flipping",
                picos: [Picos.ControlDiv4One, FOUR, A, B, C, D],
                grid: "ABAB CDCD ABAB CDCD",
            },
            {
                name: "Two copies the quadrants without flipping",
                picos: [Picos.ControlDiv4Two_0110, FOUR, A, B, C, D, FOUR, E, F, G, H],
                grid: "ABEF CDGH EFAB GHCD",
            },
            {
                name: "Three copies the quadrant without flipping",
                picos: [Picos.ControlDiv4Three_1200, FOUR, A, B, C, D, E, FOUR, F, G, H, _],
                grid: "EEFG EEH_ ABAB CDCD",
            },
            {
                name: "horizontal mirror flips the left half",
                picos: [Picos.ControlMirrorHorizontal, FOUR, A, B, C, D, FOUR, E, F, G, H],
                grid: "ABBA CDDC EFFE GHHG",
            },
            {
                name: "vertical mirror flips the top half",
                picos: [Picos.ControlMirrorVertical, FOUR, A, B, E, F, FOUR, C, D, G, H],
                grid: "ABCD EFGH EFGH ABCD",
            },
            {
                name: "mirror of quadrants that are also mirrors",
                // prettier-ignore
                picos: [
                    Picos.ControlMirrorHorizontal,
                    Picos.ControlMirrorVertical, A, B,
                    Picos.ControlMirrorHorizontal, C, D,
                ],
                grid: "ABBA ABBA CCCC DDDD",
            },
            {
                name: "quadrants with different control codes",
                // prettier-ignore
                picos: [
                    FOUR,
                    Picos.ControlDiv4Two_0001, A, B,
                    C,
                    Picos.ControlDiv4Three_0120, D, E, F,
                    FOUR, G, H, _, A,
                ],
                grid: "AACC ABCC DEGH FD_A",
            },
        ])("$name", ({ picos, grid }) => {
            for (const block of [4, ICON_SIZE]) {
                expect(deserialize(picos, block)).toEqual(draw(grid, block));
            }
        });

        test("divides down to one pixel, but not further", () => {
            const levels = Math.log2(ICON_SIZE);

            const picos: number[] = [];
            for (let i = 0; i < levels; i++) {
                picos.push(Picos.ControlDiv4Two_0001, A);
            }
            const expected = draw("A");
            expected[expected.length - 1] = RGBA[B];
            expect(deserialize([...picos, B])).toEqual(expected);

            // the last pixel is divided again
            expect(isOk([...picos, Picos.ControlDiv4One, B])).toBe(false);
        });

        test("returns false for any control code on a pixel", () => {
            for (const pico of Object.values(Picos)) {
                if (pico >= Picos.ControlDiv4One) {
                    // enough colors for any control code
                    expect(isOk([pico, A, B, C, D], 1)).toBe(false);
                    expect(isOk([pico, A, B, C, D], 2)).toBe(true);
                }
            }
        });

        test("returns false for bytes that are not a pico", () => {
            for (const byte of [Math.max(...Object.values(Picos)) + 1, 0xff]) {
                expect(isOk([byte, A, B, C, D])).toBe(false);
                expect(isOk([FOUR, A, B, C, byte])).toBe(false);
            }
        });

        test("reads from the current position, and leaves the rest of the stream", () => {
            const stream: ByteStream = {
                data: Uint8Array.of(0xff, 0xff, Picos.ControlDiv4Two_0001, A, B, 0xff),
                len: 2,
            };
            const out = new Uint32Array(ICON_SIZE * ICON_SIZE);
            expect(picoStreamDeserializeRecur(stream, RGBA, out, 0, ICON_SIZE)).toBe(true);
            expect(stream.len).toBe(5);
            expect(out).toEqual(draw("AA AB"));
        });

        test("returns false if the stream is cut short", () => {
            expect(isOk([])).toBe(false);
            for (const pico of Object.values(Picos)) {
                if (pico < Picos.ControlDiv4One) {
                    continue;
                }
                // find how many picos the control code reads
                const stream: ByteStream = { data: Uint8Array.of(pico, A, B, C, D), len: 0 };
                const out = new Uint32Array(ICON_SIZE * ICON_SIZE);
                expect(picoStreamDeserializeRecur(stream, RGBA, out, 0, ICON_SIZE)).toBe(true);
                expect(stream.len).toBeGreaterThan(1);
                for (let size = 0; size < stream.len; size++) {
                    expect(isOk(Array.from(stream.data.subarray(0, size)))).toBe(false);
                }
            }
            // in a nested block
            const nested = [FOUR, A, B, C, Picos.ControlMirrorVertical, D, FOUR, E, F, G, H];
            expect(isOk(nested)).toBe(true);
            for (let size = 0; size < nested.length; size++) {
                expect(isOk(nested.slice(0, size))).toBe(false);
            }
        });
    });
}
