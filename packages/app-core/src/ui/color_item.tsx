import { forwardRef } from "react";
import { GaleLocalKey, galeStyles, useTranslation } from "@pistonite/celera";
import { ListItem, tokens } from "@fluentui/react-components";

import { PistconColor } from "pistcon-core";

import { useStyleEngine } from "./styles.ts";
import { ColorCube } from "./color_cube.tsx";

export interface ColorListItemProps {
    name: string,
    color: PistconColor,
    selected?: boolean;
    onSelect: (name: string) => void
}


const styles = galeStyles({
    container: {
        ":hover": {
            backgroundColor: tokens.colorNeutralBackground1Hover,
        },
        boxSizing: "border-box",
        border: `1px solid transparent`,
        padding: "2px",
    },
    selected: {
        border: `1px solid ${tokens.colorBrandStroke1}`,
        borderRadius: "2px"
    },
    label: {
        whiteSpace: "nowrap",
        textOverflow: "hidden",
        overflow: "hidden"
    }
});
type K = {} & GaleLocalKey<keyof typeof styles>;
const useStyles = useStyleEngine.extend<K>(styles);

/** A list tiem showing a color */
export const ColorListItem  = forwardRef<HTMLDivElement, ColorListItemProps>(({ name, selected, color, onSelect}, ref) => {
    const m = useStyles();
    const t = useTranslation();
    return (
        <ListItem ref={ref} value={name} data-value={name} className={m("c-container", selected && "c-selected")}
            onAction={() => onSelect(name)}
        >
            <span className={m("flex-row gap-4 flex-centera flex-1 c-label")}>
                <ColorCube rgba={color.outline}/>
                <ColorCube rgba={color.fill}/>
                {t(`color.${name}`)}
            </span>
        </ListItem>
    );
});
ColorListItem.displayName="ColorListItem";
