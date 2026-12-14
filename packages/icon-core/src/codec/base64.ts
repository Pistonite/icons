import type { Result } from "@pistonite/pure/result";

import type { PistconErr } from "#defs";

/**
 * If the runtime has native Uint8Array base64 support (baseline September 2025).
 * The TypeScript lib types assume it always exists, so it has to be checked at runtime
 */
const UINT8ARRAY_BASE64_SUPPORTED =
    typeof Uint8Array.fromBase64 === "function" &&
    typeof Uint8Array.prototype.toBase64 === "function";

/** Decode a standard base64 string. ASCII whitespace and missing padding are tolerated. */
export const base64Decode = (x: string): Result<Uint8Array, PistconErr> => {
    if (!UINT8ARRAY_BASE64_SUPPORTED) {
        return base64DecodeFallback(x);
    }
    try {
        return { val: Uint8Array.fromBase64(x) };
    } catch (e) {
        if (!import.meta.vitest) {
            console.error(e);
        }
        return { err: "base64_decode" };
    }
};

/** Encode bytes as a standard base64 string, with padding. */
export const base64Encode = (x: Uint8Array): Result<string, PistconErr> => {
    try {
        return { val: UINT8ARRAY_BASE64_SUPPORTED ? x.toBase64() : base64EncodeFallback(x) };
    } catch (e) {
        console.error(e);
        return { err: "base64_encode" };
    }
};

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
const PADDING = 61; // '='
const INVALID = 0xff;
const WHITESPACE = 0xfe;

/** Char code (ASCII only) to 6-bit value, WHITESPACE, or INVALID */
const DECODE_TABLE = (() => {
    const table = new Uint8Array(128).fill(INVALID);
    for (let i = 0; i < ALPHABET.length; i++) {
        table[ALPHABET.charCodeAt(i)] = i;
    }
    for (const c of "\t\n\f\r ") {
        table[c.charCodeAt(0)] = WHITESPACE;
    }
    return table;
})();

/** Same behavior as Uint8Array.fromBase64 with default options */
const base64DecodeFallback = (x: string): Result<Uint8Array, PistconErr> => {
    // upper bound, since whitespace and padding don't produce output
    const out = new Uint8Array(Math.ceil((x.length * 3) / 4));
    let outLength = 0;
    let chunk = 0; // bits of the current 4-character chunk
    let chunkLength = 0; // number of characters in the current chunk
    let paddingLength = 0;

    for (let i = 0; i < x.length; i++) {
        const code = x.charCodeAt(i);
        if (code === PADDING) {
            paddingLength++;
            continue;
        }
        const value = code < 128 ? DECODE_TABLE[code] : INVALID;
        if (value === WHITESPACE) {
            continue;
        }
        // no more data is allowed after padding
        if (value === INVALID || paddingLength) {
            return { err: "base64_decode" };
        }
        chunk = (chunk << 6) | value;
        chunkLength++;
        if (chunkLength === 4) {
            // storing into Uint8Array keeps only the low 8 bits
            out[outLength++] = chunk >> 16;
            out[outLength++] = chunk >> 8;
            out[outLength++] = chunk;
            chunk = 0;
            chunkLength = 0;
        }
    }

    // padding is optional, but must complete the last chunk if present
    if (
        chunkLength === 1 ||
        (paddingLength && (!chunkLength || chunkLength + paddingLength !== 4))
    ) {
        return { err: "base64_decode" };
    }
    if (chunkLength === 2) {
        out[outLength++] = chunk >> 4;
    } else if (chunkLength === 3) {
        out[outLength++] = chunk >> 10;
        out[outLength++] = chunk >> 2;
    }
    // copy, so the result doesn't hold on to a buffer bigger than itself
    return { val: outLength === out.length ? out : out.slice(0, outLength) };
};

/** Same behavior as Uint8Array.prototype.toBase64 with default options */
const base64EncodeFallback = (x: Uint8Array): string => {
    let out = "";
    const remainder = x.length % 3;
    const fullLength = x.length - remainder;
    for (let i = 0; i < fullLength; i += 3) {
        const chunk = (x[i] << 16) | (x[i + 1] << 8) | x[i + 2];
        out +=
            ALPHABET[chunk >> 18] +
            ALPHABET[(chunk >> 12) & 63] +
            ALPHABET[(chunk >> 6) & 63] +
            ALPHABET[chunk & 63];
    }
    if (remainder === 1) {
        const chunk = x[fullLength];
        out += ALPHABET[chunk >> 2] + ALPHABET[(chunk << 4) & 63] + "==";
    } else if (remainder === 2) {
        const chunk = (x[fullLength] << 8) | x[fullLength + 1];
        out +=
            ALPHABET[chunk >> 10] + ALPHABET[(chunk >> 4) & 63] + ALPHABET[(chunk << 2) & 63] + "=";
    }
    return out;
};

if (import.meta.vitest) {
    const { describe, it, expect } = import.meta.vitest;

    const implementations = [
        { name: "public", decode: base64Decode, encode: (x: Uint8Array) => base64Encode(x).val },
        { name: "fallback", decode: base64DecodeFallback, encode: base64EncodeFallback },
    ];
    describe.each(implementations)("base64 $name", ({ decode, encode }) => {
        it.each([
            ["", []],
            ["Zg==", [0x66]],
            ["Zm8=", [0x66, 0x6f]],
            ["Zm9v", [0x66, 0x6f, 0x6f]],
            ["+/+/", [0xfb, 0xff, 0xbf]],
        ])("should encode and decode %j", (encoded, bytes) => {
            expect(encode(new Uint8Array(bytes))).toEqual(encoded);
            expect(decode(encoded)).toEqual({ val: new Uint8Array(bytes) });
        });

        it("should round trip large data with all byte values", () => {
            const data = Uint8Array.from({ length: 300_000 }, (_, i) => i & 0xff);
            expect(decode(encode(data) ?? "")).toEqual({ val: data });
        });

        it("should only encode the viewed part of a buffer", () => {
            const view = new Uint8Array([0, 0x66, 0x6f, 0x6f, 0]).subarray(1, 4);
            expect(encode(view)).toEqual("Zm9v");
        });

        it.each(["Zg", "Zh==", " Z\tg\n=\f=\r "])("should tolerate %j", (input) => {
            expect(decode(input)).toEqual({ val: new Uint8Array([0x66]) });
        });

        it.each([
            "Zm9*",
            "Z",
            "Zg=",
            "Zg===",
            "Z===",
            "=",
            "====",
            "Zm9v=",
            "Zg==Zg==",
            "Zg=v",
            "-_-_",
            "Zm9 ",
            "Zm9Ŷ",
        ])("should reject %j", (input) => {
            expect(decode(input)).toEqual({ err: "base64_decode" });
        });
    });

    describe.runIf(UINT8ARRAY_BASE64_SUPPORTED)("base64 fallback vs native", () => {
        it("should decode every short string the same", () => {
            const chars = ["A", "v", "/", "=", " ", "*"];
            let inputs = [""];
            for (let length = 1; length <= 6; length++) {
                inputs = inputs.flatMap((s) => chars.map((c) => s + c));
                const mismatch = inputs.find((s) => {
                    const actual = base64DecodeFallback(s);
                    const expected = base64Decode(s);
                    return (
                        actual.err !== expected.err ||
                        actual.val?.toString() !== expected.val?.toString()
                    );
                });
                expect(mismatch).toBeUndefined();
            }
        });

        it("should encode every length the same", () => {
            for (let length = 0; length < 256; length++) {
                const data = Uint8Array.from({ length }, (_, i) => (i * 167 + length) & 0xff);
                expect(base64EncodeFallback(data)).toBe(data.toBase64());
            }
        });
    });
}
