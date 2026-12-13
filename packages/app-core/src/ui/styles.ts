import {
    gale,
    galeStyles,
    galeGapStyles,
    galeFlexStyles,
    galePadStyles,
    useDisplayMode as pureUseDisplayMode,
    galeLayoutStyles,
} from "@pistonite/celera";

const PROJECT_STYLES = galeStyles({
    ...galeLayoutStyles,
    ...galeFlexStyles,
    ...galeGapStyles([4], {}),
    ...galePadStyles([4, 8], {}),
    test: {},
    test1: {},
});
type G = {} & keyof typeof PROJECT_STYLES;
export const useStyleEngine = gale<G>(PROJECT_STYLES);

const DISPLAY_MODES = ["normal", "narrow", "mobile"] as const;
export type DisplayMode = {} & (typeof DISPLAY_MODES)[number];
export const useDisplayMode = pureUseDisplayMode<DisplayMode>;
