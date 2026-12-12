import { addLocaleSubscriber, initLocale, translate } from "@pistonite/celera";

const TITLE_CACHE_KEY = "Pistcon.Title";

export const initI18n = async () => {
    // load cached localized title
    try {
        const cachedTitle = localStorage.getItem(TITLE_CACHE_KEY);
        if (cachedTitle && cachedTitle.startsWith("Piston")) {
            document.title = cachedTitle;
        }
    } catch {
        // ignore
    }
    await initLocale({
        supported: ["en", "zh"],
        default: "en",
        persist: true,
        loader: async (language) => {
            const { default: strings } = await import(`./strings/${language}.yaml`);
            return strings as Record<string, string>;
        },
    });

    // change the title on language change
    addLocaleSubscriber(() => {
        const title = translate("title");
        if (title && title.startsWith("Piston")) {
            localStorage.setItem(TITLE_CACHE_KEY, title);
            document.title = title;
        }
    }, true);
};
