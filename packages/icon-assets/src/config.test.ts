import { describe, expect, test } from "mono-dev/vitest";

import { configLoad, type PistconLibraryConfigData } from "pistcon-core";

import colorsJson from "./colors.yaml";
import iconsJson from "./icons.yaml";
import modifiersJson from "./modifiers.yaml";


describe("config format", () => {
    test("configs can be loaded", () => {
        const result = configLoad(2, {
            colorsJson, iconsJson, modifiersJson
        } as PistconLibraryConfigData);
        expect(result.err).toBeUndefined();
    })
});
