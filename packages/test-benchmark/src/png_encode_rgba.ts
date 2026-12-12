import { pngEncode } from "pistcon-core";
import { getDataset, loadRgba, runBenchmark } from "./common.ts";

const dataset = getDataset();
runBenchmark(loadRgba(dataset), (rgba) => pngEncode(rgba, false));
