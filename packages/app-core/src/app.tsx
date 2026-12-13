import { Header } from "#surface/header";
import { usePageType } from "#store";
import { useStyleEngine } from "#ui";

export const App: React.FC = () => {
    const m = useStyleEngine();
    const page = usePageType();

    return (
        <div className={m("wh-100v")}>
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

const LibraryPage: React.FC = () => {
    return "library page";
};
