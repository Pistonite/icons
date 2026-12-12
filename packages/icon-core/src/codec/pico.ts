import { ICON_SIZE, type PistconPalette, type PistconResult } from "#defs";

import { picoCompress, picoDecompress } from "./pico_compress.ts";
import { picoStreamDeserializeRecur } from "./pico_decode.ts";
import { type Pico, PICO_MAX, Picos } from "./pico_defs.ts";
import { picoStreamSerializeRecur } from "./pico_encode.ts";
import { RgbaArray } from "./rgba.ts";

/** Encode RGBA image to PICO bytes. The image can be decoded with picoDecode */
export const picoEncode = (rgba: RgbaArray, palette: PistconPalette): PistconResult<Uint8Array> => {
    if (rgba.width !== ICON_SIZE || rgba.height !== ICON_SIZE) {
        return { err: "pico_bad_dimension" };
    }

    // create map of pixel rgba -> pico from the palette
    const colorMap: Record<number, Pico> = {};
    let color = palette[0];
    if (color?.outline) {
        colorMap[color.outline] = Picos.OutlineFrame;
    }
    if (color?.fill) {
        colorMap[color.fill] = Picos.FillFrame;
    }
    color = palette[1];
    if (color?.outline) {
        colorMap[color.outline] = Picos.OutlineIconPrimary;
    }
    if (color?.fill) {
        colorMap[color.fill] = Picos.FillIconPrimary;
    }
    color = palette[2];
    if (color?.outline) {
        colorMap[color.outline] = Picos.OutlineIconSecondary;
    }
    if (color?.fill) {
        colorMap[color.fill] = Picos.FillIconSecondary;
    }
    color = palette[3];
    if (color?.outline) {
        colorMap[color.outline] = Picos.OutlineModifier;
    }
    if (color?.fill) {
        colorMap[color.fill] = Picos.FillModifier;
    }

    // serialize to raw pixel map
    const raw = new Uint8Array(ICON_SIZE * ICON_SIZE);
    for (let i = 0; i < raw.length; i++) {
        raw[i] = colorMap[rgba.data[i]] ?? Picos.Transparent;
    }

    const stream = {
        data: new Uint8Array(ICON_SIZE * ICON_SIZE),
        len: 0,
    };

    const ok = picoStreamSerializeRecur(stream, raw, 0, ICON_SIZE);
    const serialized = ok
        ? stream.data.subarray(0, stream.len)
        : // serialized is larger than raw, just use raw
          raw;
    return picoCompress(serialized);
};

/** Decode PICO bytes to RGBA image */
export const picoDecode = (
    bytes: Uint8Array,
    palette: PistconPalette,
): PistconResult<RgbaArray> => {
    const decompressed = picoDecompress(bytes);
    if (decompressed.err) {
        return decompressed;
    }
    const picos = decompressed.val;
    const colorMap = new Uint32Array(PICO_MAX + 1);
    colorMap[Picos.OutlineFrame] = palette[0]?.outline ?? 0;
    colorMap[Picos.FillFrame] = palette[0]?.fill ?? 0;
    colorMap[Picos.OutlineIconPrimary] = palette[1]?.outline ?? 0;
    colorMap[Picos.FillIconPrimary] = palette[1]?.fill ?? 0;
    colorMap[Picos.OutlineIconSecondary] = palette[2]?.outline ?? 0;
    colorMap[Picos.FillIconSecondary] = palette[2]?.fill ?? 0;
    colorMap[Picos.OutlineModifier] = palette[3]?.outline ?? 0;
    colorMap[Picos.FillModifier] = palette[3]?.fill ?? 0;

    const out = new Uint32Array(ICON_SIZE * ICON_SIZE);

    // special case for raw pixel map.
    // since if the picos start with a color, it has to either be a full solid fill,
    // which will only have one byte, or a raw pixel map
    if (picos.length === out.length && picos[0] < Picos.ControlDiv4One) {
        for (let i = 0; i < out.length; i++) {
            if (picos[i] >= Picos.ControlDiv4One) {
                return { err: "pico_bad_data" };
            }
            out[i] = colorMap[picos[i]];
        }
        return { val: new RgbaArray(ICON_SIZE, out) };
    }

    const stream = { data: picos, len: 0 };
    const ok = picoStreamDeserializeRecur(stream, colorMap, out, 0, ICON_SIZE);
    if (!ok || stream.len !== picos.length) {
        return { err: "pico_bad_data" };
    }
    return { val: new RgbaArray(ICON_SIZE, out) };
};
