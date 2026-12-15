import { useState } from "react";
import { ResizeLayout, useTranslation } from "@pistonite/celera";
import { Body1, Body1Strong, Button, List, MessageBar, MessageBarActions, MessageBarBody, MessageBarTitle, Tab, TabList } from "@fluentui/react-components";
import { Color24Regular, Edit24Regular, PaintBrush24Regular } from "@fluentui/react-icons";
import { useWindowSize } from "@uidotdev/usehooks";

import { useLibraryStore } from "#store";
import { useStyleEngine, ColorCube, Window, WindowContent, WindowBar, ColorPicker, WindowTitle, ColorListItem, PaletteLegend } from "#ui";


export const LibraryPage: React.FC = () => {
    const m = useStyleEngine();
    const t = useTranslation();

    const colors = useLibraryStore((x) => x.library.colors);
    const palettes = useLibraryStore((x) => x.library.palettes);
    const icons = useLibraryStore((x) => x.library.icons);
    const modifiers = useLibraryStore((x) => x.library.modifiers);
    const setColor = useLibraryStore((x) => x.setColor);

    const { width } = useWindowSize();
    const narrow = !!width && width < 900;

    const [topBottomValuePercent, setTopBottomValuePercent] = useState(50);
    const [bottomIsIconPage, setBottomIsIconPage] = useState(false);
    const [colorVsPaletteValuePercent, setColorVsPaletteValuePercent] = useState(40);
    const [colorEditValuePercent, setColorEditValuePercent] = useState(30);

    const [selectedColorNameState, setSelectedColorName] = useState("");
    const selectedColorName = selectedColorNameState || Object.keys(colors)[0] || "";

    return (
        <div className={m("flex-1 flex-col min-h-0")}>
            <div className={m("bg-toolbar2")}>
                <MessageBar intent="warning" layout="singleline">
                    <MessageBarBody>
                Saving OVERWRITEs the config files locally. Reloading page or editing source files DISCARDS changes!
                    </MessageBarBody>
                    <MessageBarActions>
                        <Button>
                            Save
                        </Button>
                    </MessageBarActions>
                </MessageBar>
            </div>
            <ResizeLayout
                className={m("flex-1 min-h-0")}
                valuePercent={topBottomValuePercent}
                setValuePercent={setTopBottomValuePercent}
                minHeight={132}
                minWidth={662}
                secondMinHeight={96}
                secondMinWidth={200}
                vertical={narrow}
            >
                <ResizeLayout className={m("wh-100")}
                    valuePercent={colorVsPaletteValuePercent}
                    setValuePercent={setColorVsPaletteValuePercent}
                        minHeight={132}
                        vertical
                >
                    <ResizeLayout className={m("wh-100")}
                        valuePercent={colorEditValuePercent}
                        setValuePercent={setColorEditValuePercent}
                        minWidth={150}
                        minHeight={132}
                        secondMinWidth={512}
                    >
                        <Window>
                            <WindowTitle icon={
                                <PaintBrush24Regular/>
                            }>
                                {t("library.colors")} </WindowTitle>
                            <WindowContent>
                                <List
                                    navigationMode="items"
                                >
                                {Object.entries(colors).map(([name, color]) => {
                                    return <ColorListItem key={name} name={name} 
                                            color={color}
                                            selected={selectedColorName === name}
                                            onSelect={setSelectedColorName}
                                        />
                                })}
                                </List>
                            </WindowContent>
                        </Window>
                        <Window>
                            <WindowTitle icon={
                                <Edit24Regular/>
                            }>
                                {t(`color.${selectedColorName}`) + " ("+  selectedColorName+")"}
                            </WindowTitle>
                            <WindowContent>
                                {selectedColorName.startsWith("dev_") &&
                                    <div>
                                    <MessageBar intent="warning" >
                                        <MessageBarBody>
                                            Dev colors cannot be changed in the UI to prevent changing them by accident.
                                                Change the config file directly if needed.
                                        </MessageBarBody>
                                    </MessageBar>
                                    </div>
                                }
                                {!selectedColorName.startsWith("dev_") &&
                                        <div className={m("flex-row gap-32 pad-l-16 pad-r-16 flex-wrap")}>
                                            <ColorPicker
                                                label="Outline"
                                                rgba={colors[selectedColorName]?.outline || 0}
                                                setRgba={(rgba) => setColor(selectedColorName, rgba, colors[selectedColorName]?.fill || 0)}
                                                debounce={true}
                                            />
                                            <ColorPicker
                                                label="Fill"
                                                rgba={colors[selectedColorName]?.fill || 0}
                                                setRgba={(rgba) => setColor(selectedColorName, colors[selectedColorName]?.outline || 0, rgba)}
                                                debounce={true}
                                            />
                                        </div>
                                }
                                <Body1>
                                    To add new colors, edit the config file directly and copy an existing color.
                                </Body1>
                            </WindowContent>
                        </Window>
                    </ResizeLayout>
                        <Window>
                            <WindowTitle icon={
                                <Color24Regular/>
                            }>
                                {t("library.palettes")} </WindowTitle>
                            <WindowContent>
                                {Object.entries(palettes).map(([name, palette]) => {
                                    return <div><PaletteLegend key={name}
                                            palette={palette}
                                        />
                                    {name}
                                </div>
                                })}
                            </WindowContent>
                        </Window>
                </ResizeLayout>

                <div className={m("wh-100 flex-col o-hidden")}>
                    <TabList
                        className={m("bg-toolbar2")}
                        selectedValue={bottomIsIconPage ? "icon" : "modifier"}
                        onTabSelect={(_, data) => {
                            setBottomIsIconPage(data.value === "icon");
                        }}
                    >
                        <Tab icon={
                            <Color24Regular />
                        } value="icon">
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
