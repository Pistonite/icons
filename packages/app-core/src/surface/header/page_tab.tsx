import { forwardRef } from "react";
import { type JSXElement, Tab, Tooltip } from "@fluentui/react-components";
import { type GaleLocalKey, galeStyles, useTranslation } from "@pistonite/celera";

import type { PageType } from "#store";
import { useStyleEngine } from "#ui";
import { useWindowSize } from "@uidotdev/usehooks";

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
        const { width } = useWindowSize();
        const iconOnly = width && width < 520;
        const t = useTranslation();
        const m = useStyles();
        const label = t(`tab.${page}`);
        if (iconOnly) {
            return (
                <Tooltip content={label} relationship="label">
                    <Tab ref={ref} icon={icon} value={page} />
                </Tooltip>
            );
        }
        return (
            <Tab ref={ref} className={m("c-tab-name")} icon={icon} value={page} >
                {label}
            </Tab>
        );
    },
);
PageTab.displayName = "PageTab";
