import { configure } from "mono-dev/lib-build-config";

export default configure({
    build: {
        rolldownOptions: {
            output: {
                // minify the output for benchmarking
                minify: true,
            },
        },
    },
});
