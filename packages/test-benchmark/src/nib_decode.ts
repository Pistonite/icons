import { nibToRgba } from "pistcon-core";
import { getDataset, loadBytes, loadPalette, runBenchmark } from "./common.ts";

const dataset = getDataset();
const palette = loadPalette(dataset);
runBenchmark(loadBytes(dataset, "nib_encoded"), (nib) => nibToRgba(nib, palette));
