import { forwardRef } from "react";
import { type JSXElement, Tab } from "@fluentui/react-components";
import { type GaleLocalKey, galeStyles, useTranslation } from "@pistonite/celera";

import type { PageType } from "#store";
import { useDisplayMode, useStyleEngine } from "#ui";

const styles = galeStyles({
    "tab-name": {
        minWidth: "100px",
    },
});
type K = {} & GaleLocalKey<keyof typeof styles>;
const useStyles = useStyleEngine.extend<K>(styles);

interface PageTabProps {
    /** the page to display for this tab */
    page: PageType;
    /** icon for the page tab*/
    icon: JSXElement;
}
export const PageTab: React.FC<PageTabProps> = forwardRef<HTMLButtonElement, PageTabProps>(
    ({ page, icon }, ref) => {
        const mode = useDisplayMode();
        const t = useTranslation();
        const m = useStyles();
        return (
            <Tab
                ref={ref}
                className={m(mode === "normal" && "c-tab-name")}
                icon={icon}
                value={page}
            >
                {mode === "normal" && t(`tab.${page}`)}
            </Tab>
        );
    },
);
PageTab.displayName = "PageTab";
