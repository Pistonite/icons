/**
 * Encode the PNGs in png/icons and png/modifiers (drawn with the "dev" palette)
 * to NIB, and write icons.json and modifiers.json.
 *
 * Tags already in the JSON files are kept. Entries without a PNG are removed.
 *
 * Usage (from packages/icon-assets): bun scripts/from_png.ts
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import CONFIG from "../config.json";
import {
    nibFromRgba,
    pngDecode,
    rgbaFromCss,
    type PistconColor,
    type PistconColorData,
    type PistconIconData,
    type PistconPalette,
    type RgbaArray,
} from "pistcon-core";

const mapColor = ({outline, fill}: PistconColorData): PistconColor => {
    return {
        outline: rgbaFromCss(outline),
        fill: rgbaFromCss(fill),
    };
}

const DEV_PALETTE_DATA = CONFIG.palettes.find((x)=>x.name === "dev");
if (!DEV_PALETTE_DATA) {
    throw new Error("Cannot find dev palette");
}

const DEV_PALETTE: PistconPalette = {
    data: DEV_PALETTE_DATA.colors.map((name) => {
        const color = CONFIG.colors.find((x) => x.name === name);
        if (!color) {
            throw new Error(`Cannot find color ${name} in dev palette`);
        }
        return mapColor(color);
    }),
};

const DEV_COLORS = DEV_PALETTE.data.flatMap((c) => (c ? [c.outline, c.fill] : []));

/** Max difference per channel for a pixel to be snapped to a palette color */
const SNAP_TOLERANCE = 2;

/** The icon name is the key in the JSON file */
type IconEntry = Omit<PistconIconData, "name">;

const ROOT = fileURLToPath(new URL("../", import.meta.url));

const isClose = (a: number, b: number): boolean =>
    [0, 8, 16, 24].every(
        (shift) => Math.abs(((a >>> shift) & 0xff) - ((b >>> shift) & 0xff)) <= SNAP_TOLERANCE,
    );

/**
 * Snap pixels that are slightly off to the palette color, in place.
 * Other unknown colors are encoded as transparent, so warn about them.
 */
const normalizeColors = (file: string, rgba: RgbaArray) => {
    const { data, width } = rgba;
    for (let i = 0; i < data.length; i++) {
        const px = data[i];
        if (px >>> 24 === 0 || DEV_COLORS.includes(px)) {
            continue;
        }
        const snapped = DEV_COLORS.find((color) => isClose(px, color));
        if (snapped !== undefined) {
            data[i] = snapped;
            continue;
        }
        const hex = [0, 8, 16, 24]
            .map((shift) => ((px >>> shift) & 0xff).toString(16).padStart(2, "0"))
            .join("");
        const x = i % width;
        const y = Math.floor(i / width);
        console.warn(`${file}: (${x}, ${y}) #${hex} is not in dev palette, made transparent`);
    }
};

const readEntries = (jsonPath: string): Record<string, IconEntry> => {
    const content = fs.existsSync(jsonPath) ? fs.readFileSync(jsonPath, "utf-8").trim() : "";
    return content ? JSON.parse(content) : {};
};

const encodeDir = (pngDir: string, jsonFile: string) => {
    const jsonPath = path.join(ROOT, jsonFile);
    const existing = readEntries(jsonPath);
    const entries: Record<string, IconEntry> = {};

    const files = fs
        .readdirSync(path.join(ROOT, pngDir))
        .filter((file) => file.endsWith(".png"))
        .sort();
    for (const file of files) {
        const label = `${pngDir}/${file}`;
        const rgba = pngDecode(fs.readFileSync(path.join(ROOT, pngDir, file)));
        if (rgba.err) {
            throw new Error(`${label}: ${rgba.err}`);
        }
        normalizeColors(label, rgba.val);
        const nib = nibFromRgba(rgba.val, DEV_PALETTE);
        if (nib.err) {
            throw new Error(`${label}: ${nib.err}`);
        }
        const name = path.basename(file, ".png");
        entries[name] = {
            tags: existing[name]?.tags ?? [],
            nibBase64String: Buffer.from(nib.val).toString("base64"),
        };
    }

    fs.writeFileSync(jsonPath, JSON.stringify(entries, null, 4) + "\n");
    console.log(`${jsonFile}: ${files.length} entries`);
};

encodeDir("png/icons", "icons.json");
encodeDir("png/modifiers", "modifiers.json");
