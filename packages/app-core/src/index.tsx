import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { initDark, initDisplayMode, ThemeProvider } from "@pistonite/celera";

import type { NativeHost } from "pistcon-core";

import { initI18n } from "#i18n";
import { initNativeHost } from "#store";
// import type { DisplayMode } from "#ui";

import { App } from "./app.tsx";
import { initLibraryStore } from "./store/library.ts";

export const appCoreMain = async (rootElement: HTMLDivElement, host: NativeHost) => {
    initDark({ persist: true });
    await initI18n();
    // initDisplayMode<DisplayMode>({
    //     detect: (width, height, isMobile) => {
    //         if (isMobile) {
    //             return "mobile";
    //         }
    //         return width < height * 0.95 ? "narrow" : "normal";
    //     },
    // });

    initNativeHost(host);

    const libraryPromise = initLibraryStore(host);

    const root = createRoot(rootElement);
    root.render(
        <StrictMode>
            <ThemeProvider catppuccin>
                <App />
            </ThemeProvider>
        </StrictMode>,
    );

    const libraryResult = await libraryPromise;
    console.log(libraryResult);
};
