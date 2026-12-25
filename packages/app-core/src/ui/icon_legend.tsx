
import { base64Encode, base64StandardEncode, picoDecode, pngEncode, type PistconPalette } from "pistcon-core";
import { useStyleEngine } from "./styles";
// export interface IconLegendProps {
//     /** pico data */
//     data: Uint8Array;
//
//     modifierData: Uint8Array;
//
//     tags: string[];
//
//     name: string;
// }
//
// export const IconLegend: React.FC<IconLegendProps> = ({data, modifierData}) => {
// }


export interface IconLegendProps {
    /** pico data */
    base: Uint8Array;
    modifier: Uint8Array | undefined;
    palette: PistconPalette;
    size: number;
}

export const IconLegend: React.FC<IconLegendProps> = ({base, size, modifier, palette}) => {
    const m = useStyleEngine();
    const basePng =encodePngSource(base, palette);
    const modifierPng =encodePngSource(modifier, palette);
    const sizePx = size + "px";
    const styles =
        { width: sizePx,
        minWidth: sizePx,
        height: sizePx,
        minHeight: sizePx,
    };

    return <div 
        style={
        { 
                display: "inline-block",
                ...styles
    }
        } 
        className={m("pos-rel")}>
        <div style={styles}>
        </div>
        {
            !!basePng &&
                <img className={m("pos-abs")}
                    style={styles} 
                    src={basePng}
                />
        }
        {
            !!modifierPng &&
                <img className={m("pos-abs")}
                    style={styles} 
                    src={modifierPng}
                />
        }
    </div>;
    
    
}

const encodePngSource = (data: Uint8Array | undefined, palette: PistconPalette): string => {
    if (!data) {
        return "";
    }
    const rgba = picoDecode(data, palette);
    if (!rgba.val) {
        console.error("failed to decode pico: " + rgba.err);
        return "";
    }
    // all browsers support indexed pngs nowadays
    const png = pngEncode(rgba.val, true /* indexed */);
    if (!png.val) {
        console.error("failed to encode rgba to png: " + png.err);
        return "";
    }

    const base64 = base64StandardEncode(png.val);
    if (!base64.val) {
        console.error("failed to encode png to base64: " + base64.err);
        return "";
    }

    return `data:image/png;base64,${base64.val}`;
}
