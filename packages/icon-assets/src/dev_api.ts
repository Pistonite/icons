import crypto from "node:crypto";
import fs from "node:fs/promises";
import type { IncomingMessage } from "node:http";

import type { Plugin } from "mono-dev/vite";
import * as YAML from "js-yaml";

import { CONFIG_VERSION, type PistconLibraryConfigData } from "pistcon-core";

import { devSaveColorsYaml, devSaveIconsYaml, devSaveModifiersYaml } from "./dev_write.ts";

/** Serve the icon library from icon-assets at /api/library.json in the dev server */
export const libraryDevApi = (): Plugin => ({
    name: "pistcon-library-dev-api",
    apply: "serve",
    configureServer(server) {
        // must be registered before library.json, since that route
        // also matches /api/library.json.* as a prefix
        server.middlewares.use("/api/library.json.sha256", async (_req, res, next) => {
            try {
                // read on every request, so regenerated assets are picked up on refresh
                const { sha256 } = await loadConfig();
                res.setHeader("Content-Type", "text/plain");
                res.setHeader("Cache-Control", "no-store");
                res.end(sha256);
            } catch (e) {
                next(e);
            }
        });
        server.middlewares.use("/api/library.json", async (_req, res, next) => {
            try {
                // read on every request, so regenerated assets are picked up on refresh
                const library = await loadConfig();
                res.setHeader("Content-Type", "application/json");
                res.setHeader("Cache-Control", "no-store");
                res.end(JSON.stringify(library));
            } catch (e) {
                next(e);
            }
        });
        server.middlewares.use("/api-dev/save-library", async (req, res, next) => {
            if (req.method !== "POST") {
                res.statusCode = 405;
                res.end();
                return;
            }
            try {
                const { colorsJson, iconsJson, modifiersJson } = JSON.parse(
                    await readBody(req),
                ) as PistconLibraryConfigData;
                try {
                    await devSaveColorsYaml(colorsJson);
                    await devSaveIconsYaml(iconsJson);
                    await devSaveModifiersYaml(modifiersJson);
                } catch (e) {
                    console.error(e);
                    res.statusCode = 400;
                    res.end("failed to save library");
                    return;
                }
                res.statusCode = 204;
                res.end();
            } catch (e) {
                next(e);
            }
        });
    },
});

const loadConfig = async () => {
    const [colorsYaml, iconsYaml, modifiersYaml] = await Promise.all([
        fs.readFile(new URL("./colors.yaml", import.meta.url), "utf-8"),
        fs.readFile(new URL("./icons.yaml", import.meta.url), "utf-8"),
        fs.readFile(new URL("./modifiers.yaml", import.meta.url), "utf-8"),
    ]);
    const data = {
        colorsJson: YAML.load(colorsYaml),
        iconsJson: YAML.load(iconsYaml),
        modifiersJson: YAML.load(modifiersYaml),
    } as PistconLibraryConfigData;
    const sha256 = crypto.createHash("sha256").update(JSON.stringify(data)).digest("hex");
    return { version: CONFIG_VERSION, sha256, data };
};

const readBody = async (req: IncomingMessage): Promise<string> => {
    const chunks: Buffer[] = [];
    for await (const chunk of req) {
        chunks.push(chunk as Buffer);
    }
    return Buffer.concat(chunks).toString("utf-8");
};
