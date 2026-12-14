/** A palette definition. A palette is just a 7-tuple of colors */
export interface PistconPalette {
    // 0 - primary frame color
    // 1 - secondary frame color
    // 2 - primary icon color
    // 3 - secondary icon color
    // 4 - reserved (may be used by some icons)
    // 5 - reserved (may be used by some icons)
    // 6 - modifier color
    data: (PistconColor | undefined | null)[];
}
/**
 * A color definition, which includes an outline (0) and fill (1).
 */
export interface PistconColor {
    /** Outline color in 0xAABBGGRR */
    outline: number;
    /** Fill color in 0xAABBGGRR */
    fill: number;
}

export const TRANSPARENT: PistconColor = {
    outline: 0,
    fill: 0,
};

export const NUM_PALETTE_COLORS = 7;

/** Size of the icons in pixels (64x64) */
export const ICON_SIZE = 64;
