import fs from "node:fs";
import { pngDecode, pngEncode } from "./codec/png.ts";
import { nibFromRgba, Nibs, nibToRgba } from "./codec/nib.ts";


const main = () => {
    const originalBuf = fs.readFileSync("../../img/icons/shrine/shrine.png");
    console.log("Original Size: " + originalBuf.length);

    const rgba = pngDecode(originalBuf);
    if (rgba.err) {
        console.error(rgba.err);
        return;
    }

    const nib = nibFromRgba(rgba.val, {
        [0xff0036d9]: Nibs.Palette1_0,
        [0xff008000]: Nibs.Palette1_1,
        [0xff808080]: Nibs.Palette2_0,
        [0xff000000]: Nibs.Palette2_1,
        [0xffffffff]: Nibs.Palette7_0,
        [0xff0000ff]: Nibs.Palette7_1,
    });
    if (nib.err) {
        console.error(nib.err);
        return;
    }
    console.log("Nib Size: " + nib.val.length);

    const rgba2 = nibToRgba(nib.val, {
        [Nibs.Palette1_0]: 0xff0036d9,
        [Nibs.Palette1_1]: 0xff008000,
        [Nibs.Palette2_0]: 0xff808080,
        [Nibs.Palette2_1]: 0xff000000,
        [Nibs.Palette7_0]: 0xffffffff,
        [Nibs.Palette7_1]: 0xff0000ff,
    });
    if (rgba2.err) {
        console.error(nib.err);
        return;
    }

    const png2 = pngEncode(rgba2.val);
    if (png2.err) {
        console.error(png2.err);
        return;
    }

    console.log("Rendered Size: " + png2.val.length);
    fs.writeFileSync("test.png", png2.val);

}
main();
