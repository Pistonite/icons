import type { Nib } from "./nib_defs.ts";

export interface NibStream {
    data: Uint8Array;
    nibIndex: number;
}

export const nibStreamRead = (stream: NibStream): Nib => {
    const i = stream.nibIndex++;
    const byteI = i >> 1;
    // not checking on purpose - for performance
    const byte = stream.data[byteI];
    if (i % 2 === 0) {
        return (byte & 0xf) as Nib;
    }
    return ((byte & 0xf0) >> 4) as Nib;
};

export const nibStreamWrite = (stream: NibStream, value: Nib) => {
    const i = stream.nibIndex++;
    const byteI = i >> 1;
    if (stream.data.byteLength === byteI) {
        const bigger = new Uint8Array(Math.max(2048, stream.data.byteLength * 2));
        bigger.set(stream.data);
        stream.data = bigger;
    }
    if (i % 2 === 0) {
        stream.data[byteI] = value;
        return;
    }
    stream.data[byteI] |= value << 4;
};

export const nibStreamDone = (stream: NibStream): Uint8Array => {
    return stream.data.subarray(0, (stream.nibIndex + 1) >> 1);
};
