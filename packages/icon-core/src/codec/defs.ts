
export interface PistconLibraryData {
    builtinColors: PistconColorData[],
    builtinPalettes: { name: string, colors: string[]}[],
    builtinIcons: Record<string, PistconIconData>,
    builtinModifiers: Record<string, PistconIconData>,

}

export interface PistconIconData {
    /** Name of the icon, must only contain alphanumeric and - characters */
    name: string;
    /** Tags of the icon for searching, must only contain alphanumeric and - characters */
    tags: string[];
    /** NIB data as a base64 encoded string */
    nibBase64String: string;


}

/** A palette definition. A palette is just a 7-tuple of colors */
export interface PistconPalette {
    // 0 - primary frame color
    // 1 - secondary frame color
    // 2 - primary icon color
    // 3 - secondary icon color
    // 4 - reserved (may be used by some icons)
    // 5 - reserved (may be used by some icons)
    // 6 - modifier color
    data: (PistconColor|undefined|null)[];
}

/**
 * A color definition data. The colors are in hex
 */
export interface PistconColorData {
    name: string;
    outline: string;
    fill: string;
}

/**
 * A color definition, which includes an outline (0) and fill (1).
 * Both are 0xAABBGGRR.
 */
export interface PistconColor {
    outline: number;
    fill: number;
}

export const TRANSPARENT: PistconColor = {
    outline: 0,
    fill: 0
};
