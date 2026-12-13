import { Header } from "#surface/header";
import { useGlobalStore } from "#store";

export const App: React.FC = () => {
    const page = useGlobalStore((x) => x.page);

    return (
        <div>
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
