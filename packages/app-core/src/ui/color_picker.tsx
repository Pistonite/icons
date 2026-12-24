import { useState } from "react";
import { Field, Input } from "@fluentui/react-components";
import { HexColorPicker, RgbaStringColorPicker } from "react-colorful";
import { type GaleLocalKey, galeStyles } from "@pistonite/celera";

import { rgbaFromCss, rgbaRemoveAlpha, rgbaToHex, rgbaToRgbaCss } from "pistcon-core";

import { ColorCube } from "./color_cube.tsx";
import { useStyleEngine } from "./styles.ts";

const styles = galeStyles({
    sizing: {
        boxSizing: "border-box",
        minWidth: "200px",
        width: "200px",
    },
});
type K = {} & GaleLocalKey<keyof typeof styles>;
const useStyles = useStyleEngine.extend<K>(styles);

export interface ColorPickerProps {
    /** Field label */
    label: string;
    /** RGBA color value in 0xAABBGGRR */
    rgba: number;
    /** Callback on selection */
    setRgba: (rgba: number) => void;
    /** If A can be non-255 */
    allowAlpha?: boolean;
    /** If true, setRgba is only called when user is done changing */
    debounce: boolean;
}

/** Input field for picking color */
export const ColorPicker: React.FC<ColorPickerProps> = ( props) => {
    const { label, setRgba, allowAlpha, debounce } = props;
    const m = useStyles();

    const rgba = allowAlpha ? props.rgba : rgbaRemoveAlpha(props.rgba);
    // react-colorful pickers work with strings, so we need to convert
    // it here
    const currentColorHex = "#" + rgbaToHex(rgba, allowAlpha);
    const currentColorRgba = rgbaToRgbaCss(rgba);
    // Text input field value, which may be temporary invalid when the user
    // is typing. Always in hex. Normalized form is #RRGGBB if alpha not allowed
    // and #RRGGBBAA if alpha allowed
    const [textValue, setTextValue] = useState(currentColorHex);
    const [textFocused, setTextFocused] = useState(false);

    const onPickerChange = (css: string, isEnd: boolean) => {
        let nextRgba = rgbaFromCss(css);
        if (!allowAlpha) {
            nextRgba = rgbaRemoveAlpha(nextRgba);
        }
        // when picking color through the color picker, normalize
        // the text field
        setTextValue( "#" + rgbaToHex(nextRgba, allowAlpha));
        if (nextRgba !== rgba && (isEnd || !debounce)) {
            setRgba(nextRgba);
        }
    }

    return (
        <Field label={label} validationState="none"
            validationMessage={currentColorRgba}
            className={m("c-sizing")}
        >
            <div className={m("flex-col gap-4")}>
            {
                allowAlpha ? <RgbaStringColorPicker
                    color={currentColorRgba}
                    onChange={(color) => onPickerChange(color, false)}
                    onChangeEnd={(color)=>onPickerChange(color, true)}
                /> : 
            <HexColorPicker
                        color={currentColorHex}
                    onChange={(color) => onPickerChange(color, false)}
                    onChangeEnd={(color)=>onPickerChange(color, true)}
                    />
            }
            <Input
                    className={m("c-sizing")}
                contentBefore={<ColorCube rgba={rgba} />}
                // this focus management doesn't work if the rgba value changes externally
                // while the picker is focused, which is rare. it's way more complicated
                // to get that working with react-compiler shenanigans
                value={textFocused ? textValue : currentColorHex}
                onFocus={() => {
                    setTextFocused(true);
                    setTextValue(currentColorHex);
                }}
                onBlur={() => {
                    setTextFocused(false);
                    // normalize the text value after user clicks away
                    setTextValue(currentColorHex);
                }}
                onChange={(_, { value }) => {
                    setTextValue(value);
                    let nextRgba = rgbaFromCss(value);
                    if (!allowAlpha) {
                        nextRgba = rgbaRemoveAlpha(nextRgba);
                    }
                    if (nextRgba !== rgba) {
                        setRgba(nextRgba);
                    }
                }}
            />
            </div>
        </Field>
    );
};
