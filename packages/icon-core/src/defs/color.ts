/**
 * A palette definition. A palette is just a 4-tuple of colors
 *
 * 0 - frame color
 * 1 - primary icon color
 * 2 - secondary icon color
 * 3 - modifier color
 */
export type PistconPalette = (PistconColor | undefined | null)[];
/** Number of colors in PistconPalette */
export const NUM_PALETTE_COLORS = 4;
/**
 * A color definition, which includes an outline and fill.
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

/** Size of the icons in pixels (64x64) */
export const ICON_SIZE = 64;

// note the rgba values are 0xAABBGGRR
export const DEV_COLOR_FRAME = {
    outline: 0xff008000,
    fill: 0xff0036d9,
} as const satisfies PistconColor;
export const DEV_COLOR_PRIMARY = {
    outline: 0xff000000,
    fill: 0xff808080,
} as const satisfies PistconColor;
export const DEV_COLOR_SECONDARY = {
    outline: 0xff806000,
    fill: 0xffffbf00,
} as const satisfies PistconColor;
export const DEV_COLOR_MODIFIER = {
    outline: 0xffff0000,
    fill: 0xfffdfdfd,
} as const satisfies PistconColor;
export const DEV_PALETTE = [
    DEV_COLOR_FRAME,
    DEV_COLOR_PRIMARY,
    DEV_COLOR_SECONDARY,
    DEV_COLOR_MODIFIER,
] as const satisfies PistconPalette;

const DEFAULT_COLOR_FRAME = {
    outline: 0xffd5a269,
    fill: 0xfffefec1,
} as const satisfies PistconColor;
const DEFAULT_COLOR_ICON = {
    outline: 0xff285e8c,
    fill: 0xffb5ffff,
} as const satisfies PistconColor;
export const DEFAULT_PALETTE = [
    DEFAULT_COLOR_FRAME,
    DEFAULT_COLOR_ICON,
    DEFAULT_COLOR_ICON,
    TRANSPARENT,
] as const satisfies PistconPalette;
