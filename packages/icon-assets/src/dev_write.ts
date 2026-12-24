import * as YAML from "js-yaml";
import fs from "node:fs/promises";
import {
    base64Decode,
    DEV_PALETTE,
    NUM_PALETTE_COLORS,
    picoDecode,
    type PistconIconConfig,
    type PistconLibraryConfigColors,
    rgbaFromCssStrict,
    rgbaToHex,
} from "pistcon-core";

export const devFormatColorsYaml = async (check: boolean) => {
    await devSaveColorsYamlImpl(
        (await devLoadYaml("./colors.yaml")) as PistconLibraryConfigColors,
        check,
    );
};

export const devSaveColorsYaml = async (colorsJson: PistconLibraryConfigColors) => {
    await devSaveColorsYamlImpl(colorsJson, false);
};

export const devFormatIconsYaml = async (check: boolean) => {
    await devSaveIconsYamlImpl(
        "./icons.yaml",
        (await devLoadYaml("./icons.yaml")) as Record<string, PistconIconConfig>,
        check,
    );
};

export const devSaveIconsYaml = async (icons: Record<string, PistconIconConfig>) => {
    await devSaveIconsYamlImpl("./icons.yaml", icons, false);
};

export const devFormatModifiersYaml = async (check: boolean) => {
    await devSaveIconsYamlImpl(
        "./modifiers.yaml",
        (await devLoadYaml("./modifiers.yaml")) as Record<string, PistconIconConfig>,
        check,
    );
};

export const devSaveModifiersYaml = async (modifiers: Record<string, PistconIconConfig>) => {
    await devSaveIconsYamlImpl("./modifiers.yaml", modifiers, false);
};

const devSaveColorsYamlImpl = async (colorsJson: PistconLibraryConfigColors, check: boolean) => {
    const { colors, palettes } = colorsJson;
    const validColorNames = new Set<string>();
    let colorNameWidth = 0;
    for (const { name } of colors) {
        colorNameWidth = Math.max(colorNameWidth, name.length);
        if (!name) {
            throw new Error("empty color name in config");
        }
        if (validColorNames.has(name)) {
            throw new Error("duplicated color names in config: " + name);
        }
        validColorNames.add(name);
    }
    let paletteNameWidth = 0;
    const validPaletteNames = new Set<string>();
    for (const { name } of palettes) {
        paletteNameWidth = Math.max(paletteNameWidth, name.length);
        if (!name) {
            throw new Error("empty palette name in config");
        }
        if (validPaletteNames.has(name)) {
            throw new Error("duplicated palette names in config: " + name);
        }
        validPaletteNames.add(name);
    }
    if (!colorNameWidth || !paletteNameWidth) {
        throw new Error("no color or no palette");
    }
    const lines: string[] = ["colors:"];

    for (const { name, outline, fill } of colors) {
        const rgba1 = rgbaFromCssStrict(outline);
        if (rgba1.err) {
            throw new Error("invalid outline color: " + outline);
        }
        if (rgba1.val >>> 24 !== 0xff) {
            throw new Error("color in config must not have transparency: " + outline);
        }
        const outlineChecked = rgba1.val;
        const rgba2 = rgbaFromCssStrict(fill);
        if (rgba2.err) {
            throw new Error("invalid fill color: " + fill);
        }
        if (rgba2.val >>> 24 !== 0xff) {
            throw new Error("color in config must not have transparency: " + fill);
        }
        const fillChecked = rgba2.val;

        const nameField = (name + ",").padEnd(colorNameWidth + 1, " ");
        lines.push(
            `  - { name: ${nameField} outline: '#${rgbaToHex(outlineChecked)}', fill: '#${rgbaToHex(fillChecked)}' }`,
        );
    }

    lines.push("", "palettes:");
    for (const { name, colors } of palettes) {
        if (colors.length !== NUM_PALETTE_COLORS) {
            throw new Error(
                `invalid palette ${name}: expected ${NUM_PALETTE_COLORS} colors, got ${colors.length}`,
            );
        }
        for (const colorName of colors) {
            if (!validColorNames.has(colorName)) {
                throw new Error(`invalid color name ${colorName} in palette ${name}`);
            }
        }
        const nameField = (name + ",").padEnd(paletteNameWidth + 1, " ");
        const colorField1 = (colors[0] + ",").padEnd(colorNameWidth + 1, " ");
        const colorField2 = (colors[1] + ",").padEnd(colorNameWidth + 1, " ");
        const colorField3 = (colors[2] + ",").padEnd(colorNameWidth + 1, " ");
        const colorField4 = colors[3].padEnd(colorNameWidth, " ");

        lines.push(
            `  - { name: ${nameField} colors: [ ${colorField1} ${colorField2} ${colorField3} ${colorField4} ] }`,
        );
    }

    const output = lines.join("\n") + "\n";
    await devWriteOrCheck("./colors.yaml", output, check);
};

const devSaveIconsYamlImpl = async (
    relative: "./icons.yaml" | "./modifiers.yaml",
    json: Record<string, PistconIconConfig>,
    check: boolean,
) => {
    const lines: string[] = [];
    const keys = Object.keys(json);
    keys.sort((a, b) => a.localeCompare(b));
    for (const name of keys) {
        if (!name || !name.match(/^[a-z0-9_]+$/)) {
            throw new Error("not a valid icon name: " + name);
        }
        const { tags, data } = json[name];
        if (!data || !tags || !Array.isArray(tags) || typeof data !== "string") {
            throw new Error(`invalid icon config: ${name}: data or tags are missing`);
        }
        for (const tag of tags) {
            if (typeof tag !== "string") {
                throw new Error(`invalid icon config: ${name}: tags are invalid`);
            }
            if (!tag || !tag.match(/^[a-z0-9_]+$/)) {
                throw new Error("not a valid tag: " + tag);
            }
        }
        const decoded = base64Decode(data);
        if (decoded.err) {
            throw new Error(`invalid icon config: ${name}: data is not valid base64`);
        }
        const picoDecoded = picoDecode(decoded.val, DEV_PALETTE);
        if (picoDecoded.err) {
            throw new Error(`invalid icon config: ${name}: data is not valid pico`);
        }
        const sortedTags = tags.toSorted((a, b) => a.localeCompare(b));
        lines.push(
            name + ":",
            sortedTags.length ? `  tags: [ ${sortedTags.join(", ")} ]` : "  tags: []",
            `  data: '${data}'`,
        );
    }
    const output = lines.join("\n") + "\n";
    await devWriteOrCheck(relative, output, check);
};

const devLoadYaml = async (relative: string): Promise<unknown> => {
    const url = new URL(relative, import.meta.url);
    const current = await fs.readFile(url, "utf-8");
    return YAML.load(current);
};

const devWriteOrCheck = async (relative: string, content: string, check: boolean) => {
    const url = new URL(relative, import.meta.url);
    const current = await fs.readFile(url, "utf-8");
    const currentNormalized = current.replaceAll(/\r\n|\n|\r/gm, "\n");

    if (currentNormalized === content) {
        return;
    }
    if (check) {
        throw new Error(relative + " is not up-to-date");
    }
    await fs.writeFile(url, content);
};
