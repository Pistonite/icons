import crypto from "node:crypto";
import fs from "node:fs/promises";
import type { IncomingMessage } from "node:http";

import type { Plugin } from "mono-dev/vite";

/** Resolve a file in the icon-assets package */
const assetUrl = (name: string) => new URL(`../${name}`, import.meta.url);

interface ColorConfig {
    name: string;
    outline: string;
    fill: string;
}
interface PaletteConfig {
    name: string;
    colors: string[];
}
interface ConfigJson {
    colors: ColorConfig[];
    palettes: PaletteConfig[];
}

/** Dev colors and palettes are separated from the rest by 2 empty lines */
const isDevEntry = (entry: { name: string }) =>
    entry.name === "dev" || entry.name.startsWith("dev_");

/** Join the normal and dev lines of a list, putting 2 empty lines between them */
const joinWithDevGroup = <T extends { name: string }>(
    entries: T[],
    format: (entry: T) => string,
): string => {
    const normal = entries.filter((x) => !isDevEntry(x)).map(format);
    const dev = entries.filter(isDevEntry).map(format);
    if (!normal.length || !dev.length) {
        return [...normal, ...dev].join(",\n");
    }
    return `${normal.join(",\n")},\n\n\n${dev.join(",\n")}`;
};

/**
 * Format config.json in the hand-written layout: each color on one line,
 * and palette colors on lines of 2/2/3
 */
const formatConfigJson = ({ colors, palettes }: ConfigJson): string => {
    const s = JSON.stringify;
    const formatColor = ({ name, outline, fill }: ColorConfig) =>
        `        { "name": ${s(name)}, "outline": ${s(outline)}, "fill": ${s(fill)} }`;
    const formatPalette = ({ name, colors }: PaletteConfig) => {
        const rows = [colors.slice(0, 2), colors.slice(2, 4), colors.slice(4)]
            .filter((row) => row.length)
            .map((row) => `                ${row.map((x) => s(x)).join(", ")}`);
        return [
            "        {",
            `            "name": ${s(name)},`,
            `            "colors": [`,
            rows.join(",\n"),
            "            ]",
            "        }",
        ].join("\n");
    };
    return [
        "{",
        `    "colors": [`,
        joinWithDevGroup(colors, formatColor),
        "    ],",
        `    "palettes": [`,
        joinWithDevGroup(palettes, formatPalette),
        "    ]",
        "}",
        "",
    ].join("\n");
};

const readBody = async (req: IncomingMessage): Promise<string> => {
    const chunks: Buffer[] = [];
    for await (const chunk of req) {
        chunks.push(chunk as Buffer);
    }
    return Buffer.concat(chunks).toString("utf-8");
};

/** Save the icon library back to icon-assets (only config.json for now) */
export const librarySaveDevApi = (): Plugin => ({
    name: "pistcon-library-save-dev-api",
    apply: "serve",
    configureServer(server) {
        server.middlewares.use("/api-dev/save-library", async (req, res, next) => {
            if (req.method !== "POST") {
                res.statusCode = 405;
                res.end();
                return;
            }
            try {
                const { configJson } = JSON.parse(await readBody(req)) as {
                    configJson?: ConfigJson;
                };
                if (!Array.isArray(configJson?.colors) || !Array.isArray(configJson?.palettes)) {
                    res.statusCode = 400;
                    res.end("missing configJson.colors or configJson.palettes");
                    return;
                }
                const url = assetUrl("config.json");
                await fs.writeFile(url, formatConfigJson(configJson), "utf-8");
                res.statusCode = 204;
                res.end();
            } catch (e) {
                next(e);
            }
        });
    },
});

/** Serve the icon library from icon-assets at /api/library.json in the dev server */
export const libraryDevApi = (): Plugin => ({
    name: "pistcon-library-dev-api",
    apply: "serve",
    configureServer(server) {
        const loadAssetJson = async (name: string) => {
            const url = assetUrl(name);
            // oxlint-disable-next-line typescript/no-unsafe-return
            return JSON.parse(await fs.readFile(url, "utf-8"));
        };
        // read on every request, so regenerated assets are picked up on refresh
        const loadLibrary = async () => {
            const [configJson, iconsJson, modifiersJson] = await Promise.all([
                loadAssetJson("config.json"),
                loadAssetJson("icons.json"),
                loadAssetJson("modifiers.json"),
            ]);
            // the hash can't cover itself, so it is computed without the sha256 field
            const content = {
                // keep version in sync with CONFIG_VERSION in icon-core
                version: 1,
                configJson,
                iconsJson,
                modifiersJson,
            };
            const sha256 = crypto
                .createHash("sha256")
                .update(JSON.stringify(content))
                .digest("hex");
            return { sha256, ...content };
        };
        // must be registered before library.json, since that route
        // also matches /api/library.json.* as a prefix
        server.middlewares.use("/api/library.json.sha256", async (_req, res, next) => {
            try {
                const { sha256 } = await loadLibrary();
                res.setHeader("Content-Type", "text/plain");
                res.setHeader("Cache-Control", "no-store");
                res.end(sha256);
            } catch (e) {
                next(e);
            }
        });
        server.middlewares.use("/api/library.json", async (_req, res, next) => {
            try {
                const library = await loadLibrary();
                res.setHeader("Content-Type", "application/json");
                res.setHeader("Cache-Control", "no-store");
                res.end(JSON.stringify(library));
            } catch (e) {
                next(e);
            }
        });
    },
});
