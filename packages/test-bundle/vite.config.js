import { configure } from "mono-dev/lib-build-config";

export default configure({
    define: {
        "import.meta.env.ENABLE_BASE64_JS": true
    },
    build: {

        // rolldownOptions: {
        //     output: {
        //         minify: true
        //     }
        // }
    }
});
