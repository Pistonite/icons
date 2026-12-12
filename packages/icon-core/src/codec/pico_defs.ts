/** Alphabet for the PICO (Piston Icon) encoding */
export const Picos = {
    /** Transparent pixel */
    Transparent: 0b00000,

    // color pixels
    FillIconPrimary: 0b0001,
    OutlineIconPrimary: 0b00010,
    FillIconSecondary: 0b0011,
    OutlineIconSecondary: 0b00100,
    FillFrame: 0b00101,
    OutlineFrame: 0b00110,
    FillModifier: 0b00111,
    OutlineModifier: 0b01000,

    // each control code divides the current block into 4 half sized blocks:
    // a b
    // c d
    
    /** Quadrant a == b == c == d */
    ControlDiv4One: 0b01111,

    /** Quadrant a == c', b == d' */
    ControlMirrorVertical: 0b10000,
    /** Quadrant a == b', c == d' */
    ControlMirrorHorizontal: 0b10001,
    ControlDiv4Three_0012: 0b10010,
    ControlDiv4Three_0102: 0b10011,
    ControlDiv4Three_0120: 0b10100,
    ControlDiv4Three_1002: 0b10101,
    ControlDiv4Three_1020: 0b10110,
    ControlDiv4Three_1200: 0b10111,

    ControlDiv4Four: 0b11000,
    ControlDiv4Two_0001: 0b11001,
    ControlDiv4Two_0010: 0b11010,
    ControlDiv4Two_0011: 0b11011,
    ControlDiv4Two_0100: 0b11100,
    ControlDiv4Two_0101: 0b11101,
    ControlDiv4Two_0110: 0b11110,
    ControlDiv4Two_0111: 0b11111,
} as const;
// oxlint-disable-next-line mono-dev/no-keyof-typeof-alias
export type PicoType = keyof typeof Picos;
export type Pico = (typeof Picos)[PicoType];
/** Max value of a Pico */
export const PICO_MAX = 31;
export const PICO_BITS = 5;
// note: because huffman coding has max bit length N - 1, where N is number
// of characters in the alphabet, ensure the coding has max bit length 31
// (for 0-31 = 32 characters) is needed since our BitStream implementation
// handles max reading 31 bits at a time.

if (import.meta.vitest) {
    const { describe, test, expect } = import.meta.vitest;
    describe("pico defs check", () => {
        test.each(Object.keys(Picos))("range of Picos.%s", (key) => {
            expect(Picos[key as PicoType]).toBeLessThanOrEqual(PICO_MAX);
            expect(Picos[key as PicoType]).toBeGreaterThanOrEqual(0);
        });
        test("uniqueness", () => {
            expect(new Set(Object.values(Picos))).toHaveLength(Object.keys(Picos).length);
        });
        test("control codes are greater than all other codes", () => {
            const isControl = ([key]: [string, Pico]) => key.startsWith("Control");
            const entries = Object.entries(Picos);
            const controls = entries.filter(isControl).map(([, pico]) => pico);
            const others = entries.filter((x) => !isControl(x)).map(([, pico]) => pico);
            expect(controls).not.toHaveLength(0);
            expect(others).not.toHaveLength(0);
            expect(Math.min(...controls)).toBeGreaterThan(Math.max(...others));
            expect(Math.min(...controls)).toBe(Picos.ControlDiv4One);
        });
        test("pico bit and max agree", () => {
            expect(Math.pow(2, PICO_BITS)).toBe(PICO_MAX + 1);
        });
    });
}
