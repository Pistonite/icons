import { tokens } from "@fluentui/react-components";
import {
    gale,
    galeStyles,
    galeGapStyles,
    galeFlexStyles,
    galePadStyles,
    galeLayoutStyles,
    galeColorStyles,
    galeOStyles,
    galeDStyles,
} from "@pistonite/celera";

const PROJECT_STYLES = galeStyles({
    ...galeLayoutStyles,
    ...galeFlexStyles,
    ...galeOStyles,
    ...galeDStyles,
    ...galeGapStyles([4, 6, 32], {}),
    ...galePadStyles([4, 8, 16], {}),
    ...galeColorStyles({
        toolbar1: tokens.colorNeutralBackground3,
        toolbar2: tokens.colorNeutralBackground2,
        toolbar3: tokens.colorNeutralBackground1,
        toolbar4: tokens.colorNeutralBackground1Hover,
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
