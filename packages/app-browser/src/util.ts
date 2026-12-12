import { logger } from "@pistonite/pure/log";
import { type Result, tryAsync } from "@pistonite/pure/result";
import type { PistconErr } from "pistcon-core";

export const log = logger("app-browser", { color: "#cba6f7" });

export const httpGetNoCache = async <T>(
    url: string,
    read: (response: Response) => Promise<T>,
    signal?: AbortSignal,
): Promise<Result<T, PistconErr>> => {
    // no-cache: always revalidate with the server, so a stale HTTP cache is never used
    const response = await tryAsync(() => fetch(url, { cache: "no-cache", signal }));
    if (response.err) {
        if (!signal?.aborted) {
            log.error(response.err);
        }
        return { err: "net_request_failed" };
    }
    if (!response.val.ok) {
        log.error(`${url} responded with status ${response.val.status}`);
        return { err: "net_request_failed" };
    }
    const body = await tryAsync(() => read(response.val));
    if (body.err) {
        if (!signal?.aborted) {
            log.error(body.err);
        }
        return { err: "net_bad_response" };
    }
    return body;
};

export const httpPostJson = async (
    url: string,
    body: string,
): Promise<Result<Response, PistconErr>> => {
    const response = await tryAsync(() =>
        fetch(url, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body,
        }),
    );
    if (response.err) {
        log.error(response.err);
        return { err: "net_request_failed" };
    }
    if (!response.val.ok) {
        log.error(`${url} responded with status ${response.val.status}`);
        return { err: "net_request_failed" };
    }
    return response;
};
