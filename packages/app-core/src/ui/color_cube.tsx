import { tokens } from "@fluentui/react-components";
import { type GaleLocalKey, galeStyles } from "@pistonite/celera";

import { rgbaToHex } from "pistcon-core";

import { useStyleEngine } from "./styles.ts";

export interface ColorCubeProps {
    /** 0xAABBGGRR to display */
    rgba: number;
    /** If border should be none */
    borderless?: boolean;
}

const styles = galeStyles({
    cube: {
        display: "inline-block",
        width: "16px",
        minWidth: "16px",
        height: "16px",
        minHeight: "16px",
    },
    "cube-border": {
        border: `1px solid ${tokens.colorNeutralForeground1}`,
    }
});
type K = {} & GaleLocalKey<keyof typeof styles>;
const useStyles = useStyleEngine.extend<K>(styles);

/** A cube indicating a color */
export const ColorCube: React.FC<ColorCubeProps> = ({ rgba, borderless }) => {
    const m = useStyles();
    const cssColor = "#" + rgbaToHex(rgba);
    return (
        <span aria-hidden className={m("c-cube", !borderless && "c-cube-border")} style={{ backgroundColor: cssColor }}>
            {"\u{00A0}"}
        </span>
    );
};
