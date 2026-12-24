import { describe, expect, test } from "mono-dev/vitest";

import { CONFIG_VERSION, configLoad, type PistconLibraryConfigData } from "pistcon-core";

import colorsJson from "./colors.yaml";
import iconsJson from "./icons.yaml";
import modifiersJson from "./modifiers.yaml";

describe("config format", () => {
    test("configs can be loaded", () => {
        const result = configLoad(CONFIG_VERSION, {
            colorsJson,
            iconsJson,
            modifiersJson,
        } as PistconLibraryConfigData);
        expect(result.err).toBeUndefined();
    });
});
