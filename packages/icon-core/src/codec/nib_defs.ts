export const Nibs = {
    Transparent: 0b0000,
    Escape: 0b0001, // Unused
    Palette1_0: 0b0010,
    Palette1_1: 0b0011,
    Palette2_0: 0b0100,
    Palette2_1: 0b0101,
    Palette3_0: 0b0110,
    Palette3_1: 0b0111,
    Palette4_0: 0b1000,
    Palette4_1: 0b1001,
    Palette5_0: 0b1010,
    Palette5_1: 0b1011,
    Palette6_0: 0b1100,
    Palette6_1: 0b1101,
    Palette7_0: 0b1110,
    Palette7_1: 0b1111,
} as const;
// oxlint-disable-next-line mono-dev/no-keyof-typeof-alias
export type NibType = keyof typeof Nibs;
export type Nib = (typeof Nibs)[NibType];
export type PaletteNib = (typeof Nibs)[Exclude<NibType, "Transparent" | "Escape">];

export const PatternControlCodes = {
    AllSame: 0b0000,
    Two_0001: 0b0001,
    Two_0010: 0b0010,
    Two_0011: 0b0011,
    Two_0100: 0b0100,
    Two_0101: 0b0101,
    Two_0110: 0b0110,
    Two_0111: 0b0111,
    Three_0012: 0b1000,
    Three_0102: 0b1001,
    Three_0120: 0b1010,
    Three_1002: 0b1011,
    Three_1020: 0b1100,
    Three_1200: 0b1101,
    Four: 0b1111,
} as const;

if (import.meta.vitest) {
    const { describe, test, expect } = import.meta.vitest;
    describe("nib range check", () => {
        test.each(Object.keys(Nibs))("Nibs.%s", (key) => {
            expect(Nibs[key as NibType]).toBeLessThan(16);
            expect(Nibs[key as NibType]).toBeGreaterThanOrEqual(0);
        });
        test.each(Object.keys(PatternControlCodes))("PatternControlCodes.%s", (key) => {
            expect(PatternControlCodes[key as keyof typeof PatternControlCodes]).toBeLessThan(16);
            expect(
                PatternControlCodes[key as keyof typeof PatternControlCodes],
            ).toBeGreaterThanOrEqual(0);
        });
    });
}
