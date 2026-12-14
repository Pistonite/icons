import crypto from "node:crypto";
import fs from "node:fs/promises";

import { configure } from "mono-dev/app-build-config";
import type { Plugin, UserConfig } from "mono-dev/vite";


/** Serve the icon library from icon-assets at /api/library.json in the dev server */
const libraryDevApi = (): Plugin => ({
    name: "pistcon-library-dev-api",
    apply: "serve",
    configureServer(server) {
        const loadAssetJson = async (name: string) => {
            const url = new URL(`../icon-assets/${name}`, import.meta.url);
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
                configJson, iconsJson, modifiersJson };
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

// config options are referenced from pistonight/mono-dev options
// in package.json

// use configure just like defineConfig
export default <UserConfig>configure({
    plugins: [libraryDevApi()],
});
