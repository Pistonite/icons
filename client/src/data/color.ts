/** Definition of a color */
export type ColorDef = {
    /** hex color for outline (prefixed with #) */
    outline: string;
    /** hex color for fill (prefixed with #) */
    fill: string;
};

const defineColor = (outline: string, fill: string): ColorDef => {
    return {
        outline: `#${outline}`,
        fill: `#${fill}`,
    };
};

export const Colors = {
    StandardBlue: defineColor("69a2d5", "c1fefe"),
    StandardOrange: defineColor("8c5e28", "ffffb5"),
    StandardGreen: defineColor("568c28", "c8e6af"),
    StandardPink: defineColor("d57b69", "fec1d3"),
    StandardPurple: defineColor("613b75", "b96cf5"),
    StandardGray: defineColor("333333", "eeeeee"),
    MalicePurple: defineColor("f24c99", "ffc0fa"),
    DeepOrange: defineColor("8c5e28", "ff9900"),
    MedohGreen: defineColor("568c28", "fdfdfd"),
    NaborisOrange: defineColor("8c5e28", "fdfdfd"),
    RutaBlue: defineColor("69a2d5", "fdfdfd"),
    RudaniaRed: defineColor("d57b69", "fdfdfd"),
    SpiritPurple: defineColor("613b75", "fdfdfd"),
    LightGold: defineColor("cfa240", "ffd700"),
    DarkGold: defineColor("cfa240", "000000"),
    UltraRed: defineColor("633830", "f0673a"),
    FuseBlue: defineColor("2a767d", "59ffff"),

    ForestGreen: defineColor("2a767d", "5fb01e"),
    PowerRed: defineColor("633830", "cd3822"),
    ZoraBlue: defineColor("2a617d", "06d3e9"),
    HeavyPurple: defineColor("cfa240", "001a8e"),
    RustyGray: defineColor("4e4d4b", "8a8a8a"),
    MarbleWhite: defineColor("979995", "d6d9d3"),
} as const;

export const ColorNames = Object.keys(Colors) as ColorName[];

export type ColorName = keyof typeof Colors;

export type Palette = {
    frame: ColorName;
    center: ColorName;
    modifier: ColorName;
};

export const Palettes = {
    StandardBlue: {
        frame: "StandardBlue",
        center: "StandardBlue",
        modifier: "StandardBlue",
    },
    StandardOrange: {
        frame: "StandardOrange",
        center: "StandardOrange",
        modifier: "StandardOrange",
    },
    Incomplete: {
        frame: "StandardBlue",
        center: "StandardOrange",
        modifier: "NaborisOrange",
    },
    StandardGreen: {
        frame: "StandardGreen",
        center: "StandardGreen",
        modifier: "StandardGreen",
    },
    StandardPink: {
        frame: "StandardPink",
        center: "StandardPink",
        modifier: "StandardPink",
    },
    StandardPurple: {
        frame: "StandardPurple",
        center: "StandardPurple",
        modifier: "StandardPurple",
    },
    StandardGray: {
        frame: "StandardGray",
        center: "StandardGray",
        modifier: "StandardGray",
    },
    Malice: {
        frame: "MalicePurple",
        center: "MalicePurple",
        modifier: "MalicePurple",
    },
    MasterCycle: {
        frame: "DeepOrange",
        center: "DeepOrange",
        modifier: "DeepOrange",
    },
    Medoh: {
        frame: "StandardGreen",
        center: "MedohGreen",
        modifier: "MedohGreen",
    },
    Ruta: {
        frame: "StandardBlue",
        center: "RutaBlue",
        modifier: "RutaBlue",
    },
    Naboris: {
        frame: "StandardOrange",
        center: "NaborisOrange",
        modifier: "NaborisOrange",
    },
    Rudania: {
        frame: "StandardPink",
        center: "RudaniaRed",
        modifier: "RudaniaRed",
    },
    Gold: {
        frame: "LightGold",
        center: "NaborisOrange",
        modifier: "NaborisOrange",
    },
    DarkGold: {
        frame: "DarkGold",
        center: "DarkGold",
        modifier: "DarkGold",
    },
    UltraRed: {
        frame: "UltraRed",
        center: "UltraRed",
        modifier: "UltraRed",
    },
    FuseBlue: {
        frame: "FuseBlue",
        center: "FuseBlue",
        modifier: "FuseBlue",
    },
    PowerRed: {
        frame: "PowerRed",
        center: "PowerRed",
        modifier: "PowerRed",
    },
    ForestEmerald: {
        frame: "LightGold",
        center: "ForestGreen",
        modifier: "MedohGreen",
    },
    GoronRuby: {
        frame: "LightGold",
        center: "PowerRed",
        modifier: "RudaniaRed",
    },
    ZoraSapphire: {
        frame: "LightGold",
        center: "ZoraBlue",
        modifier: "RutaBlue",
    },
    BombPurple: {
        frame: "LightGold",
        center: "HeavyPurple",
        modifier: "SpiritPurple",
    },
    PedestalWhite: {
        frame: "MarbleWhite",
        center: "DeepOrange",
        modifier: "MarbleWhite",
    },
} as const;

export type PaletteName = keyof typeof Palettes;

export const PaletteNames = Object.keys(Palettes) as PaletteName[];
