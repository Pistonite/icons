/** Cache the library config in IndexedDB. All failures are treated as cache misses */
import { tryAsync } from "@pistonite/pure/result";

import type { PistconLibraryConfig } from "pistcon-core";

import { log } from "./util.ts";

const DB_NAME = "pistcon-library";
const DB_VERSION = 1;
const STORE_NAME = "library";
const CONFIG_KEY = "config";

/** Load the cached library config, undefined if not cached or the cache is not accessible */
export const loadCachedLibraryConfig = async (): Promise<PistconLibraryConfig | undefined> => {
    const result = await tryAsync(() =>
        withStore(
            "readonly",
            (store) => store.get(CONFIG_KEY) as IDBRequest<PistconLibraryConfig | undefined>,
        ),
    );
    if (result.err) {
        log.error(result.err);
        log.warn("failed to read library cache");
        return undefined;
    }
    return result.val;
};

/** Replace the cached library config */
export const saveCachedLibraryConfig = async (config: PistconLibraryConfig): Promise<void> => {
    const result = await tryAsync(() =>
        withStore("readwrite", (store) => store.put(config, CONFIG_KEY)),
    );
    if (result.err) {
        log.error(result.err);
        log.warn("failed to write library cache");
    }
};

/** Run one request in its own transaction, and resolve once the transaction is committed */
const withStore = async <T>(
    mode: IDBTransactionMode,
    makeRequest: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> => {
    const db = await openDatabase();
    try {
        return await new Promise<T>((resolve, reject) => {
            const transaction = db.transaction(STORE_NAME, mode);
            const request = makeRequest(transaction.objectStore(STORE_NAME));
            transaction.oncomplete = () => resolve(request.result);
            transaction.onabort = () =>
                reject(transaction.error ?? new Error("transaction aborted"));
        });
    } finally {
        db.close();
    }
};

const openDatabase = (): Promise<IDBDatabase> => {
    return new Promise((resolve, reject) => {
        const request = indexedDB.open(DB_NAME, DB_VERSION);
        request.onupgradeneeded = () => {
            request.result.createObjectStore(STORE_NAME);
        };
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error ?? new Error("failed to open database"));
    });
};
