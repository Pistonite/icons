/**
 * Match the old icons (img/icons) to the new icons (png/icons) by the SHA-256 of the PNG files.
 *
 * Prints `old name: new name` as YAML to stdout. Old icons that are not in the new location
 * are printed to stderr at the end, and the script exits with 1.
 *
 * Usage (from packages/icon-assets): bun scripts/probe_old_names.ts
 */
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const OLD_DIR = fileURLToPath(new URL("../../../img/icons", import.meta.url));
const NEW_DIR = fileURLToPath(new URL("../png/icons", import.meta.url));

/** Find all PNGs in the directory. The name is the relative path without extension */
const readIcons = (dir: string): { name: string; hash: string }[] =>
    fs
        .readdirSync(dir, { recursive: true, encoding: "utf-8" })
        .filter((file) => file.endsWith(".png"))
        .sort()
        .map((file) => ({
            name: file.slice(0, -".png".length),
            hash: crypto
                .createHash("sha256")
                .update(fs.readFileSync(path.join(dir, file)))
                .digest("hex"),
        }));

const newNames = new Map<string, string>();
for (const { name, hash } of readIcons(NEW_DIR)) {
    const existing = newNames.get(hash);
    if (existing !== undefined) {
        throw new Error(`${existing} and ${name} are the same image, cannot tell which to use`);
    }
    newNames.set(hash, name);
}

const map: Record<string, string> = {};
const oldIcons = readIcons(OLD_DIR);
const missing: string[] = [];
for (const { name, hash } of oldIcons) {
    const newName = newNames.get(hash);
    if (newName === undefined) {
        missing.push(name);
    } else {
        map[name] = newName;
    }
}

const entries = Object.entries(map);
entries.sort(([k1], [k2]) => k1.localeCompare(k2));
console.log("{");
if (entries.length) {
    let i = 0;
    for (; i < entries.length - 1; i++) {
        console.log(`    ${JSON.stringify(entries[i][0])}: ${JSON.stringify(entries[i][1])},`);
    }
    console.log(`    ${JSON.stringify(entries[i][0])}: ${JSON.stringify(entries[i][1])}`);
}
console.log("}");

if (missing.length > 0) {
    console.error(`\n${missing.length} of ${oldIcons.length} old icons are missing in png/icons:`);
    for (const name of missing) {
        console.error(`  ${name}`);
    }
    process.exitCode = 1;
}
