import { forwardRef } from "react";
import { useTranslation } from "@pistonite/celera";
import { ListItem } from "@fluentui/react-components";

import type { PistconColor } from "pistcon-core";

import { useStyleEngine } from "./styles.ts";
import { ColorCube } from "./color_cube.tsx";

export interface ColorListItemProps {
    name: string,
    color: PistconColor,
    selected?: boolean;
    onSelect: (name: string) => void
}

/** A list tiem showing a color */
export const ColorListItem  = forwardRef<HTMLDivElement, ColorListItemProps>(({ name, selected, color, onSelect}, ref) => {
    const m = useStyleEngine();
    const t = useTranslation();
    return (
        <ListItem ref={ref} value={name} data-value={name} className={m("list-container", selected && "list-selected")}
            onAction={() => onSelect(name)}
        >
            <span className={m("flex-row gap-4 flex-centera flex-1 list-label")}>
                <ColorCube rgba={color.outline}/>
                <ColorCube rgba={color.fill}/>
                {t(`color.${name}`)}
            </span>
        </ListItem>
    );
});
ColorListItem.displayName="ColorListItem";
