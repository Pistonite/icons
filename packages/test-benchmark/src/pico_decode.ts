import { picoDecode } from "pistcon-core";
import { getDataset, loadBytes, loadPalette, runBenchmark } from "./common.ts";

const dataset = getDataset();
const palette = loadPalette(dataset);
runBenchmark(loadBytes(dataset, "pico_encoded"), (pico) => picoDecode(pico, palette));
