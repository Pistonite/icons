import { configure } from "mono-dev/app-build-config";
import type { UserConfig } from "mono-dev/vite";
import { libraryDevApi } from "pistcon-assets";

// config options are referenced from pistonight/mono-dev options
// in package.json

// use configure just like defineConfig
export default <UserConfig>configure({
    plugins: [libraryDevApi()],
    define: {
        // for older browsers that do not support Uint8Array base64 API
        "import.meta.env.ENABLE_BASE64_JS": true
    }
});
