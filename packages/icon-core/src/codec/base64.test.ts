import { afterEach, beforeEach, describe, expect, it, vi } from "mono-dev/vitest";

import { base64Decode, base64Encode, base64StandardEncode } from "./base64.ts";

describe("base64Encode", () => {
    it.each([
        ["", []],
        ["Zg", [0x66]],
        ["Zm8", [0x66, 0x6f]],
        ["Zm9v", [0x66, 0x6f, 0x6f]],
        ["-_-_", [0xfb, 0xff, 0xbf]],
        ["-_8", [0xfb, 0xff]],
    ])("should encode to URL-safe alphabet without padding: %j", (encoded, bytes) => {
        expect(base64Encode(new Uint8Array(bytes))).toEqual({ val: encoded });
    });

    it("should only encode the viewed part of a buffer", () => {
        const view = new Uint8Array([0, 0x66, 0x6f, 0x6f, 0]).subarray(1, 4);
        expect(base64Encode(view)).toEqual({ val: "Zm9v" });
    });
});

describe("base64StandardEncode", () => {
    it.each([
        ["", []],
        ["Zg==", [0x66]],
        ["+/+/", [0xfb, 0xff, 0xbf]],
        ["+/8=", [0xfb, 0xff]],
    ])("should encode to standard alphabet with padding: %j", (encoded, bytes) => {
        expect(base64StandardEncode(new Uint8Array(bytes))).toEqual({ val: encoded });
    });
});

describe("base64Decode", () => {
    beforeEach(() => {
        // decode errors are logged
        vi.spyOn(console, "error").mockImplementation(() => {});
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    it("should decode empty string", () => {
        expect(base64Decode("")).toEqual({ val: new Uint8Array([]) });
    });

    it.each(["+/8", "+/8=", "-_8", "-_8="])(
        "should decode either alphabet with optional padding: %j",
        (input) => {
            expect(base64Decode(input)).toEqual({ val: new Uint8Array([0xfb, 0xff]) });
        },
    );

    it.each(["Zg", "Zg==", "Zh==", " Z\tg\n=\f=\r "])("should tolerate %j", (input) => {
        expect(base64Decode(input)).toEqual({ val: new Uint8Array([0x66]) });
    });

    it.each(["+/-_", "-_+/"])("should reject mixed alphabets: %j", (input) => {
        expect(base64Decode(input)).toEqual({ err: "base64_decode" });
    });

    it.each(["Zg=", "Zg===", "Z===", "=", "====", "Zm9v=", "Zg==Zg==", "Zg=v"])(
        "should reject incorrect padding: %j",
        (input) => {
            expect(base64Decode(input)).toEqual({ err: "base64_decode" });
        },
    );

    it.each(["Z", "Zm9vZ", "Zm9*", "Zm9\u00a0", "Zm9Ŷ"])(
        "should reject invalid input: %j",
        (input) => {
            expect(base64Decode(input)).toEqual({ err: "base64_decode" });
        },
    );
});

it("should round trip large data with all byte values", () => {
    const data = Uint8Array.from({ length: 300_000 }, (_, i) => i & 0xff);
    expect(base64Decode(base64Encode(data).val ?? "")).toEqual({ val: data });
});
