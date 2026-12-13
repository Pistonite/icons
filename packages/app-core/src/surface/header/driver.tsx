import { Caption1, TabList, tokens } from "@fluentui/react-components";
import {
    DarkToggle,
    type GaleLocalKey,
    galeStyles,
    GitHubLink,
    LanguagePicker,
} from "@pistonite/celera";

import { useDisplayMode, useStyleEngine } from "#ui";
import { getNativeHost, useGlobalStore, usePageType } from "#store";

import { PageTab } from "./page_tab.tsx";
import {
    Color24Regular,
    Edit24Regular,
    Search24Regular,
    WrenchScrewdriver24Regular,
} from "@fluentui/react-icons";

const styles = galeStyles({
    header: {
        backgroundColor: tokens.colorNeutralBackground2,
    },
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

    const host = getNativeHost();
    const page = usePageType();
    const setPage = useGlobalStore((x) => x.setPage);
    const mode = useDisplayMode();


    return (
        <div className={m("flex-row c-header")}>
            {mode !== "mobile" && (
                <TabList
                    selectedValue={page}
                    onTabSelect={(_, data) => {
                        setPage(data.value);
                    }}
                >
                    <PageTab page="browse" icon={<Search24Regular />} />
                    <PageTab page="maker" icon={<Edit24Regular />} />
                    <PageTab page="customize" icon={<Color24Regular />} />
                    {
                        host.isLocalDev() && <PageTab page="library" icon={<WrenchScrewdriver24Regular />} />
                    }
                </TabList>
            )}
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
