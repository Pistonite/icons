import { Button, Tab, TabList } from "@fluentui/react-components";
import {Search24Regular} from "@fluentui/react-icons";
import { useState } from "react";
import { useStyleEngine } from "./styles";

const useStyles = useStyleEngine.extend({
    "tab": {
        minWidth: "100px"
    }
});

export const App: React.FC = () => {
    const m = useStyles();

    const [page, setPage] = useState("browse");

    return <div>
        <TabList selectedValue={page} onTabSelect={(_, data) => {
            setPage(data.value as string);
        }}>
            <Tab className={m("c-tab")} icon={<Search24Regular/>} value="browse">
                Browse
            </Tab>
            <Tab className={m("c-tab")} value="maker">
                Maker
            </Tab>
            <Tab className={m("c-tab")} value="customize">
                Customize
            </Tab>
            <Tab className={m("c-tab")} value="library">
                Library (dev-only)
            </Tab>
        </TabList>
        {page === "browse" && <BrowsePage/>}
        {page === "maker" && <MakerPage/>}
        {page === "customize" && <CustomizePage/>}
        {page === "library" && <LibraryPage/>}
    </div>;
}

const BrowsePage: React.FC = () => {
    return "browse page";
}

const MakerPage: React.FC = () => {
    return "maker page";
}

const CustomizePage: React.FC = () => {
    return "customize page";
}

const LibraryPage: React.FC = () => {
    return "library page";
}
