import type { Result } from "@pistonite/pure/result";

import type { PistconErr } from "#defs";

import {
    base64DecodeFallback,
    base64EncodeFallback,
    base64StandardEncodeFallback,
    detectAlphabet,
} from "./base64_fallback.ts";

/**
 * If the runtime has native Uint8Array base64 support (baseline September 2025).
 * The TypeScript lib types assume it always exists, so it has to be checked at runtime
 */
const UINT8ARRAY_BASE64_SUPPORTED = import.meta.env?.ENABLE_BASE64_JS
    ? typeof Uint8Array.fromBase64 === "function" &&
      typeof Uint8Array.prototype.toBase64 === "function"
    : true;

/**
 * Decode a base64 string in either the standard or the URL-safe alphabet (but not a mix of both).
 * Padding is optional, and ASCII whitespace is ignored.
 */
export const base64Decode = (x: string): Result<Uint8Array, PistconErr> => {
    if (!UINT8ARRAY_BASE64_SUPPORTED) {
        return base64DecodeFallback(x);
    }
    try {
        return { val: Uint8Array.fromBase64(x, { alphabet: detectAlphabet(x) }) };
    } catch (e) {
        console.error(e);
        return { err: "base64_decode" };
    }
};

/** Encode bytes as a URL-safe base64 string, without padding. */
export const base64Encode = (x: Uint8Array): Result<string, PistconErr> => {
    try {
        return {
            val: UINT8ARRAY_BASE64_SUPPORTED
                ? x.toBase64({ alphabet: "base64url", omitPadding: true })
                : base64EncodeFallback(x),
        };
    } catch (e) {
        console.error(e);
        return { err: "base64_encode" };
    }
};

/** Encode bytes as a standard base64 string, with padding. */
export const base64StandardEncode = (x: Uint8Array): Result<string, PistconErr> => {
    try {
        return {
            val: UINT8ARRAY_BASE64_SUPPORTED
                ? x.toBase64({ alphabet: "base64", omitPadding: false })
                : base64StandardEncodeFallback(x),
        };
    } catch (e) {
        console.error(e);
        return { err: "base64_encode" };
    }
};
