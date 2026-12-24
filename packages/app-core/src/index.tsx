import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { initDark, ThemeProvider } from "@pistonite/celera";

import type { NativeHost } from "pistcon-core";

import { initI18n } from "#i18n";
import { initNativeHost } from "#store";

import { App } from "./app.tsx";
import { initLibraryStore } from "./store/library.ts";

export const appCoreMain = async (rootElement: HTMLDivElement, host: NativeHost) => {
    initDark({ persist: true });
    await initI18n();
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
