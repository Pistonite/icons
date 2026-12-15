import type { Result } from "@pistonite/pure/result";

import type { PistconErr } from "#defs";

export class RgbaArray {
    public readonly width: number;
    /** Each pixel is 0xAABBGGRR */
    public readonly data: Uint32Array;
    constructor(width: number, data: Uint32Array) {
        this.width = width;
        this.data = data;
    }

    public get height(): number {
        return this.data.length / this.width;
    }

    public get(x: number, y: number): number {
        if (x < 0 || x >= this.width || y < 0 || y >= this.height) {
            return 0;
        }
        return this.data[y * this.width + x];
    }

    public set(x: number, y: number, rgba: number) {
        if (x < 0 || x >= this.width || y < 0 || y >= this.height) {
            return;
        }
        this.data[y * this.width + x] = rgba;
    }

    /**
     * Copy rect from src to dst (this). If data is this and
     * the src/dst overlap, then the updated dst pixel may
     * get applied again.
     */
    public drawData(
        data: RgbaArray,
        srcX: number,
        srcY: number,
        dstX: number,
        dstY: number,
        width: number,
        height: number,
    ) {
        // clip the rect to the src and dst bounds
        if (srcX < 0) {
            dstX -= srcX;
            width += srcX;
            srcX = 0;
        }
        if (srcY < 0) {
            dstY -= srcY;
            height += srcY;
            srcY = 0;
        }
        if (dstX < 0) {
            srcX -= dstX;
            width += dstX;
            dstX = 0;
        }
        if (dstY < 0) {
            srcY -= dstY;
            height += dstY;
            dstY = 0;
        }
        width = Math.min(width, data.width - srcX, this.width - dstX);
        height = Math.min(height, data.height - srcY, this.height - dstY);
        if (width <= 0 || height <= 0) {
            return;
        }
        const src = data.data;
        const dst = this.data;
        for (let row = 0; row < height; row++) {
            const srcStart = (srcY + row) * data.width + srcX;
            dst.set(src.subarray(srcStart, srcStart + width), (dstY + row) * this.width + dstX);
        }
    }
}

/** Remove the alpha component by setting it to 255 */
export const rgbaRemoveAlpha = (rgba: number): number => {
    return (0xff << 24) | (rgba & 0xffffff);
};

/**
 * Convert 0xAABBGGRR to hex in RRGGBB if A is 255, or RRGGBBAA if A is not 255.
 * Leading # is not returned
 */
export const rgbaToHex = (rgba: number, alwaysIncludeAlpha: boolean = false): string => {
    const a = rgba >>> 24;
    if (a === 0) {
        return "00000000";
    }
    const r = rgba & 0xff;
    const g = (rgba >> 8) & 0xff;
    const b = (rgba >> 16) & 0xff;
    // these are lowercase per ECMA spec
    let rHex = r.toString(16);
    if (r < 16) rHex = "0" + rHex;
    let gHex = g.toString(16);
    if (g < 16) gHex = "0" + gHex;
    let bHex = b.toString(16);
    if (b < 16) bHex = "0" + bHex;
    if (a !== 255 || alwaysIncludeAlpha) {
        let aHex = a.toString(16);
        if (a < 16) aHex = "0" + aHex;
        return `${rHex}${gHex}${bHex}${aHex}`;
    }
    return `${rHex}${gHex}${bHex}`;
};

/**
 * Convert 0xAABBGGRR to `rgba(R, G, B, A)`, where R/G/B is 0-255 and A is 0-1.
 * A is rounded to 3 decimal places, which is enough to round-trip through rgbaFromCss.
 */
export const rgbaToRgbaCss = (rgba: number): string => {
    const a = rgba >>> 24;
    if (a === 0) {
        return "rgba(0, 0, 0, 0)";
    }
    const r = rgba & 0xff;
    const g = (rgba >> 8) & 0xff;
    const b = (rgba >> 16) & 0xff;
    const aDec = Number((a / 255).toFixed(3));
    return `rgba(${r}, ${g}, ${b}, ${aDec})`;
};

/**
 * Convert some CSS color format to 0xAABBGGRR:
 *
 * - Hex (optional leading #):
 *   - RGB
 *   - RGBA
 *   - RRGGBB
 *   - RRGGBBAA
 *
 * - Decimal (optional alpha, R/G/B is 0-255 and A is 0-1. Either can be percentage; Comma can be space)
 *   - rgb(R, G, B, A)
 *   - rgba(R, G, B, A)
 */
export const rgbaFromCssStrict = (input: string): Result<number, PistconErr> => {
    return rgbaFromCssImpl(input, true);
};

/** Like rgbaFromCssStrict, but will allow some bad syntax */
export const rgbaFromCss = (input: string): number => {
    return rgbaFromCssImpl(input, false).val || 0;
};

const rgbaFromCssImpl = (input: string, strict: boolean): Result<number, PistconErr> => {
    input = input.trim();
    if (!input) {
        return { err: "rgba_empty_css" };
    }
    let r = 0;
    let g = 0;
    let b = 0;
    let a = 0;
    if (input.startsWith("#")) {
        if (strict) {
            switch (input.length) {
                case 4:
                case 5:
                case 7:
                case 9:
                    break;
                default:
                    return { err: "rgba_bad_css_hex" };
            }
        }
        try {
            if (input.length <= 5) {
                r = parseHexIntSafe(input[1], strict) * 17;
                g = parseHexIntSafe(input[2], strict) * 17;
                b = parseHexIntSafe(input[3], strict) * 17;
                a = parseHexIntSafe(input[4] || "f", strict) * 17;
            } else {
                r = parseHexIntSafe(input.substring(1, 3), strict);
                g = parseHexIntSafe(input.substring(3, 5), strict);
                b = parseHexIntSafe(input.substring(5, 7), strict);
                a = parseHexIntSafe(input.substring(7, 9) || "ff", strict);
            }
        } catch {
            // strict mode error
            return { err: "rgba_bad_css_hex_digit" };
        }
    } else {
        const parenOpen = input.indexOf("(");
        if (parenOpen === -1) {
            try {
                // parse as hex
                if (input.length <= 4) {
                    r = parseHexIntSafe(input[0], strict) * 17;
                    g = parseHexIntSafe(input[1], strict) * 17;
                    b = parseHexIntSafe(input[2], strict) * 17;
                    a = parseHexIntSafe(input[3] || "f", strict) * 17;
                } else {
                    r = parseHexIntSafe(input.substring(0, 2), strict);
                    g = parseHexIntSafe(input.substring(2, 4), strict);
                    b = parseHexIntSafe(input.substring(4, 6), strict);
                    a = parseHexIntSafe(input.substring(6, 8) || "ff", strict);
                }
            } catch {
                // strict mode error
                return { err: "rgba_bad_css_hex_digit" };
            }
        } else {
            if (strict) {
                const func = input.substring(0, parenOpen).trim();
                if (func !== "rgb" && func !== "rgba") {
                    return { err: "rgba_bad_css_func" };
                }
            }
            let parenClose = input.lastIndexOf(")");
            if (parenClose === -1) {
                if (strict) {
                    return { err: "rgba_bad_css_func_expr" };
                }
                parenClose = input.length;
            }
            if (strict && input.substring(parenClose + 1).trim()) {
                return { err: "rgba_bad_css_func_expr" };
            }
            const parts = input
                .substring(parenOpen + 1, parenClose)
                .split(/[\s,]+/)
                .filter(Boolean);
            try {
                r = parseDecColorNumSafe(parts[0]?.trim(), strict, false);
                g = parseDecColorNumSafe(parts[1]?.trim(), strict, false);
                b = parseDecColorNumSafe(parts[2]?.trim(), strict, false);
                a = parseDecColorNumSafe(parts[3]?.trim() || "1", strict, true);
            } catch {
                // strict mode error
                return { err: "rgba_bad_css_hex_digit" };
            }
        }
    }
    if (a === 0) {
        return { val: 0 };
    }
    const value = (a << 24) | (b << 16) | (g << 8) | r;
    return { val: value >>> 0 }; // this makes it unsigned
};

const parseHexIntSafe = (c: string | undefined, strict: boolean): number => {
    if (!c) {
        if (strict) {
            throw new Error();
        }
        return 0;
    }
    let result = 0;
    for (let i = 0; i < c.length; i++) {
        const code = c.charCodeAt(i);
        if (code >= 48 && code < 58) {
            // 0-9
            result *= 16;
            result += code - 48;
        } else if (code >= 65 && code < 65 + 6) {
            // A-F
            result *= 16;
            result += code - 65 + 10;
        } else if (code >= 97 && code < 97 + 6) {
            // a-f
            result *= 16;
            result += code - 97 + 10;
        } else if (strict) {
            throw new Error();
        }
    }
    return result;
};

const parseDecColorNumSafe = (
    c: string | undefined,
    strict: boolean,
    expectDecimal: boolean,
): number => {
    if (!c) {
        if (strict) {
            throw new Error();
        }
        return 0;
    }
    const isPercentage = c.endsWith("%");
    if (isPercentage) {
        expectDecimal = false;
        c = c.substring(0, c.length - 1);
    }
    const result = parseFloat(c);
    if (Number.isNaN(result) || !Number.isFinite(result) || result <= 0) {
        if (strict) {
            throw new Error();
        }
        return 0;
    }
    if (expectDecimal) {
        return Math.round(Math.min(1, result) * 255);
    }
    const value = isPercentage ? (result * 255) / 100 : result;
    return Math.min(255, Math.round(value));
};

if (import.meta.vitest) {
    const { describe, it, expect } = import.meta.vitest;
    // w x h image with pixel value = y * 100 + x + 1
    const make = (w: number, h: number) =>
        new RgbaArray(
            w,
            Uint32Array.from({ length: w * h }, (_, i) => Math.floor(i / w) * 100 + (i % w) + 1),
        );
    const rows = (a: RgbaArray) =>
        Array.from({ length: a.height }, (_, y) =>
            Array.from(a.data.subarray(y * a.width, (y + 1) * a.width)),
        );

    describe("RgbaArray.drawData", () => {
        it("copies a rect", () => {
            const dst = new RgbaArray(4, new Uint32Array(12));
            dst.drawData(make(3, 3), 1, 1, 2, 0, 2, 2);
            expect(rows(dst)).toEqual([
                [0, 0, 102, 103],
                [0, 0, 202, 203],
                [0, 0, 0, 0],
            ]);
        });
        it("clips to the dst bounds", () => {
            const dst = new RgbaArray(3, new Uint32Array(9));
            dst.drawData(make(3, 3), 0, 0, 2, -1, 3, 3);
            expect(rows(dst)).toEqual([
                [0, 0, 101],
                [0, 0, 201],
                [0, 0, 0],
            ]);
        });
        it("clips to the src bounds", () => {
            const dst = new RgbaArray(3, new Uint32Array(9));
            dst.drawData(make(2, 2), -1, 1, 0, 0, 3, 3);
            expect(rows(dst)).toEqual([
                [0, 101, 102],
                [0, 0, 0],
                [0, 0, 0],
            ]);
        });
        it("does nothing when the rect is out of bounds or empty", () => {
            const dst = new RgbaArray(2, new Uint32Array(4));
            dst.drawData(make(2, 2), 0, 0, 2, 0, 2, 2);
            dst.drawData(make(2, 2), 0, 0, 0, 0, 0, 2);
            dst.drawData(make(2, 2), 5, 5, 0, 0, 2, 2);
            expect(Array.from(dst.data)).toEqual([0, 0, 0, 0]);
        });
        it("copies within itself", () => {
            const a = make(3, 1);
            a.drawData(a, 0, 0, 1, 0, 2, 1);
            expect(rows(a)).toEqual([[1, 1, 2]]);
        });
    });

    describe("rgbaToRgbaCss", () => {
        it.each([
            [0xff030201, "rgba(1, 2, 3, 1)"],
            [0xffd5a269, "rgba(105, 162, 213, 1)"],
            [0x80030201, "rgba(1, 2, 3, 0.502)"],
            [0x01ffffff, "rgba(255, 255, 255, 0.004)"],
            // zero alpha is always fully transparent black
            [0, "rgba(0, 0, 0, 0)"],
            [0x00ffffff, "rgba(0, 0, 0, 0)"],
        ])("converts %s", (input, expected) => {
            expect(rgbaToRgbaCss(input)).toBe(expected);
        });
        it("round-trips through rgbaFromCss for every alpha", () => {
            for (let a = 1; a < 256; a++) {
                const rgba = ((a << 24) | 0x563412) >>> 0;
                expect(rgbaFromCss(rgbaToRgbaCss(rgba))).toBe(rgba);
            }
        });
    });

    describe("rgbaFromCssStrict", () => {
        it.each([
            ["#69a2d5", 0xffd5a269],
            ["#C1FEFE", 0xfffefec1],
            ["#123", 0xff332211],
        ])("parses %j", (input, expected) => {
            expect(rgbaFromCssStrict(input)).toEqual({ val: expected });
        });
        it.each(["#12345g", "#xyz"])("rejects %j", (input) => {
            expect(rgbaFromCssStrict(input)).toEqual({ err: "rgba_bad_css_hex_digit" });
        });
    });

    describe("rgbaFromCss", () => {
        // expected values are 0xAABBGGRR
        it.each([
            // empty
            ["", 0],
            ["  ", 0],
            // hex with leading #
            ["#123", 0xff332211],
            ["#1234", 0x44332211],
            ["#123456", 0xff563412],
            ["#12345678", 0x78563412],
            // hex without leading #
            ["123", 0xff332211],
            ["1234", 0x44332211],
            ["123456", 0xff563412],
            ["12345678", 0x78563412],
            // hex letters in either case, surrounding whitespace
            ["#abcdef", 0xffefcdab],
            ["#ABCDEF", 0xffefcdab],
            ["  #fA0  ", 0xff00aaff],
            // zero alpha is always fully transparent black
            ["#1230", 0],
            ["#12345600", 0],
            ["#d93600", 0xff0036d9],
            ["rgba(1, 2, 3, 0)", 0],
            // rgb/rgba, alpha defaults to opaque
            ["rgb(1, 2, 3)", 0xff030201],
            ["rgba(1, 2, 3)", 0xff030201],
            ["rgb(1, 2, 3, 0.5)", 0x80030201],
            ["rgba(1, 2, 3, 0.5)", 0x80030201],
            ["rgba(1, 2, 3, 1)", 0xff030201],
            // separators
            ["rgba(1,2,3,0.5)", 0x80030201],
            ["rgba(1 2 3 0.5)", 0x80030201],
            ["rgba( 1 , 2 , 3 , 0.5 )", 0x80030201],
            // percentages
            ["rgb(100%, 50%, 0%)", 0xff0080ff],
            ["rgba(1, 2, 3, 50%)", 0x80030201],
            // out of range
            ["rgba(300, -1, 3, 2)", 0xff0300ff],
            // missing closing paren
            ["rgba(1, 2, 3, 0.5", 0x80030201],
        ])("parses %j", (input, expected) => {
            // compare the bits only, the sign is tested separately
            expect((rgbaFromCss(input) >>> 0).toString(16)).toBe(expected.toString(16));
        });
        it("returns an unsigned integer", () => {
            expect(rgbaFromCss("#123456")).toBe(0xff563412);
        });
    });

    describe("parseDecColorNumSafe", () => {
        it.each([
            // missing or invalid
            [undefined, false, 0],
            ["", false, 0],
            ["%", false, 0],
            ["abc", false, 0],
            ["NaN", false, 0],
            ["Infinity", false, 0],
            // 0-255
            ["0", false, 0],
            ["1", false, 1],
            ["127.5", false, 128],
            ["255", false, 255],
            // out of range
            ["-1", false, 0],
            ["255.5", false, 255],
            ["300", false, 255],
            // 0-1 decimal
            ["0", true, 0],
            ["0.5", true, 128],
            [".5", true, 128],
            ["1", true, 255],
            ["-0.5", true, 0],
            // decimal above 1 is clamped to 1
            ["1.5", true, 255],
            ["2", true, 255],
            ["255", true, 255],
            // percentage, regardless of expectDecimal
            ["0%", false, 0],
            ["50%", false, 128],
            ["100%", false, 255],
            ["150%", false, 255],
            ["-10%", false, 0],
            ["0.5%", true, 1],
            ["1%", true, 3],
            ["50%", true, 128],
            ["100%", true, 255],
        ])("parses %j (expectDecimal=%j) as %j", (input, expectDecimal, expected) => {
            expect(parseDecColorNumSafe(input, false, expectDecimal)).toBe(expected);
        });
    });
}
