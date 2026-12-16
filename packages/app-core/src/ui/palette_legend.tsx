import { tokens } from "@fluentui/react-components";
import { type GaleLocalKey, galeStyles } from "@pistonite/celera";

import { NUM_PALETTE_COLORS, type PistconPalette } from "pistcon-core";

import { useStyleEngine } from "./styles.ts";
import { ColorCube } from "./color_cube.tsx";

export interface PaletteLegendProps {
    palette: PistconPalette,
    indices?: [number, number],
}

const styles = galeStyles({
    container: {
        display: "inline-flex",
        border: `1px solid ${tokens.colorNeutralForeground1}`,
        // width: "112px",
        // minWidth: "112px",
        height: "32px",
        minHeight: "32px",
        lineHeight: "16px",
        flexWrap: "wrap",
    },
});
type K = {} & GaleLocalKey<keyof typeof styles>;
const useStyles = useStyleEngine.extend<K>(styles);

/** A cube indicating a color */
export const PaletteLegend: React.FC<PaletteLegendProps> = ({ palette, indices }) => {
    const m = useStyles();
    const width = 16 * (indices ? (indices[1] - indices[0]) : NUM_PALETTE_COLORS);
    return (
        <span aria-hidden className={m("c-container")} style={{width: `${width}px`, minWidth: `${width}px`}}>
            {
                palette.data.map((data, i) => {
                    if (indices && (i < indices[0] || i >= indices[1])) {
                        return null;
                    }
                    const value = data?.outline || 0;
                    const key = `outline_${i}_${value}`;
                    return <ColorCube borderless key={key} rgba={value}/>
                })
            }
            {
                palette.data.map((data, i) => {
                    if (indices && (i < indices[0] || i >= indices[1])) {
                        return null;
                    }
                    const value = data?.fill || 0;
                    const key = `fill_${i}_${value}`;
                    return <ColorCube borderless key={key} rgba={value}/>
                })
            }
        </span>
    );
};
