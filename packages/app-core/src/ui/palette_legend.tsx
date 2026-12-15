import { tokens } from "@fluentui/react-components";
import { type GaleLocalKey, galeStyles } from "@pistonite/celera";

import type { PistconPalette } from "pistcon-core";

import { useStyleEngine } from "./styles.ts";
import { ColorCube } from "./color_cube.tsx";

export interface PaletteLegendProps {
    palette: PistconPalette
}

const styles = galeStyles({
    container: {
        display: "inline-block",
        border: `1px solid ${tokens.colorNeutralForeground1}`,
        width: "112px",
        minWidth: "112px",
        height: "32px",
        minHeight: "32px",
        lineHeight: "16px"
    },
});
type K = {} & GaleLocalKey<keyof typeof styles>;
const useStyles = useStyleEngine.extend<K>(styles);

/** A cube indicating a color */
export const PaletteLegend: React.FC<PaletteLegendProps> = ({ palette }) => {
    const m = useStyles();
    return (
        <span aria-hidden className={m("c-container")}>
            <ColorCube borderless rgba={palette.data[0]?.outline || 0}/>
            <ColorCube borderless rgba={palette.data[1]?.outline || 0}/>
            <ColorCube borderless rgba={palette.data[2]?.outline || 0}/>
            <ColorCube borderless rgba={palette.data[3]?.outline || 0}/>
            <ColorCube borderless rgba={palette.data[4]?.outline || 0}/>
            <ColorCube borderless rgba={palette.data[5]?.outline || 0}/>
            <ColorCube borderless rgba={palette.data[6]?.outline || 0}/>
            <ColorCube borderless rgba={palette.data[0]?.fill || 0}/>
            <ColorCube borderless rgba={palette.data[1]?.fill || 0}/>
            <ColorCube borderless rgba={palette.data[2]?.fill || 0}/>
            <ColorCube borderless rgba={palette.data[3]?.fill || 0}/>
            <ColorCube borderless rgba={palette.data[4]?.fill || 0}/>
            <ColorCube borderless rgba={palette.data[5]?.fill || 0}/>
            <ColorCube borderless rgba={palette.data[6]?.fill || 0}/>
        </span>
    );
};
