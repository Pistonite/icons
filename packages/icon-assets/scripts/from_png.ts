/**
 * Encode the PNGs in png/icons and png/modifiers (drawn with the "dev" palette)
 * to PICO, and write src/icons.yaml and src/modifiers.yaml.
 *
 * Tags already in the YAML files are kept. Comments are not. Entries without a PNG are removed.
 *
 * Usage (from packages/icon-assets): bun scripts/from_png.ts
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { base64Encode, DEV_PALETTE, picoEncode, pngDecode, type RgbaArray } from "pistcon-core";

import ICONS from "../src/icons.yaml";
import MODIFIERS from "../src/modifiers.yaml";

const DEV_COLORS: number[] = DEV_PALETTE.flatMap((c) => [c.outline, c.fill]);

/** Max difference per channel for a pixel to be snapped to a palette color */
const SNAP_TOLERANCE = 2;

/** Content of the YAML file. The icon name is the key. Hand-written entries can be incomplete */
type Entries = Record<string, { tags?: string[] | null } | null>;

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

const yamlString = (s: string): string => `'${s.replaceAll("'", "''")}'`;

const encodeDir = (pngDir: string, yamlFile: string, existing: Entries | null | undefined) => {
    let yaml = "";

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
        const pico = picoEncode(rgba.val, DEV_PALETTE);
        if (pico.err) {
            throw new Error(`${label}: ${pico.err}`);
        }
        const data = base64Encode(pico.val);
        if (data.err) {
            throw new Error(`${label}: ${data.err}`);
        }
        const name = path.basename(file, ".png");
        const tags = existing?.[name]?.tags ?? [];
        yaml += `${name}:\n`;
        yaml += `  tags: [${tags.map(yamlString).join(", ")}]\n`;
        yaml += `  data: ${yamlString(data.val)}\n`;
    }

    fs.writeFileSync(path.join(ROOT, yamlFile), yaml);
    console.log(`${yamlFile}: ${files.length} entries`);
};

encodeDir("png/icons", "src/icons.yaml", ICONS as Entries | null);
encodeDir("png/modifiers", "src/modifiers.yaml", MODIFIERS as Entries | null);
