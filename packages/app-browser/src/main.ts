import { appCoreMain } from "pistcon-app-core";
void appCoreMain(document.getElementById("-root-") as HTMLDivElement, {
    isLocalDev: () => import.meta.env.DEV
});
