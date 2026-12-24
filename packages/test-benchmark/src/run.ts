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
import fs from "node:fs";
import url from "node:url";
import path from "node:path";

import * as YAML from "js-yaml";

import {
    base64Decode,
    DEV_PALETTE,
    ICON_SIZE,
    picoDecode,
    picoEncode,
    pngEncode,
    RgbaArray,
} from "pistcon-core";
import { type BenchmarkResult, type Dataset, saveBytes, saveRgba } from "./common.ts";

const NOISE_IMAGES = 64;

/** Each one is a file in this directory */
const BENCHMARKS = [
    "png_decode_rgba",
    "png_decode_indexed",
    "png_encode_rgba",
    "png_encode_indexed",
    "pico_decode",
    "pico_encode",
];

const main = () => {
    const iconsDataset: Uint8Array[] = [];
    for (const configFile of ["pistcon-assets/icons.yaml", "pistcon-assets/modifiers.yaml"]) {
        const configData = fs.readFileSync(
            url.fileURLToPath(import.meta.resolve(configFile)),
            "utf-8",
        );
        const data = YAML.load(configData) as Record<string, { data: string }>;
        for (const name in data) {
            const encodedPico = base64Decode(data[name].data);
            if (encodedPico.err) {
                throw new Error(
                    `failed to base64-decode "${name}" from config file "${configFile}"`,
                );
            }
            iconsDataset.push(encodedPico.val);
        }
    }
    prepareDataset("icons", iconsDataset);
    runBenchmarks("icons");
    prepareDataset("noise", createNoise());
    runBenchmarks("noise");
};

const createNoise = (): Uint8Array[] => {
    // prettier-ignore
    const colorChoices = [
        DEV_PALETTE[0].outline, DEV_PALETTE[0].fill,
        DEV_PALETTE[1].outline, DEV_PALETTE[1].fill,
        DEV_PALETTE[2].outline, DEV_PALETTE[2].fill,
        DEV_PALETTE[3].outline, DEV_PALETTE[3].fill,
        0,
    ];
    // fixed seed, so every run has the same images
    let seed = 1;
    const nextColor = () => {
        seed = (Math.imul(seed, 1103515245) + 12345) >>> 0;
        return colorChoices[(seed >>> 16) % colorChoices.length];
    };
    const out: Uint8Array[] = [];
    for (let i = 0; i < NOISE_IMAGES; i++) {
        const data = Uint32Array.from({ length: ICON_SIZE * ICON_SIZE }, nextColor);
        const encoded = picoEncode(new RgbaArray(ICON_SIZE, data), DEV_PALETTE);
        if (encoded.err) {
            throw new Error("failed to encode noise image: " + encoded.err);
        }
        out.push(encoded.val);
    }
    return out;
};

const prepareDataset = (dataset: Dataset, encodedImagePicos: Uint8Array[]) => {
    if (!encodedImagePicos.length) {
        throw new Error(`no image in dataset "${dataset}"`);
    }

    const rgbaBytes: RgbaArray[] = [];
    const pngRgbas: Uint8Array[] = [];
    const pngIndexeds: Uint8Array[] = [];
    for (const encodedPico of encodedImagePicos) {
        const rgba = picoDecode(encodedPico, DEV_PALETTE);
        if (rgba.err) {
            throw new Error("error decoding pico to rgba: " + rgba.err);
        }
        rgbaBytes.push(rgba.val);
        const pngRgba = pngEncode(rgba.val, false);
        if (pngRgba.err) {
            throw new Error("error encoding rgba to png (rgba): " + pngRgba.err);
        }
        const pngIndexed = pngEncode(rgba.val, true);
        if (pngIndexed.err) {
            throw new Error("error encoding rgba to png (indexed): " + pngIndexed.err);
        }
        pngRgbas.push(pngRgba.val);
        pngIndexeds.push(pngIndexed.val);
    }

    saveRgba(dataset, rgbaBytes);
    saveBytes(dataset, "pico_encoded", encodedImagePicos);
    saveBytes(dataset, "png_rgba", pngRgbas);
    saveBytes(dataset, "png_indexed", pngIndexeds);

    const averageSize = (images: Uint8Array[]) =>
        (images.reduce((sum, { length }) => sum + length, 0) / images.length).toFixed(1);
    console.log(`=== ${dataset} (${encodedImagePicos.length} images)`);
    printTable([
        ["FORMAT", "AVG SIZE"],
        ["png_rgba", averageSize(pngRgbas) + " bytes"],
        ["png_indexed", averageSize(pngIndexeds) + " bytes"],
        ["pico", averageSize(encodedImagePicos) + " bytes"],
    ]);
};

/** Run all benchmarks, and print each row of the table as soon as it's done */
const runBenchmarks = (dataset: Dataset) => {
    // the widths have to be known before the results are
    const widths = [Math.max(...BENCHMARKS.map(({ length }) => length)), 8, 8, 8, 6];
    console.log(formatRow(["", "P50", "P75", "P95", "passes"], widths));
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
        const times = [p50, p75, p95].map((time) => time.toFixed(2) + "us");
        console.log(formatRow([name, ...times, `${passes}`], widths));
    }
    console.log();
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

const formatRow = (row: string[], widths: number[]): string => {
    // The first column is aligned to the left, and the rest to the right
    return row.map((cell, i) => (i ? cell.padStart(widths[i]) : cell.padEnd(widths[i]))).join("  ");
};

const printTable = (table: string[][]) => {
    const widths = table[0].map((_, i) => Math.max(...table.map((row) => row[i].length)));
    for (const row of table) {
        console.log(formatRow(row, widths));
    }
    console.log();
};

main();
