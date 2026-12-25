// oxlint-disable react/jsx-max-depth
import { useRef, useState } from "react";
import { ResizeLayout, useTranslation } from "@pistonite/celera";
import { Body1, Button, List, MessageBar, MessageBarActions, MessageBarBody, Tab, TabList } from "@fluentui/react-components";
import { Color24Regular, Edit24Regular, Image20Regular, PaintBrush24Regular } from "@fluentui/react-icons";
import { useWindowSize } from "@uidotdev/usehooks";

import { useLibraryStore } from "#store";
import { useStyleEngine, Window, WindowContent, WindowBar, ColorPicker, WindowTitle, ColorListItem, PaletteLegend, PaletteListItem, IconLegend } from "#ui";
import { DEFAULT_PALETTE, DEV_PALETTE, NUM_PALETTE_COLORS } from "pistcon-core";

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
    const [bottomIsIconPage, setBottomIsIconPage] = useState(true);
    const [colorVsPaletteValuePercent, setColorVsPaletteValuePercent] = useState(40);
    const [colorEditValuePercent, setColorEditValuePercent] = useState(30);
    const [paletteEditValuePercent, setPaletteEditValuePercent] = useState(40);

    const [selectedColorNameState, setSelectedColorName] = useState("");
    const selectedColorName = selectedColorNameState || Object.keys(colors)[0] || "";
    const [selectedPaletteNameState, setSelectedPaletteName] = useState("");
    const selectedPaletteName = selectedPaletteNameState || Object.keys(palettes)[0] || "";
    const selectedPaletteConfig = paletteConfig.find((x) => x.name === selectedPaletteName);
    const selectedPalette = palettes[selectedPaletteName] || DEFAULT_PALETTE;

    const [iconPreviewValuePrecent, setIconPreviewValuePercent] = useState(40);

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

    const scrollEditingPaletteColorListIntoView = (selectedPaletteName: string) => {
        const selectedPaletteConfig = paletteConfig.find((x) => x.name === selectedPaletteName);
        if (!selectedPaletteConfig) {
            return;
        }
        scrollColorListItemIntoView(editingPaletteColorList1Ref.current, selectedPaletteConfig.colors[0]);
        scrollColorListItemIntoView(editingPaletteColorList2Ref.current, selectedPaletteConfig.colors[1]);
        scrollColorListItemIntoView(editingPaletteColorList3Ref.current, selectedPaletteConfig.colors[2]);
        scrollColorListItemIntoView(editingPaletteColorList4Ref.current, selectedPaletteConfig.colors[3]);
    };
    const editingPaletteColorList1Ref = useRef<HTMLDivElement | HTMLUListElement>(null);
    const editingPaletteColorList2Ref = useRef<HTMLDivElement | HTMLUListElement>(null);
    const editingPaletteColorList3Ref = useRef<HTMLDivElement | HTMLUListElement>(null);
    const editingPaletteColorList4Ref = useRef<HTMLDivElement | HTMLUListElement>(null);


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
                                <Body1>
                                    To add new colors, edit the config file directly and copy an existing color.
                                </Body1>
                            </WindowContent>
                        </Window>
                    </ResizeLayout>
                    <ResizeLayout className={m("wh-100")}
                        valuePercent={paletteEditValuePercent}
                        setValuePercent={setPaletteEditValuePercent}
                        minWidth={196}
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
                                                scrollEditingPaletteColorListIntoView(name)
                                            }}
                                        />
                                })}
                                </List>
                            </WindowContent>
                        </Window>
                        <Window background={1}>
                            <WindowTitle icon={
                                <Edit24Regular/>
                            }>
                                {t(`palette.${selectedPaletteName}`) + " ("+  selectedPaletteName+")"}
                            </WindowTitle>
                            <Window background={1}>
                                <div className={m("flex-row flex-1 min-h-0")}>
                                    <div className={m("flex-col flex-1")}>
                                        <div className={m("bg-toolbar3 pad-4 border-box")}>
                                            Frame
                                        </div>
                                        <WindowContent>
                                            <List ref={editingPaletteColorList1Ref}className={m("flex-1")}navigationMode="items">
                                                {colorConfig.map(({name}) => {
                                                    return <ColorListItem key={name} name={name} 
                                                        color={colors[name]}
                                                        selected={ selectedPaletteConfig?.colors[0] === name }
                                                        onSelect={ (name) => setPalette(selectedPaletteName, 0, name) }
                                                    />
                                                })}
                                            </List>
                                        </WindowContent>
                                    </div>
                                    <div className={m("flex-col flex-1")}>
                                        <div className={m("bg-toolbar3 pad-4 border-box")}>
                                            Icon Primary
                                        </div>
                                    <WindowContent>
                                        <List ref={editingPaletteColorList2Ref}className={m("flex-1")}navigationMode="items">
                                            {colorConfig.map(({name}) => {
                                                return <ColorListItem key={name} name={name} 
                                                    color={colors[name]}
                                                    selected={ selectedPaletteConfig?.colors[1] === name }
                                                    onSelect={ (name) => setPalette(selectedPaletteName, 1, name) }
                                                />
                                            })}
                                        </List>
                                    </WindowContent>
                                    </div>
                                    </div>
                                    <div className={m("flex-row flex-1 min-h-0")}>
                                    <div className={m("flex-col flex-1")}>
                                        <div className={m("bg-toolbar3 pad-4 border-box")}>
                                            Icon Secondary
                                        </div>
                                    <WindowContent>
                                        <List ref={editingPaletteColorList3Ref}className={m("flex-1")}navigationMode="items">
                                            {colorConfig.map(({name}) => {
                                                return <ColorListItem key={name} name={name} 
                                                    color={colors[name]}
                                                    selected={ selectedPaletteConfig?.colors[2] === name }
                                                    onSelect={ (name) => setPalette(selectedPaletteName, 2, name) }
                                                />
                                            })}
                                        </List>
                                    </WindowContent>
                                    </div>
                                    <div className={m("flex-col flex-1")}>
                                        <div className={m("bg-toolbar3 pad-4 border-box")}>
                                            Modifier
                                        </div>
                                    <WindowContent>
                                        <List ref={editingPaletteColorList4Ref}className={m("flex-1")}navigationMode="items">
                                            {colorConfig.map(({name}) => {
                                                return <ColorListItem key={name} name={name} 
                                                    color={colors[name]}
                                                    selected={ selectedPaletteConfig?.colors[3] === name }
                                                    onSelect={ (name) => setPalette(selectedPaletteName, 3, name) }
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
                <ResizeLayout className={m("wh-100")}
                    valuePercent={iconPreviewValuePrecent}
                    setValuePercent={setIconPreviewValuePercent}
                    vertical
                >
                    <Window>
                        <WindowTitle icon={<Image20Regular/>}>
                            Preview
                        </WindowTitle>
                        <WindowContent>
                            hello
                        </WindowContent>
                    </Window>
                    <Window>
                        <WindowBar>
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
                        </WindowBar>
                        <WindowContent>
                            {bottomIsIconPage &&
                                <div>{
                                Object.values(icons).map((icon) => {
                                    return <IconLegend 
                                        size={48}
                                        base={icon.data}
                                        modifier={undefined}
                                        palette={selectedPalette}
                                        key={icon.name}
                                    />
                                })}
                                </div>
                            }
                            {!bottomIsIconPage && JSON.stringify(modifiers)}
                        </WindowContent>
                    </Window>
                </ResizeLayout>
            </ResizeLayout>
        </div>
    );
};
