/**
 * Custom image codec
 *
 * @module
 */

import { Result } from "@pistonite/pure/result";
import { decode as pngDecode, type DecodedPng } from "fast-png";


import { PistconErr } from "../error";

/** Number of pixels of the image (64x64) */
const SIZE = 64;

const Nibs = {
    Transparent: 0b0000,
    Escape: 0b0001,
    Palette1_0: 0b0010,
    Palette1_1: 0b0011,
    Palette2_0: 0b0100,
    Palette2_1: 0b0101,
    Palette3_0: 0b0110,
    Palette3_1: 0b0111,
    Palette4_0: 0b1000,
    Palette4_1: 0b1001,
    Palette5_0: 0b1010,
    Palette5_1: 0b1011,
    Palette6_0: 0b1100,
    Palette6_1: 0b1101,
    Palette7_0: 0b1110,
    Palette7_1: 0b1111,
} as const;
type NibType = keyof typeof Nibs;
type Nib = typeof Nibs[NibType];


