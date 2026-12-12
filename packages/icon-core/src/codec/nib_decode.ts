import type { Void } from "@pistonite/pure/result";

import type { PistconErr, PistconPalette } from "#defs";

import { Nibs, PatternControlCodes, type PaletteNib } from "./nib_defs.ts";
import { nibStreamRead, type NibStream } from "./nib_stream.ts";
import type { RgbaArray } from "./rgba.ts";

export const nibCreateNibToRgbaMap = (palette: PistconPalette): Record<PaletteNib, number> => {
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
};

export const nibStreamDeserializeRecur = (
    stream: NibStream,
    rgba: RgbaArray,
    palette: Partial<Record<PaletteNib, number>>,
    x: number,
    y: number,
    block: number,
): Void<PistconErr> => {
    if (block === 1) {
        const nib = nibStreamRead(stream);
        const pixel = palette[nib as PaletteNib] || 0;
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
