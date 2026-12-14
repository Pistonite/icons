import type { Result } from "@pistonite/pure/result";

import { ICON_SIZE, type PistconErr, type PistconPalette } from "#defs";

import { RgbaArray } from "./rgba.ts";
import { nibCreateRgbaToNibMap, nibStreamSerializeRecur } from "./nib_encode.ts";
import { Nibs } from "./nib_defs.ts";
import { type NibStream, nibStreamDone } from "./nib_stream.ts";
import { nibCreateNibToRgbaMap, nibStreamDeserializeRecur } from "./nib_decode.ts";

/** Encode RGBA image to NIB */
export const nibFromRgba = (
    rgba: RgbaArray,
    palette: PistconPalette,
): Result<Uint8Array, PistconErr> => {
    if (rgba.width !== ICON_SIZE || rgba.height !== ICON_SIZE) {
        return { err: "nib_bad_dimension" };
    }
    const rgbaToNibMap = nibCreateRgbaToNibMap(palette);
    if (rgbaToNibMap.err) {
        return rgbaToNibMap;
    }
    const rgbaToNibMapVal = rgbaToNibMap.val;

    // serialize the raw pattern
    const raw = new Uint8Array(ICON_SIZE * ICON_SIZE);
    for (let i = 0; i < rgba.data.length; i++) {
        const px = rgba.data[i];
        const a = px >>> 24;
        if (a === 0) {
            raw[i] = Nibs.Transparent;
        } else {
            const nib = rgbaToNibMapVal[px] || Nibs.Transparent;
            raw[i] = nib;
        }
    }

    const stream: NibStream = {
        data: new Uint8Array(2048),
        nibIndex: 0,
    };
    nibStreamSerializeRecur(stream, raw, 0, 0, ICON_SIZE);
    return { val: nibStreamDone(stream) };
};

export const nibToRgba = (
    nib: Uint8Array,
    palette: PistconPalette,
): Result<RgbaArray, PistconErr> => {
    const stream: NibStream = {
        data: nib,
        nibIndex: 0,
    };
    try {
        const rgba = new RgbaArray(ICON_SIZE, new Uint32Array(ICON_SIZE * ICON_SIZE));
        const result = nibStreamDeserializeRecur(
            stream,
            rgba,
            nibCreateNibToRgbaMap(palette),
            0,
            0,
            ICON_SIZE,
        );
        if (result.err) {
            return result;
        }
        return { val: rgba };
    } catch (e) {
        console.error(e);
        return { err: "nib_bad_data" };
    }
};
