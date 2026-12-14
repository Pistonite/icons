import { Header } from "#surface/header";
import { LibraryPage } from "#surface/library_page";
import { usePageType } from "#store";
import { useStyleEngine } from "#ui";
import { tokens } from "@fluentui/react-components";

export const App: React.FC = () => {
    const m = useStyleEngine();
    const page = usePageType();

    return (
        <div className={m("wh-100v flex-col")} style={{
            scrollbarColor: `${tokens.colorNeutralForeground4} ${tokens.colorNeutralBackground4}`
        }}>
            <Header />
            {page === "browse" && <BrowsePage />}
            {page === "maker" && <MakerPage />}
            {page === "customize" && <CustomizePage />}
            {page === "library" && <LibraryPage />}
        </div>
    );
};

const BrowsePage: React.FC = () => {
    return "browse page";
};

const MakerPage: React.FC = () => {
    return "maker page";
};

const CustomizePage: React.FC = () => {
    return "customize page";
};
