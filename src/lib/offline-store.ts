"use client";

import type { ItemWithVariants } from "./types";

const DB_NAME = "hargabarang-offline";
const DB_VERSION = 1;
const STORE_ITEMS = "items";
const STORE_META = "meta";

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_ITEMS)) {
        const store = db.createObjectStore(STORE_ITEMS, { keyPath: "id" });
        store.createIndex("nama", "nama", { unique: false });
        store.createIndex("kategori", "kategori", { unique: false });
      }
      if (!db.objectStoreNames.contains(STORE_META)) {
        db.createObjectStore(STORE_META, { keyPath: "key" });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function cacheItems(items: ItemWithVariants[]): Promise<void> {
  if (typeof indexedDB === "undefined") return;
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction([STORE_ITEMS, STORE_META], "readwrite");
    const itemsStore = tx.objectStore(STORE_ITEMS);
    const metaStore = tx.objectStore(STORE_META);

    // Full replace snapshot for consistency
    itemsStore.clear();
    for (const item of items) {
      itemsStore.put(item);
    }
    metaStore.put({ key: "lastSyncedAt", value: Date.now() });

    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
}

export async function cacheItem(item: ItemWithVariants): Promise<void> {
  if (typeof indexedDB === "undefined") return;
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_ITEMS, "readwrite");
    tx.objectStore(STORE_ITEMS).put(item);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
}

export async function removeCachedItem(id: string): Promise<void> {
  if (typeof indexedDB === "undefined") return;
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_ITEMS, "readwrite");
    tx.objectStore(STORE_ITEMS).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
}

export async function getCachedItems(
  search?: string,
  kategori?: string,
): Promise<ItemWithVariants[]> {
  if (typeof indexedDB === "undefined") return [];
  const db = await openDb();
  const all = await new Promise<ItemWithVariants[]>((resolve, reject) => {
    const tx = db.transaction(STORE_ITEMS, "readonly");
    const req = tx.objectStore(STORE_ITEMS).getAll();
    req.onsuccess = () => resolve(req.result as ItemWithVariants[]);
    req.onerror = () => reject(req.error);
  });
  db.close();

  let result = all;
  if (kategori?.trim()) {
    const kat = kategori.trim().toLowerCase();
    result = result.filter((i) => i.kategori.toLowerCase() === kat);
  }
  if (search?.trim()) {
    const q = search.trim().toLowerCase();
    result = result.filter((i) => i.nama.toLowerCase().includes(q));
  }
  return result.sort((a, b) => a.nama.localeCompare(b.nama, "id"));
}

export async function getCachedItem(
  id: string,
): Promise<ItemWithVariants | null> {
  if (typeof indexedDB === "undefined") return null;
  const db = await openDb();
  const item = await new Promise<ItemWithVariants | null>((resolve, reject) => {
    const tx = db.transaction(STORE_ITEMS, "readonly");
    const req = tx.objectStore(STORE_ITEMS).get(id);
    req.onsuccess = () => resolve((req.result as ItemWithVariants) ?? null);
    req.onerror = () => reject(req.error);
  });
  db.close();
  return item;
}

export async function getCachedCategories(): Promise<string[]> {
  const items = await getCachedItems();
  const set = new Set<string>();
  for (const item of items) {
    if (item.kategori?.trim()) set.add(item.kategori.trim());
  }
  return [...set].sort((a, b) => a.localeCompare(b, "id"));
}

export function isOnline(): boolean {
  if (typeof navigator === "undefined") return true;
  return navigator.onLine;
}

export async function getLastSyncedAt(): Promise<number | null> {
  if (typeof indexedDB === "undefined") return null;
  const db = await openDb();
  const value = await new Promise<number | null>((resolve, reject) => {
    const tx = db.transaction(STORE_META, "readonly");
    const req = tx.objectStore(STORE_META).get("lastSyncedAt");
    req.onsuccess = () => {
      const row = req.result as { key: string; value: number } | undefined;
      resolve(row?.value ?? null);
    };
    req.onerror = () => reject(req.error);
  });
  db.close();
  return value;
}

export async function getCachedItemCount(): Promise<number> {
  if (typeof indexedDB === "undefined") return 0;
  const db = await openDb();
  const count = await new Promise<number>((resolve, reject) => {
    const tx = db.transaction(STORE_ITEMS, "readonly");
    const req = tx.objectStore(STORE_ITEMS).count();
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  db.close();
  return count;
}

export async function clearOfflineCache(): Promise<void> {
  if (typeof indexedDB === "undefined") return;
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction([STORE_ITEMS, STORE_META], "readwrite");
    tx.objectStore(STORE_ITEMS).clear();
    tx.objectStore(STORE_META).clear();
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
}
