import { configure } from "mono-dev/app-build-config";
import type { UserConfig } from "mono-dev/vite";
import { libraryDevApi, librarySaveDevApi } from "pistcon-assets";

// config options are referenced from pistonight/mono-dev options
// in package.json

// use configure just like defineConfig
export default <UserConfig>configure({
    plugins: [libraryDevApi(), librarySaveDevApi()],
});
