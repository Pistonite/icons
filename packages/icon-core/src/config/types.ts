import type { Result } from "@pistonite/pure/result";

import { rgbaFromCssStrict, base64Decode } from "#codec";
import { NUM_PALETTE_COLORS, type PistconColor, type PistconErr, type PistconPalette } from "#defs";

export interface PistconLibrary {
    colors: Record<string, PistconColor>;
    colorConfig: PistconColorConfig[];
    palettes: Record<string, PistconPalette>;
    paletteConfig: PistconPaletteConfig[];
    tags: string[];
    icons: Record<string, PistconIconData>;
    modifiers: Record<string, PistconIconData>;
}

export interface PistconIconData {
    /** Name of the icon */
    name: string;
    /** Tags of the icon */
    tags: string[];
    /** Decoded icon NIB data */
    nib: Uint8Array;
}

export interface PistconLibraryConfig {
    version: number;
    sha256: string;
    configJson: {
        colors: PistconColorConfig[];
        palettes: PistconPaletteConfig[];
    };
    iconsJson: Record<string, PistconIconConfig>;
    modifiersJson: Record<string, PistconIconConfig>;
}

const CONFIG_VERSION = 1;

export const configLoad = (config: PistconLibraryConfig): Result<PistconLibrary, PistconErr> => {
    if (config?.version !== CONFIG_VERSION) {
        return { err: "config_old_version" };
    }
    const { configJson, iconsJson, modifiersJson } = config;
    const colorRegistry: Record<string, PistconColor> = {};
    for (const colorConfig of configJson.colors) {
        const color = configConvertColor(colorConfig);
        if (color.err) {
            return color;
        }
        colorRegistry[colorConfig.name] = color.val;
    }
    const paletteRegistry: Record<string, PistconPalette> = {};
    for (const paletteConfig of configJson.palettes) {
        const palette = configConvertPalette(paletteConfig, colorRegistry);
        if (palette.err) {
            return palette;
        }
        paletteRegistry[paletteConfig.name] = palette.val;
    }
    const iconRegistry: Record<string, PistconIconData> = {};
    const tagRegistry = new Set<string>();
    for (const name in iconsJson) {
        const { tags, nibBase64String } = iconsJson[name];
        const nib = base64Decode(nibBase64String);
        if (nib.err) {
            return nib;
        }
        for (const t of tags) {
            tagRegistry.add(t);
        }
        iconRegistry[name] = {
            name,
            tags,
            nib: nib.val,
        };
    }
    const modifierRegistry: Record<string, PistconIconData> = {};
    for (const name in modifiersJson) {
        const { nibBase64String } = modifiersJson[name];
        const nib = base64Decode(nibBase64String);
        if (nib.err) {
            return nib;
        }
        modifierRegistry[name] = {
            name,
            tags: [],
            nib: nib.val,
        };
    }
    return {
        val: {
            colors: colorRegistry,
            colorConfig: configJson.colors,
            palettes: paletteRegistry,
            paletteConfig: configJson.palettes,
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
    nibBase64String: string;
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
): Result<PistconPalette, PistconErr> => {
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
    return { val: { data } };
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
): Result<PistconColor, PistconErr> => {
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
