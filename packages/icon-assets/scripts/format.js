import {
    devFormatColorsYaml,
    devFormatIconsYaml,
    devFormatModifiersYaml,
} from "../src/dev_write.ts";

const check = !process.argv.slice(2).includes("--fix");

await devFormatColorsYaml(check);
await devFormatIconsYaml(check);
await devFormatModifiersYaml(check);
