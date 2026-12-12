/**
 * Quick test: for every png in <root>/img, encode as nib, then re-encode as png,
 * and print the size of each.
 *
 * Usage (from packages/icon-core): node src/quick_test.ts
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { nibFromRgba, Nibs, nibToRgba, type NonEscNib } from "./codec/nib.ts";
import { pngDecode, pngEncode } from "./codec/png.ts";

const PALETTE_NIBS: NonEscNib[] = [
    Nibs.Palette1_0,
    Nibs.Palette1_1,
    Nibs.Palette2_0,
    Nibs.Palette2_1,
    Nibs.Palette3_0,
    Nibs.Palette3_1,
    Nibs.Palette4_0,
    Nibs.Palette4_1,
    Nibs.Palette5_0,
    Nibs.Palette5_1,
    Nibs.Palette6_0,
    Nibs.Palette6_1,
    Nibs.Palette7_0,
    Nibs.Palette7_1,
];

const findPngs = (dir: string): string[] =>
    fs
        .readdirSync(dir, { withFileTypes: true })
        .flatMap((entry) => {
            const full = path.join(dir, entry.name);
            if (entry.isDirectory()) {
                return findPngs(full);
            }
            return entry.name.toLowerCase().endsWith(".png") ? [full] : [];
        })
        .sort();

const main = () => {
    const root = fileURLToPath(new URL("../../../", import.meta.url));
    const imgDir = path.join(root, "img");
    const files = findPngs(imgDir);

    const rows: string[][] = [["file", "original", "nib", "reencoded", "lossless", "note"]];
    let totalOriginal = 0;
    let totalNib = 0;
    let totalReencoded = 0;

    for (const file of files) {
        const name = path.relative(imgDir, file);
        const original = fs.readFileSync(file);
        const skip = (note: string) =>
            rows.push([name, String(original.length), "-", "-", "-", note]);

        const rgba = pngDecode(original);
        if (rgba.err) {
            skip(rgba.err);
            continue;
        }

        // build the palette from the distinct opaque colors
        const colorToNib: Record<number, NonEscNib> = {};
        const nibToColor: Partial<Record<NonEscNib, number>> = {};
        let colors = 0;
        for (const px of rgba.val.data) {
            if (px >>> 24 === 0 || px in colorToNib) {
                continue;
            }
            if (colors < PALETTE_NIBS.length) {
                const nib = PALETTE_NIBS[colors];
                colorToNib[px] = nib;
                nibToColor[nib] = px;
            }
            colors++;
        }
        if (colors > PALETTE_NIBS.length) {
            skip(`${colors} colors, max ${PALETTE_NIBS.length}`);
            continue;
        }

        const nib = nibFromRgba(rgba.val, colorToNib);
        if (nib.err) {
            skip(nib.err);
            continue;
        }
        const rgba2 = nibToRgba(nib.val, nibToColor);
        if (rgba2.err) {
            skip(rgba2.err);
            continue;
        }
        const png2 = pngEncode(rgba2.val);
        if (png2.err) {
            skip(png2.err);
            continue;
        }

        // transparent pixels are all 0 after the round trip
        const lossless = rgba.val.data.every(
            (px, i) => (px >>> 24 === 0 ? 0 : px) === rgba2.val.data[i],
        );

        totalOriginal += original.length;
        totalNib += nib.val.length;
        totalReencoded += png2.val.length;
        rows.push([
            name,
            String(original.length),
            String(nib.val.length),
            String(png2.val.length),
            lossless ? "yes" : "NO",
            `${colors} colors`,
        ]);
    }

    rows.push([
        "total (encoded only)",
        String(totalOriginal),
        String(totalNib),
        String(totalReencoded),
        "",
        "",
    ]);

    const widths = rows[0].map((_, col) => Math.max(...rows.map((row) => row[col].length)));
    for (const row of rows) {
        console.log(
            row
                .map((cell, col) =>
                    col === 0 || col >= 4 ? cell.padEnd(widths[col]) : cell.padStart(widths[col]),
                )
                .join("  "),
        );
    }
};

main();
