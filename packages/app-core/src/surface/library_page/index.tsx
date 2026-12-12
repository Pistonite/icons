// oxlint-disable react/jsx-max-depth
import { useRef, useState } from "react";
import { ResizeLayout, useTranslation } from "@pistonite/celera";
import { Accordion, AccordionHeader, AccordionItem, AccordionPanel, Body1, Body1Strong, Button, List, MessageBar, MessageBarActions, MessageBarBody, MessageBarTitle, Tab, TabList } from "@fluentui/react-components";
import { Color24Regular, Edit24Regular, PaintBrush24Regular } from "@fluentui/react-icons";
import { useWindowSize } from "@uidotdev/usehooks";

import { useLibraryStore } from "#store";
import { useStyleEngine, ColorCube, Window, WindowContent, WindowBar, ColorPicker, WindowTitle, ColorListItem, PaletteLegend, PaletteListItem } from "#ui";
import { useCallbackRef } from "use-callback-ref";
import { NUM_PALETTE_COLORS } from "pistcon-core";

const EDITING_PALETTE_PAGE_COLOR_INDEX = {
    "frame": 0,
    "icon": 2,
    "extra": 4,
    "modifier": 6,
} as const;
type EditingPalettePage = keyof typeof EDITING_PALETTE_PAGE_COLOR_INDEX; 

export const LibraryPage: React.FC = () => {
    const m = useStyleEngine();
    const t = useTranslation();

    const colors = useLibraryStore((x) => x.library.colors);
    const colorConfig = useLibraryStore((x) => x.library.colorConfig);
    const palettes = useLibraryStore((x) => x.library.palettes);
    const paletteConfig = useLibraryStore((x) => x.library.paletteConfig);
    const icons = useLibraryStore((x) => x.library.icons);
    const modifiers = useLibraryStore((x) => x.library.modifiers);
    const setColor = useLibraryStore((x) => x.setColor);
    const setPalette = useLibraryStore((x) => x.setPalette);

    const { width } = useWindowSize();
    const narrow = !!width && width < 900;

    const [topBottomValuePercent, setTopBottomValuePercent] = useState(50);
    const [bottomIsIconPage, setBottomIsIconPage] = useState(false);
    const [colorVsPaletteValuePercent, setColorVsPaletteValuePercent] = useState(40);
    const [colorEditValuePercent, setColorEditValuePercent] = useState(30);
    const [paletteEditValuePercent, setPaletteEditValuePercent] = useState(40);

    const [selectedColorNameState, setSelectedColorName] = useState("");
    const selectedColorName = selectedColorNameState || Object.keys(colors)[0] || "";
    const [selectedPaletteNameState, setSelectedPaletteName] = useState("");
    const selectedPaletteName = selectedPaletteNameState || Object.keys(palettes)[0] || "";
    const selectedPaletteConfig = paletteConfig.find((x) => x.name === selectedPaletteName);
    const [editingPalettePage, setEditingPalettePage] = useState<EditingPalettePage>("frame");

    const scrollColorListItemIntoView = (list: HTMLDivElement | HTMLUListElement | null, selectedName: string | undefined) => {
        if (!list || !selectedName) {
            return;
        }
        const selectedIndex = colorConfig.findIndex((x) => x.name === selectedName);
        if (selectedIndex < 0 || selectedIndex >= list.childElementCount) {
            return;
        }
        const child = list.children.item(selectedIndex);
        if (!child) {
            return;
        }
        const parent = list.parentElement;
        if (parent) {
            // check if child already visible, commented out because it looks kind of weird
            // if it doesn't always scroll
            // const childRect = child.getBoundingClientRect();
            // const parentRect = parent.getBoundingClientRect();
            // if (childRect.top >= parentRect.top && childRect.bottom <= parentRect.bottom) {
            //     return;
            // }
            parent.style.scrollBehavior = "smooth";
        }
        child.scrollIntoView();
        if (parent) {
            parent.style.scrollBehavior = "initial";
        }
    };

    const scrollEditingPaletteColorListIntoView = (selectedPaletteName: string, editingPalettePage: EditingPalettePage) => {
        const selectedPaletteConfig = paletteConfig.find((x) => x.name === selectedPaletteName);
        if (!selectedPaletteConfig) {
            return;
        }
        const colorIndex = EDITING_PALETTE_PAGE_COLOR_INDEX[editingPalettePage];
        scrollColorListItemIntoView(editingPaletteColorList1Ref.current, selectedPaletteConfig.colors[colorIndex]);
        scrollColorListItemIntoView(editingPaletteColorList2Ref.current, selectedPaletteConfig.colors[colorIndex + 1]);
    };
    const editingPaletteColorList1Ref = useRef<HTMLDivElement | HTMLUListElement>(null);
    const editingPaletteColorList2Ref = useRef<HTMLDivElement | HTMLUListElement>(null);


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
                        <Window background={1}>
                            <WindowTitle icon={
                                <PaintBrush24Regular/>
                            }>
                                {t("library.colors")} </WindowTitle>
                            <WindowContent>
                                <List
                                    navigationMode="items"
                                >
                                {colorConfig.map(({name}) => {
                                    return <ColorListItem key={name} name={name} 
                                            color={colors[name]}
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
                    <ResizeLayout className={m("wh-100")}
                        valuePercent={paletteEditValuePercent}
                        setValuePercent={setPaletteEditValuePercent}
                        minWidth={240}
                        minHeight={132}
                        secondMinWidth={100}
                    >
                        <Window background={1}>
                            <WindowTitle icon={
                                <Color24Regular/>
                            }>
                                {t("library.palettes")} </WindowTitle>
                            <WindowContent>
                                <List
                                    navigationMode="items"
                                >
                                {paletteConfig.map(({name}) => {
                                    return <PaletteListItem key={name} name={name} palette={palettes[name]} 
                                            selected={selectedPaletteName === name}
                                            onSelect={(name) => {
                                                setSelectedPaletteName(name);
                                                scrollEditingPaletteColorListIntoView(name, editingPalettePage)
                                            }}
                                        />
                                })}
                                </List>
                            </WindowContent>
                        </Window>
                        <Window>
                            <WindowTitle icon={
                                <Edit24Regular/>
                            }>
                                {t(`palette.${selectedPaletteName}`) + " ("+  selectedPaletteName+")"}
                            </WindowTitle>
                        <Window background={1}>
                            <WindowBar>
                    <TabList
                        className={m("bg-toolbar2")}
                        selectedValue={editingPalettePage}
                        onTabSelect={(_, data) => {
                                            const newPage = data.value as EditingPalettePage;
                            setEditingPalettePage(newPage);
                                            scrollEditingPaletteColorListIntoView(selectedPaletteName, newPage)
                        }}
                    >
                        <Tab value="frame" style={{padding: "4px 10px"}}>
                                            <span className={m("flex-inline flex-centera gap-6")}>
                                                {t("library.frame")}
                                                { !!palettes[selectedPaletteName] && <PaletteLegend palette={palettes[selectedPaletteName]} indices={[0, 2]} /> }
                                            </span>
                        </Tab>
                        <Tab value="icon" style={{padding: "4px 10px"}}>
                                            <span className={m("flex-inline flex-centera gap-6")}>
                                                {t("library.icon")}
                                                { !!palettes[selectedPaletteName] && <PaletteLegend palette={palettes[selectedPaletteName]} indices={[2, 4]} /> }
                                            </span>
                        </Tab>
                        <Tab value="extra" style={{padding: "4px 10px"}}>
                                            <span className={m("flex-inline flex-centera gap-6")}>
                                                {t("library.extra")}
                                                { !!palettes[selectedPaletteName] && <PaletteLegend palette={palettes[selectedPaletteName]} indices={[4, 6]} /> }
                                            </span>
                        </Tab>
                        <Tab value="modifier" style={{padding: "4px 10px"}}>
                                            <span className={m("flex-inline flex-centera gap-6")}>
                                                {t("library.modifier")}
                                                { !!palettes[selectedPaletteName] && <PaletteLegend palette={palettes[selectedPaletteName]} indices={[6, 7]} /> }
                                            </span>
                        </Tab>
                    </TabList>
                                </WindowBar>
                                <div className={m("flex-row flex-1 min-h-0")}>
                                    <WindowContent>
                                        <List ref={editingPaletteColorList1Ref}className={m("flex-1")}navigationMode="items">
                                            {colorConfig.map(({name}) => {
                                                return <ColorListItem key={name} name={name} 
                                                    color={colors[name]}
                                                    selected={
                                                        selectedPaletteConfig?.colors[EDITING_PALETTE_PAGE_COLOR_INDEX[editingPalettePage]]
                                                        === name
                                                    }
                                                    onSelect={
                                                        (name) => {
                                                            setPalette(selectedPaletteName, EDITING_PALETTE_PAGE_COLOR_INDEX[editingPalettePage], name)
                                                        }
                                                    }
                                                />
                                            })}
                                        </List>
                                    </WindowContent>
                                    <div
                                        // this hack makes the list mounted since we need to scroll it
                                        // and fxxking react compiler does NOT want me to useEffect/useState
                                        style = {{
                                            display: "contents",
                                            ...(EDITING_PALETTE_PAGE_COLOR_INDEX[editingPalettePage] === NUM_PALETTE_COLORS - 1 ? {
                                                pointerEvents: "none",
                                                visibility: "hidden"
                                            } : {})
                                        }}
                                    >
                                        <WindowContent
                                        >
                                            <List ref={editingPaletteColorList2Ref}className={m("flex-1")}navigationMode="items"
                                            >
                                                {colorConfig.map(({name}) => {
                                                    return <ColorListItem key={name} name={name} 
                                                        color={colors[name]}
                                                        selected={
                                                            selectedPaletteConfig?.colors[EDITING_PALETTE_PAGE_COLOR_INDEX[editingPalettePage] + 1]
                                                                === name
                                                        }
                                                        onSelect={(name) => {
                                                            setPalette(selectedPaletteName, EDITING_PALETTE_PAGE_COLOR_INDEX[editingPalettePage] + 1, name)
                                                        }}
                                                    />
                                                })}
                                            </List>
                                        </WindowContent>
                                    </div>
                                </div>
                        </Window>
                        </Window>
                    </ResizeLayout>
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
