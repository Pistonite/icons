import { isMobile } from "@pistonite/celera";
import { create } from "zustand";

import type { NativeHost } from "pistcon-core";

if (import.meta.env.DEV) {
    // oxlint-disable-next-line typescript/no-explicit-any
    if ((window as any).__store__) {
        // clear local states
        location.reload();
    }
    // oxlint-disable-next-line typescript/no-explicit-any
    (window as any).__store__ = true;
}

const PAGES = ["browse", "maker", "customize", "library"] as const;
export type PageType = (typeof PAGES)[number];
export interface GlobalStore {
    page: PageType;
    setPage: (page: unknown) => void;
}
const validatePage = (page: unknown): PageType => {
    if (isMobile() || !PAGES.includes(page as PageType)) {
        page = "browse";
    }
    return page as PageType;
};

export const useGlobalStore = create<GlobalStore>()((set) => {
    const page = validatePage(
        location.hash.startsWith("#") ? location.hash.substring(1) : location.hash,
    );
    if (location.hash !== "#" + page) {
        location.hash = "#" + page;
    }
    return {
        page: page as PageType,
        setPage: (page) => {
            const validatedPage = validatePage(page);
            location.hash = "#" + validatedPage;
            set({ page: validatedPage });
        },
    };
});

let NATIVE_HOST: NativeHost;
export const initNativeHost = (host: NativeHost) => {
    NATIVE_HOST = host;
};
export const getNativeHost = (): NativeHost => {
    return NATIVE_HOST;
};

export const usePageType = (): PageType => {
    const storePage = useGlobalStore((x) => x.page);
    const host = getNativeHost();
    return storePage === "library" && !host.isLocalDev() ? "browse" : storePage;
};
