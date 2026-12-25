import type { Result } from "@pistonite/pure/result";

import type { PistconErr } from "#defs";

// Used by base64.ts when the runtime has no native Uint8Array base64 support.

/** The alphabet to decode the string with. The two only differ in the last 2 characters */
export const detectAlphabet = (x: string): "base64" | "base64url" =>
    /[-_]/.test(x) ? "base64url" : "base64";

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
const ALPHABET_URL = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
const PADDING = 61; // '='
const INVALID = 0xff;
const WHITESPACE = 0xfe;

/** Char code (ASCII only) to 6-bit value, WHITESPACE, or INVALID */
const createDecodeTable = (alphabet: string): Uint8Array => {
    const table = new Uint8Array(128).fill(INVALID);
    for (let i = 0; i < alphabet.length; i++) {
        table[alphabet.charCodeAt(i)] = i;
    }
    for (const c of "\t\n\f\r ") {
        table[c.charCodeAt(0)] = WHITESPACE;
    }
    return table;
};

/** Created on first use, so importing this module has no side effects */
const decodeTables: { base64?: Uint8Array; base64url?: Uint8Array } = {};
const getDecodeTable = (alphabet: "base64" | "base64url"): Uint8Array =>
    (decodeTables[alphabet] ??= createDecodeTable(alphabet === "base64" ? ALPHABET : ALPHABET_URL));

/** Same behavior as Uint8Array.fromBase64 with the detected alphabet */
export const base64DecodeFallback = (x: string): Result<Uint8Array, PistconErr> => {
    const table = getDecodeTable(detectAlphabet(x));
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
        const value = code < 128 ? table[code] : INVALID;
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

export const base64EncodeFallback = (x: Uint8Array): string => {
    return base64EncodeFallbackImpl(x, ALPHABET_URL, false);
};
export const base64StandardEncodeFallback = (x: Uint8Array): string => {
    return base64EncodeFallbackImpl(x, ALPHABET, true);
};

/** Same behavior as Uint8Array.prototype.toBase64 with the given alphabet and padding option */
const base64EncodeFallbackImpl = (x: Uint8Array, alphabet: string, padding: boolean): string => {
    let out = "";
    const remainder = x.length % 3;
    const fullLength = x.length - remainder;
    for (let i = 0; i < fullLength; i += 3) {
        const chunk = (x[i] << 16) | (x[i + 1] << 8) | x[i + 2];
        out +=
            alphabet[chunk >> 18] +
            alphabet[(chunk >> 12) & 63] +
            alphabet[(chunk >> 6) & 63] +
            alphabet[chunk & 63];
    }
    if (remainder === 1) {
        const chunk = x[fullLength];
        out += alphabet[chunk >> 2] + alphabet[(chunk << 4) & 63];
        if (padding) {
            out += "==";
        }
    } else if (remainder === 2) {
        const chunk = (x[fullLength] << 8) | x[fullLength + 1];
        out += alphabet[chunk >> 10] + alphabet[(chunk >> 4) & 63] + alphabet[(chunk << 2) & 63];
        if (padding) {
            out += "=";
        }
    }
    return out;
};

if (import.meta.vitest) {
    const { describe, it, expect } = import.meta.vitest;

    describe("base64 fallback", () => {
        it.each([
            ["", []],
            ["Zg", [0x66]],
            ["Zm8", [0x66, 0x6f]],
            ["Zm9v", [0x66, 0x6f, 0x6f]],
            ["-_-_", [0xfb, 0xff, 0xbf]],
            ["-w", [0xfb]],
            ["-_8", [0xfb, 0xff]],
        ])("should encode and decode %j", (encoded, bytes) => {
            const data = new Uint8Array(bytes);
            const standard = encoded
                .replaceAll("-", "+")
                .replaceAll("_", "/")
                .padEnd(Math.ceil(encoded.length / 4) * 4, "=");
            expect(base64EncodeFallback(data)).toEqual(encoded);
            expect(base64StandardEncodeFallback(data)).toEqual(standard);
            expect(base64DecodeFallback(encoded)).toEqual({ val: data });
            expect(base64DecodeFallback(standard)).toEqual({ val: data });
        });

        it("should round trip large data with all byte values", () => {
            const data = Uint8Array.from({ length: 300_000 }, (_, i) => i & 0xff);
            expect(base64DecodeFallback(base64EncodeFallback(data))).toEqual({ val: data });
            expect(base64DecodeFallback(base64StandardEncodeFallback(data))).toEqual({ val: data });
        });

        it("should reject non-ASCII characters", () => {
            expect(base64DecodeFallback("Zm9Ŷ")).toEqual({ err: "base64_decode" });
        });
    });

    const nativeSupported =
        typeof Uint8Array.fromBase64 === "function" &&
        typeof Uint8Array.prototype.toBase64 === "function";
    describe.runIf(nativeSupported)("base64 fallback vs native", () => {
        const decodeNative = (x: string): string | undefined => {
            try {
                return Uint8Array.fromBase64(x, { alphabet: detectAlphabet(x) }).toString();
            } catch {
                return undefined;
            }
        };

        it("should decode every short string the same", () => {
            const chars = ["A", "v", "/", "_", "=", " ", "*"];
            let inputs = [""];
            for (let length = 1; length <= 6; length++) {
                inputs = inputs.flatMap((s) => chars.map((c) => s + c));
                const mismatch = inputs.find(
                    (s) => base64DecodeFallback(s).val?.toString() !== decodeNative(s),
                );
                expect(mismatch).toBeUndefined();
            }
        });

        it("should encode every length the same", () => {
            for (let length = 0; length < 256; length++) {
                const data = Uint8Array.from({ length }, (_, i) => (i * 167 + length) & 0xff);
                expect(base64EncodeFallback(data)).toBe(
                    data.toBase64({ alphabet: "base64url", omitPadding: true }),
                );
                expect(base64StandardEncodeFallback(data)).toBe(
                    data.toBase64({ alphabet: "base64", omitPadding: false }),
                );
            }
        });
    });
}
