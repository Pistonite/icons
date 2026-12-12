/**
 * Benchmark for encoding and decoding nib, pico and png.
 *
 * Run with `task bench`. pistcon-core is imported from its TypeScript source,
 * which node runs directly, so there is nothing to build.
 *
 * All benchmarks run on the icons first, then on random noise.
 * They run in serial, and each one has 3 parts:
 * - prepare: runs once per dataset in this process for all benchmarks, and saves the images
 *   as base64 to data/<dataset>/*.json. See source.ts for where the images come from
 * - runtime: runs in a new node process for each benchmark, but is not measured.
 *   Loads the images from the JSON to memory. The dataset is a command line argument
 * - execute: the measured part, in the same process as runtime.
 *   Goes over all images multiple times
 */
import { spawnSync } from "node:child_process";
import path from "node:path";

import {
    nibFromRgba,
    nibToRgba,
    picoDecode,
    pngDecode,
    pngEncode,
    type RgbaArray,
} from "pistcon-core";
import {
    type BenchmarkResult,
    type Dataset,
    DATASETS,
    saveBytes,
    savePalette,
    saveRgba,
    unwrap,
} from "./common.ts";
import { loadPicos, loadSourcePalette } from "./source.ts";

/** Each one is a file in this directory */
const BENCHMARKS = [
    "nib_decode",
    "nib_encode",
    "png_decode_rgba",
    "png_decode_indexed",
    "png_encode_rgba",
    "png_encode_indexed",
    "pico_decode",
    "pico_encode",
];

/** The first column is aligned to the left, and the rest to the right */
const formatRow = (row: string[], widths: number[]): string =>
    row.map((cell, i) => (i ? cell.padStart(widths[i]) : cell.padEnd(widths[i]))).join("  ");

const printTable = (table: string[][]) => {
    const widths = table[0].map((_, i) => Math.max(...table.map((row) => row[i].length)));
    for (const row of table) {
        console.log(formatRow(row, widths));
    }
    console.log();
};

const prepare = (dataset: Dataset) => {
    const palette = loadSourcePalette();
    const picos = loadPicos(dataset, palette);
    if (!picos.length) {
        throw new Error(`no images to benchmark in ${dataset}`);
    }

    // everything else is created from the decoded pico, so all formats have the same pixels
    const rgbas = picos.map((pico) => unwrap(picoDecode(pico, palette)));
    const pngRgbas = rgbas.map((rgba) => unwrap(pngEncode(rgba, false)));
    const pngIndexeds = rgbas.map((rgba) => unwrap(pngEncode(rgba, true)));
    const nibs = rgbas.map((rgba) => unwrap(nibFromRgba(rgba, palette)));

    // the times are meaningless if the formats don't decode to the same images
    const check = (name: string, decoded: RgbaArray[]) => {
        for (const [i, { data }] of decoded.entries()) {
            if (data.some((px, j) => px !== rgbas[i].data[j])) {
                throw new Error(`${name} image ${i} is different after decoding`);
            }
        }
    };
    check(
        "png_rgba",
        pngRgbas.map((png) => unwrap(pngDecode(png))),
    );
    check(
        "png_indexed",
        pngIndexeds.map((png) => unwrap(pngDecode(png))),
    );
    check(
        "nib",
        nibs.map((nib) => unwrap(nibToRgba(nib, palette))),
    );

    savePalette(dataset, palette);
    saveRgba(dataset, rgbas);
    saveBytes(dataset, "pico_encoded", picos);
    saveBytes(dataset, "png_rgba", pngRgbas);
    saveBytes(dataset, "png_indexed", pngIndexeds);
    saveBytes(dataset, "nib_encoded", nibs);

    const averageSize = (images: Uint8Array[]) =>
        (images.reduce((sum, { length }) => sum + length, 0) / images.length).toFixed(1);
    console.log(`=== ${dataset} (${picos.length} images)\n`);
    printTable([
        ["format", "average size (bytes)"],
        ["nib", averageSize(nibs)],
        ["png_rgba", averageSize(pngRgbas)],
        ["png_indexed", averageSize(pngIndexeds)],
        ["pico", averageSize(picos)],
    ]);
};

const runInNewProcess = (name: string, dataset: Dataset): BenchmarkResult => {
    const { status, stdout, error } = spawnSync(
        process.execPath,
        [path.join(import.meta.dirname, `${name}.ts`), dataset],
        { encoding: "utf-8", stdio: ["ignore", "pipe", "inherit"] },
    );
    if (error || status !== 0) {
        throw new Error(`benchmark ${name} on ${dataset} failed`, { cause: error });
    }
    const result: BenchmarkResult = JSON.parse(stdout);
    return result;
};

/** Run all benchmarks, and print each row of the table as soon as it's done */
const runBenchmarks = (dataset: Dataset) => {
    // the widths have to be known before the results are
    const widths = [Math.max(...BENCHMARKS.map(({ length }) => length)), 8, 8, 8, 6];
    console.log("time per image (us), from passes over all images\n");
    console.log(formatRow(["benchmark", "P50", "P75", "P95", "passes"], widths));
    for (const name of BENCHMARKS) {
        // the line can only be replaced in a terminal
        if (process.stdout.isTTY) {
            process.stdout.write(`${formatRow([name], widths)}  (running...)`);
        }
        const { p50, p75, p95, passes } = runInNewProcess(name, dataset);
        if (process.stdout.isTTY) {
            // go to the start of the line and clear it
            process.stdout.write("\r\x1b[2K");
        }
        const times = [p50, p75, p95].map((time) => time.toFixed(2));
        console.log(formatRow([name, ...times, `${passes}`], widths));
    }
    console.log();
};

for (const dataset of DATASETS) {
    prepare(dataset);
    runBenchmarks(dataset);
}
