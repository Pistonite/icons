import { Caption1, TabList } from "@fluentui/react-components";
import {
    DarkToggle,
    type GaleLocalKey,
    galeStyles,
    GitHubLink,
    LanguagePicker,
} from "@pistonite/celera";

import { useDisplayMode, useStyleEngine } from "#ui";
import { getNativeHost, type PageType, useGlobalStore, usePageType } from "#store";

import { PageTab } from "./page_tab.tsx";
import {
    Color24Regular,
    Edit24Regular,
    Search24Regular,
    WrenchScrewdriver24Regular,
} from "@fluentui/react-icons";
import { useWindowSize } from "@uidotdev/usehooks";

const styles = galeStyles({
    "version-text": {
        overflow: "hidden",
        textOverflow: "ellipsis",
        whiteSpace: "nowrap",
    },
});
type K = {} & GaleLocalKey<keyof typeof styles>;
const useStyles = useStyleEngine.extend<K>(styles);

export const Header: React.FC = () => {
    const m = useStyles();

    const page = usePageType();
    const setPage = useGlobalStore((x) => x.setPage);
    const mode = useDisplayMode();
    const { width } = useWindowSize();
    const iconOnly = !!width && width < 520;

    return (
        <div className={m("flex-row bg-toolbar1")}>
            {/* because the page tabs can change size, and the refs will
            not point to the same component when they do, the icon-only and icon-text page lists
            need to be separate components */}
            {mode !== "mobile" && iconOnly && <PageList iconOnly page={page} setPage={setPage} />}
            {mode !== "mobile" && !iconOnly && <PageList page={page} setPage={setPage} />}
            <div className={m("flex-row gap-4")}>
                <DarkToggle />
                <LanguagePicker />
            </div>
            <div className={m("flex-1 flex-row flex-end")}>
                <div className={m("flex-row flex-centera")}>
                    <GitHubLink href="https://github.com/Pistonite/icons" />
                    <Caption1 block className={m("c-version-text pad-8")}>
                        {"v"}
                        {import.meta.env.VERSION} {import.meta.env.COMMIT.substring(0, 8)}
                    </Caption1>
                </div>
            </div>
        </div>
    );
};

interface PageListProps {
    iconOnly?: boolean;
    page: PageType;
    setPage: (page: unknown) => void;
}
const PageList: React.FC<PageListProps> = ({ iconOnly, page, setPage }) => {
    const host = getNativeHost();
    return (
        <TabList
            selectedValue={page}
            onTabSelect={(_, data) => {
                setPage(data.value);
            }}
        >
            <PageTab page="browse" icon={<Search24Regular />} iconOnly={iconOnly} />
            <PageTab page="maker" icon={<Edit24Regular />} iconOnly={iconOnly} />
            <PageTab page="customize" icon={<Color24Regular />} iconOnly={iconOnly} />
            {host.isLocalDev() && (
                <PageTab page="library" icon={<WrenchScrewdriver24Regular />} iconOnly={iconOnly} />
            )}
        </TabList>
    );
};
