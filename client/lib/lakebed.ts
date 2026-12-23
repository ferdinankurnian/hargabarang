import { createClient } from "lakebed/client";
import { useMutation } from "lakebed/client";
import { useEffect, useState } from "preact/hooks";
import type { ItemWithVariants } from "../../shared/types";
import {
  createOfflineItem,
  flushOutbox,
  getSnapshot,
  listOutbox,
  setSnapshot,
  snapshotKey,
  type OfflineItemCreate,
} from "./offline";

/** Lakebed client with useQuery that returns undefined while loading (not []). */
export const lakebed = createClient();

// lakebed's query cache is dropped when the last subscriber unmounts, so page-scoped
// queries flicker back into a loading/empty state when you navigate back. This cache
// keeps the last known value around so remounts render instantly (stale-while-revalidate).
const persistentCache = new Map<string, unknown>();

export function useCachedQuery<T>(key: string, arg?: string): T | undefined {
  const cacheKey = `${key}:${arg ?? ""}`;
  const cached = persistentCache.get(cacheKey) as T | undefined;
  const queryArg = arg === undefined ? undefined : { storeId: arg };
  const result = lakebed.useQuery<T>(key, queryArg);
  const [stored, setStored] = useState<T | undefined>(cached);
  useEffect(() => {
    void getSnapshot<T>(snapshotKey(key, arg)).then((value) => {
      if (value !== undefined) {
        persistentCache.set(cacheKey, value);
        setStored(value);
      }
    });
  }, [cacheKey, key, arg]);
  useEffect(() => {
    if (result !== undefined) {
      persistentCache.set(cacheKey, result);
      setStored(result);
      void setSnapshot(snapshotKey(key, arg), result);
    }
  }, [cacheKey, result]);
  return result ?? stored;
}

export function useOfflineItems(storeId: string | null | undefined) {
  const query = lakebed.useQuery<ItemWithVariants[]>(
    "items",
    typeof storeId === "string" ? { storeId } : undefined,
  );
  const key = snapshotKey("items", typeof storeId === "string" ? storeId : undefined);
  const [cached, setCached] = useState<ItemWithVariants[] | undefined>();
  const [pending, setPending] = useState<ItemWithVariants[]>([]);

  useEffect(() => {
    if (!storeId) return;
    void getSnapshot<ItemWithVariants[]>(key).then((value) => setCached(value));
    void listOutbox().then((entries) => {
      setPending(entries.filter((entry) => entry.type === "saveItem" && entry.payload.storeId === storeId).map(createOfflineItem));
    });
  }, [key, storeId]);

  useEffect(() => {
    if (query !== undefined) {
      setCached(query);
      void setSnapshot(key, query);
    }
  }, [key, query]);

  useEffect(() => {
    const refreshPending = () => {
      void listOutbox().then((entries) => {
        setPending(entries.filter((entry) => entry.type === "saveItem" && entry.payload.storeId === storeId).map(createOfflineItem));
      });
    };
    refreshPending();
    window.addEventListener("hargabarang:offline-queue", refreshPending);
    return () => window.removeEventListener("hargabarang:offline-queue", refreshPending);
  }, [storeId]);

  const base = query ?? cached ?? [];
  return [...pending, ...base.filter((item) => !pending.some((p) => p.id === item.id))];
}

export function useOfflineSync() {
  const saveItem = useMutation<
    [string, string | null, string, string, string, string, { namaVarian: string; harga: string; foto: string }[]],
    string | null
  >("saveItem");
  const setStoreQris = useMutation<[string, string], void>("setStoreQris");

  useEffect(() => {
    const sync = () => {
      void flushOutbox(
        async (payload: OfflineItemCreate) =>
          saveItem(payload.storeId, null, payload.nama, payload.deskripsi, payload.kategori, payload.foto, payload.variants),
        async (storeId: string, url: string) => setStoreQris(storeId, url),
      ).then(() => {
        window.dispatchEvent(new Event("hargabarang:offline-queue"));
      });
    };
    window.addEventListener("online", sync);
    sync();
    return () => window.removeEventListener("online", sync);
  }, [saveItem]);
}
