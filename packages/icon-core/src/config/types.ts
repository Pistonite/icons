import { rgbaFromCssStrict, base64Decode } from "#codec";
import {
    NUM_PALETTE_COLORS,
    type PistconResult,
    type PistconColor,
    type PistconPalette,
} from "#defs";

/** Runtime data of the library */
export interface PistconLibrary {
    colors: Record<string, PistconColor>;
    colorConfig: PistconColorConfig[];
    palettes: Record<string, PistconPalette>;
    paletteConfig: PistconPaletteConfig[];
    tags: string[];
    icons: Record<string, PistconIconData>;
    modifiers: Record<string, PistconIconData>;
}

/** Runtime data of an icon */
export interface PistconIconData {
    /** Name of the icon */
    name: string;
    /** Tags of the icon */
    tags: string[];
    /** Decoded icon data */
    data: Uint8Array;
}

/** Raw library data */
export interface PistconLibraryConfig {
    /**
     * Config version, used to evict stale cache in user's browsers
     * The version field must be at the top of the JSON structure
     */
    version: number;
    /** Hash used to check for updates */
    sha256: string;
    /** Data of the library */
    data: PistconLibraryConfigData;
}

export interface PistconLibraryConfigData {
    colorsJson: PistconLibraryConfigColors;
    iconsJson: Record<string, PistconIconConfig>;
    modifiersJson: Record<string, PistconIconConfig>;
}

export interface PistconLibraryConfigColors {
    colors: PistconColorConfig[];
    palettes: PistconPaletteConfig[];
}

export const CONFIG_VERSION = 2;

export const configLoad = (
    version: number,
    config: PistconLibraryConfigData,
): PistconResult<PistconLibrary> => {
    if (version !== CONFIG_VERSION) {
        return { err: "config_old_version" };
    }
    const { colorsJson, iconsJson, modifiersJson } = config;
    const colorRegistry: Record<string, PistconColor> = {};
    for (const colorConfig of colorsJson.colors) {
        const color = configConvertColor(colorConfig);
        if (color.err) {
            return color;
        }
        colorRegistry[colorConfig.name] = color.val;
    }
    const paletteRegistry: Record<string, PistconPalette> = {};
    for (const paletteConfig of colorsJson.palettes) {
        const palette = configConvertPalette(paletteConfig, colorRegistry);
        if (palette.err) {
            return palette;
        }
        paletteRegistry[paletteConfig.name] = palette.val;
    }
    const iconRegistry: Record<string, PistconIconData> = {};
    const tagRegistry = new Set<string>();
    for (const name in iconsJson) {
        const { tags, data } = iconsJson[name];
        const decoded = base64Decode(data);
        if (decoded.err) {
            return decoded;
        }
        for (const t of tags) {
            tagRegistry.add(t);
        }
        iconRegistry[name] = {
            name,
            tags,
            data: decoded.val,
        };
    }
    const modifierRegistry: Record<string, PistconIconData> = {};
    for (const name in modifiersJson) {
        const decoded = base64Decode(modifiersJson[name].data);
        if (decoded.err) {
            return decoded;
        }
        modifierRegistry[name] = {
            name,
            tags: [],
            data: decoded.val,
        };
    }
    return {
        val: {
            colors: colorRegistry,
            colorConfig: colorsJson.colors,
            palettes: paletteRegistry,
            paletteConfig: colorsJson.palettes,
            tags: [...tagRegistry],
            icons: iconRegistry,
            modifiers: modifierRegistry,
        },
    };
};

export interface PistconIconConfig {
    /** Tags for this icon */
    tags: string[];
    /** Image data */
    data: string;
}

export interface PistconPaletteConfig {
    /** Name (identifier) of the palette, snake_case */
    name: string;
    /** Color identifiers */
    colors: string[];
}

export const configConvertPalette = (
    paletteConfig: PistconPaletteConfig,
    colorRegistry: Record<string, PistconColor>,
): PistconResult<PistconPalette> => {
    if (paletteConfig.colors.length !== NUM_PALETTE_COLORS) {
        return { err: "config_bad_color_length" };
    }
    const data: PistconColor[] = Array.from({ length: NUM_PALETTE_COLORS });
    for (let i = 0; i < NUM_PALETTE_COLORS; i++) {
        const colorName = paletteConfig.colors[i];
        if (!colorName || !(colorName in colorRegistry)) {
            return { err: "config_bad_color_name" };
        }
        data[i] = colorRegistry[colorName];
    }
    return { val: data };
};

/** Color definition in the config file */
export interface PistconColorConfig {
    /** Name (identifier) of the color, snake_case */
    name: string;
    /** Outline #RRGGBB */
    outline: string;
    /** Fill #RRGGBB */
    fill: string;
}

export const configConvertColor = (
    colorConfig: PistconColorConfig,
): PistconResult<PistconColor> => {
    const outline = rgbaFromCssStrict(colorConfig.outline);
    if (outline.err) {
        return outline;
    }
    const fill = rgbaFromCssStrict(colorConfig.fill);
    if (fill.err) {
        return fill;
    }
    return {
        val: {
            outline: outline.val,
            fill: fill.val,
        },
    };
};
