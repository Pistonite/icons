//
//  * Where the images in the benchmark come from. This is the only file that knows about icon-assets.
//  *
//  * TODO: once icon-assets only has pico-encoded JSONs, replace loadIcons to read from those,
//  * and remove the PNG handling
//  */
// import fs from "node:fs";
// import path from "node:path";
//
// import {
//     configConvertColor,
//     configConvertPalette,
//     ICON_SIZE,
//     picoEncode,
//     type PistconColorConfig,
//     type PistconPalette,
//     type PistconPaletteConfig,
//     pngDecode,
//     RgbaArray,
// } from "pistcon-core";
// import { type Dataset, unwrap } from "./common.ts";
//
// const ASSETS_DIR = path.join(import.meta.dirname, "../../icon-assets");
//
// /** Load all images of the dataset as pico bytes */
// export const loadPicos = (dataset: Dataset, palette: PistconPalette): Uint8Array[] =>
//     dataset === "icons" ?
//         loadIcons(palette) : createNoise(palette);
//
//
// /**
//  * Each pixel is transparent or a random color that pico supports. This is the worst case
//  * for all formats, since there are almost no patterns
//  */
// const createNoise = (palette: PistconPalette): Uint8Array[] => {
//     const colors = [0, 2, 3, 6].flatMap((i) => {
//         const color = palette.data[i];
//         return color ? [color.outline, color.fill] : [];
//     });
//     colors.push(0);
//     // fixed seed, so every run has the same images
//     let seed = 1;
//     const nextColor = () => {
//         seed = (Math.imul(seed, 1103515245) + 12345) >>> 0;
//         return colors[(seed >>> 16) % colors.length];
//     };
//     return Array.from({ length: NOISE_IMAGES }, () => {
//         const data = Uint32Array.from({ length: ICON_SIZE * ICON_SIZE }, nextColor);
//         return unwrap(picoEncode(new RgbaArray(ICON_SIZE, data), palette));
//     });
// };
//
//
// /** Max difference per channel for a pixel to be snapped to a palette color */
// const SNAP_TOLERANCE = 2;
//
// /** Some pixels in the PNGs are slightly off. Same as icon-assets/scripts/from_png.ts */
// const snapColors = ({ data }: RgbaArray, palette: PistconPalette) => {
//     const colors = palette.data.flatMap((color) => (color ? [color.outline, color.fill] : []));
//     const isClose = (a: number, b: number) =>
//         [0, 8, 16, 24].every(
//             (shift) => Math.abs(((a >>> shift) & 0xff) - ((b >>> shift) & 0xff)) <= SNAP_TOLERANCE,
//         );
//     for (let i = 0; i < data.length; i++) {
//         const px = data[i];
//         if (px >>> 24 !== 0) {
//             data[i] = colors.find((color) => isClose(px, color)) ?? px;
//         }
//     }
// };
