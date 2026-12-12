import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { initDark, ThemeProvider } from "@pistonite/celera";

import { NativeHost } from "pistcon-core";

import { App } from "./app.tsx";


export const appCoreMain = async (
    rootElement: HTMLDivElement,
    appHost: NativeHost
) => {
    initDark({ persist: true });
    const root = createRoot(rootElement);
    root.render(<StrictMode><ThemeProvider><App/></ThemeProvider></StrictMode>);
}
