import { tokens } from "@fluentui/react-components";
import {
    gale,
    galeStyles,
    galeGapStyles,
    galeFlexStyles,
    galePadStyles,
    useDisplayMode as pureUseDisplayMode,
    galeLayoutStyles,
    galeColorStyles,
    galeOStyles,
} from "@pistonite/celera";

const PROJECT_STYLES = galeStyles({
    ...galeLayoutStyles,
    ...galeFlexStyles,
    ...galeOStyles,
    ...galeGapStyles([4, 6, 32], {}),
    ...galePadStyles([4, 8, 16], {}),
    ...galeColorStyles({
        toolbar1: tokens.colorNeutralBackground3,
        toolbar2: tokens.colorNeutralBackground2,
        toolbar3: tokens.colorNeutralBackground1Hover,
    }),
    "list-container": {
        ":hover": {
            backgroundColor: tokens.colorNeutralBackground3Hover,
        },
        boxSizing: "border-box",
        border: `1px solid transparent`,
        padding: "2px",
    },
    "list-selected": {
        border: `1px solid ${tokens.colorBrandStroke1}`,
        borderRadius: "2px"
    },
    "list-label": {
        whiteSpace: "nowrap",
        textOverflow: "hidden",
        overflow: "hidden"
    }
});
type G = {} & keyof typeof PROJECT_STYLES;
export const useStyleEngine = gale<G>(PROJECT_STYLES);

// const DISPLAY_MODES = ["normal", "narrow", "mobile"] as const;
// export type DisplayMode = {} & (typeof DISPLAY_MODES)[number];
// export const useDisplayMode = pureUseDisplayMode<DisplayMode>;
