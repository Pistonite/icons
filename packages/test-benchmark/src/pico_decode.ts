import { picoDecode } from "pistcon-core";
import { getDataset, loadBytes, runBenchmark } from "./common.ts";

const dataset = getDataset();
runBenchmark(loadBytes(dataset, "pico_encoded"), picoDecode);
