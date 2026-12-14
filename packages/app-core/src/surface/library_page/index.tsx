import { useState } from "react";
import { ResizeLayout, useTranslation } from "@pistonite/celera";
import { Tab, TabList } from "@fluentui/react-components";
import { Color24Regular } from "@fluentui/react-icons";

import { useLibraryStore } from "#store";
import { useStyleEngine, ColorCube } from "#ui";

export const LibraryPage: React.FC = () => {
    const m = useStyleEngine();
    const t = useTranslation();

    const [topBottomValuePercent, setTopBottomValuePercent] = useState(50);
    const [topIsColorPage, setTopIsColorPage] = useState(false);
    const [bottomIsIconPage, setBottomIsIconPage] = useState(false);
    const colors = useLibraryStore((x) => x.library.colors);
    const palettes = useLibraryStore((x) => x.library.palettes);
    const icons = useLibraryStore((x) => x.library.icons);
    const modifiers = useLibraryStore((x) => x.library.modifiers);
    return (
        <div className={m("flex-1 flex-col min-h-0")}>
            <div className={m("bg-toolbar2")}>TOOLBAR</div>
            <ResizeLayout
                className={m("flex-1 min-h-0")}
                valuePercent={topBottomValuePercent}
                setValuePercent={setTopBottomValuePercent}
                minHeight={96}
                secondMinHeight={96}
                vertical
            >
                <div className={m("wh-100 flex-col o-hidden")}>
                    <TabList
                        className={m("bg-toolbar2")}
                        selectedValue={topIsColorPage ? "color" : "palette"}
                        onTabSelect={(_, data) => {
                            setTopIsColorPage(data.value === "color");
                        }}
                    >
                        <Tab icon={<Color24Regular />} value="color">
                            {t("library.colors")}
                        </Tab>
                        <Tab icon={<Color24Regular />} value="palette">
                            {t("library.palettes")}
                        </Tab>
                    </TabList>
                    <div className={m("flex-1 min-h-0 o-auto")}>
                            {topIsColorPage && Object.entries(colors).map(([name, color]) => {
                                return <div key={name}>
                                <ColorCube rgba={color.outline} />
                                <ColorCube rgba={color.fill} />
                                {name}
                            </div>;
                            })}
                            {!topIsColorPage && <span>{JSON.stringify(palettes)}</span>}
                    </div>
                </div>
                <div className={m("wh-100 flex-col o-hidden")}>
                    <TabList
                        className={m("bg-toolbar2")}
                        selectedValue={bottomIsIconPage ? "icon" : "modifier"}
                        onTabSelect={(_, data) => {
                            setBottomIsIconPage(data.value === "icon");
                        }}
                    >
                        <Tab icon={<Color24Regular />} value="icon">
                            {t("library.icons")}
                        </Tab>
                        <Tab icon={<Color24Regular />} value="modifier">
                            {t("library.modifiers")}
                        </Tab>
                    </TabList>
                    <div className={m("flex-1 min-h-0 o-auto")}>
                        {bottomIsIconPage && JSON.stringify(icons)}
                        {!bottomIsIconPage && JSON.stringify(modifiers)}
                    </div>
                </div>
            </ResizeLayout>
        </div>
    );
};
