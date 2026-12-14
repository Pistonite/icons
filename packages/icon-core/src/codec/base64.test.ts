import { afterEach, beforeEach, describe, expect, it, vi } from "mono-dev/vitest";

// Support is checked once when the module loads, so this needs to import the module
// after removing the native methods. The other tests are in base64.ts
describe("base64 without native support", () => {
    const fromBase64 = Object.getOwnPropertyDescriptor(Uint8Array, "fromBase64");
    const toBase64 = Object.getOwnPropertyDescriptor(Uint8Array.prototype, "toBase64");

    beforeEach(() => {
        vi.resetModules();
        Reflect.deleteProperty(Uint8Array, "fromBase64");
        Reflect.deleteProperty(Uint8Array.prototype, "toBase64");
    });

    afterEach(() => {
        if (fromBase64) {
            Object.defineProperty(Uint8Array, "fromBase64", fromBase64);
        }
        if (toBase64) {
            Object.defineProperty(Uint8Array.prototype, "toBase64", toBase64);
        }
    });

    it("should use the fallback", async () => {
        const { base64Decode, base64Encode } = await import("./base64.ts");
        const data = new Uint8Array([0x66, 0x6f]);
        expect(base64Decode("Zm8=")).toEqual({ val: data });
        expect(base64Encode(data)).toEqual({ val: "Zm8=" });
    });
});
