import { pngDecode } from "pistcon-core";
import { getDataset, loadBytes, runBenchmark } from "./common.ts";

const dataset = getDataset();
runBenchmark(loadBytes(dataset, "png_rgba"), (png) => pngDecode(png));
