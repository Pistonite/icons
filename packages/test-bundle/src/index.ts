import { base64Encode, base64Decode } from "pistcon-core";

export const encodeOrDecode = (data: string | Uint8Array, encode: boolean) => {
    if (encode) {
        console.log(base64Encode(data as Uint8Array));
    } else {
        console.log(base64Decode(data as string));
    }
}
