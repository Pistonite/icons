import type { PropsWithChildren } from "react";
import { type GaleLocalKey, galeStyles } from "@pistonite/celera";
import { Body1Strong, type JSXElement, tokens } from "@fluentui/react-components";

import { useStyleEngine } from "./styles.ts";

const styles = galeStyles({
    title: {
        margin: 0,
        whiteSpace: "nowrap",
        textOverflow: "hidden",
        overflow: "hidden"
    },
    "bar-title": {
        padding: "0px 10px",
    },
    icon: {
        width: "20px",
        height: "20px",
        "& svg": {
            width: "20px",
            height: "20px",
        }
    },
    bar: {
        height: "44px",
        minHeight: "44px",
    },
    content: {
        border: `1px solid ${tokens.colorNeutralStroke3}`
    }
});
type K = {} & GaleLocalKey<keyof typeof styles>;
const useStyles = useStyleEngine.extend<K>(styles);

export interface WindowProps {
    background?: 1 | 2
}

export const Window: React.FC<PropsWithChildren<WindowProps>> = ({ background, children}) => {
    const m = useStyleEngine();
    return (
    <div className={m("wh-100 flex-col o-hidden", background && `bg-toolbar${background}`)}>
            {children}
    </div>
    )
        ;
}

export interface WindowTitleProps {
    icon?: JSXElement
}

export const WindowTitle: React.FC<PropsWithChildren<WindowTitleProps>> = ({icon, children}) => {
    const m = useStyles();
    return (<div className={m("bg-toolbar2 c-bar flex-row flex-centera c-bar-title gap-6")}>
        {!!icon && 
            <span className={m("c-icon")}>
                {icon}
            </span>
        }
        <Body1Strong block className={m("c-title")}>{children}</Body1Strong>
    </div>);
}

export const WindowBar: React.FC<PropsWithChildren> = ({children}) => {
    const m = useStyles();
    return (<div className={m("bg-toolbar2 c-bar flex-row flex-centera")}>
        {children}
    </div>);
}

export const WindowContent: React.FC<PropsWithChildren> = ({children}) => {
    const m = useStyles();
    return (<div className={m("flex-1 min-h-0 o-auto pad-8 c-content border-box")}>
        {children}
    </div>);
}
