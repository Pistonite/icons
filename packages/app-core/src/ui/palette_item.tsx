import { forwardRef } from "react";
import { ListItem } from "@fluentui/react-components";

import type { PistconPalette } from "pistcon-core";

import { useStyleEngine } from "./styles.ts";
import { useTranslation } from "@pistonite/celera";
import { PaletteLegend } from "./palette_legend.tsx";

export interface PaletteListItemProps {
    name: string,
    palette: PistconPalette,
    selected?: boolean;
    onSelect: (name: string) => void
}

/** A list tiem showing a palette */
export const PaletteListItem  = forwardRef<HTMLDivElement, PaletteListItemProps>(({ name, selected, palette, onSelect}, ref) => {
    const m = useStyleEngine();
    const t = useTranslation();
    return (
        <ListItem ref={ref} value={name} data-value={name} className={m("list-container", selected && "list-selected")}
            onAction={() => onSelect(name)}
        >
            <span className={m("flex-row gap-4 flex-centera flex-1 list-label")}>
                <PaletteLegend palette={palette}/>
                {t(`palette.${name}`)}
            </span>
        </ListItem>
    );
});
PaletteListItem.displayName="PaletteListItem";
