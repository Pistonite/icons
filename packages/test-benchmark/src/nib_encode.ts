import { nibFromRgba } from "pistcon-core";
import { getDataset, loadPalette, loadRgba, runBenchmark } from "./common.ts";

const dataset = getDataset();
const palette = loadPalette(dataset);
runBenchmark(loadRgba(dataset), (rgba) => nibFromRgba(rgba, palette));
