/** Shared by the driver (run.ts) and the benchmark processes */
import fs from "node:fs";
import path from "node:path";

import {
    base64Decode,
    base64Encode,
    DEV_PALETTE,
    ICON_SIZE,
    type PistconPalette,
    type PistconResult,
    RgbaArray,
} from "pistcon-core";

/** Each dataset is a directory in data, and they are benchmarked in this order */
export const DATASETS = ["icons", "noise"] as const;
export type Dataset = (typeof DATASETS)[number];

/** Name of a file in the directory of the dataset, without the extension */
export type DataName = "pico_encoded" | "raw_rgba" | "png_rgba" | "png_indexed";

/**
 * What a benchmark process prints to stdout as JSON. Times are microseconds per image,
 * and the percentiles are of the passes over all the images, not of individual images
 */
export interface BenchmarkResult {
    p50: number;
    p75: number;
    p95: number;
    /** Number of measured passes */
    passes: number;
}

/** Passes that run before measuring, to let the JIT finish */
const WARMUP_MS = 1000;
const MEASURE_MS = 2000;

const DATA_DIR = path.resolve(import.meta.dirname, "../data");
const dataPath = (dataset: Dataset, name: string) => path.join(DATA_DIR, dataset, `${name}.json`);

export const unwrap = <T>(result: PistconResult<T>): T => {
    if (result.err) {
        throw new Error(result.err);
    }
    return result.val as T;
};

// === data files

/** Save each data as a base64 string */
export const saveBytes = (dataset: Dataset, name: DataName, data: Uint8Array[]) => {
    const encoded: string[] = [];
    for (const d of data) {
        const e = base64Encode(d);
        if (e.err) {
            throw new Error("failed to encode dataset to base64: " + dataset + "/" + name);
        }
        encoded.push(e.val);
    }
    const file = dataPath(dataset, name);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify(encoded, null, 4));
};

export const loadBytes = (dataset: Dataset, name: DataName): Uint8Array[] => {
    const encoded: string[] = JSON.parse(fs.readFileSync(dataPath(dataset, name), "utf-8"));
    const bytes: Uint8Array[] = [];
    for (const e of encoded) {
        const d = base64Decode(e);
        if (d.err) {
            throw new Error("failed to decode dataset to base64: " + dataset + "/" + name);
        }
        bytes.push(d.val);
    }
    return bytes;
};

export const saveRgba = (dataset: Dataset, images: RgbaArray[]) => {
    saveBytes(
        dataset,
        "raw_rgba",
        images.map(({ data }) => new Uint8Array(data.buffer, data.byteOffset, data.byteLength)),
    );
};

export const loadRgba = (dataset: Dataset): RgbaArray[] =>
    // copy the bytes, since Uint32Array needs the buffer to be aligned
    loadBytes(dataset, "raw_rgba").map(
        (bytes) => new RgbaArray(ICON_SIZE, new Uint32Array(Uint8Array.from(bytes).buffer)),
    );

// === benchmark process

/** Get the dataset to run on, which is the first command line argument */
export const getDataset = (): Dataset => {
    const dataset = DATASETS.find((x) => x === process.argv[2]);
    if (!dataset) {
        throw new Error(`the first argument must be a dataset: ${DATASETS.join(", ")}`);
    }
    return dataset;
};

/** Measure running `execute` on all the images, and report the result to the driver */
export const runBenchmark = <T>(
    images: T[],
    execute: (image: T, palette: PistconPalette) => PistconResult<unknown>,
) => {
    // returns the time in ms
    const runPass = (): number => {
        const start = performance.now();
        for (const image of images) {
            const { err } = execute(image, DEV_PALETTE);
            if (err) {
                throw new Error(err);
            }
        }
        return performance.now() - start;
    };

    const warmupEnd = performance.now() + WARMUP_MS;
    while (performance.now() < warmupEnd) {
        runPass();
    }

    const passes: number[] = [];
    let total = 0;
    while (total < MEASURE_MS) {
        const elapsed = runPass();
        passes.push(elapsed);
        total += elapsed;
    }
    passes.sort((a, b) => a - b);

    // the time that p% of the passes are within
    const percentile = (p: number) => {
        const ms = passes[Math.ceil((passes.length * p) / 100) - 1];
        return (ms * 1000) / images.length;
    };
    const result: BenchmarkResult = {
        p50: percentile(50),
        p75: percentile(75),
        p95: percentile(95),
        passes: passes.length,
    };
    console.log(JSON.stringify(result));
};
