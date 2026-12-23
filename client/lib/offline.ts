import { createClient } from "lakebed/client";
import type { ItemWithVariants } from "../../shared/types";

const DB_NAME = "hargabarang-offline";
const DB_VERSION = 1;
const SNAPSHOTS = "snapshots";
const OUTBOX = "outbox";

export type OfflineItemCreate = {
  storeId: string;
  nama: string;
  deskripsi: string;
  kategori: string;
  foto: string;
  variants: { namaVarian: string; harga: string; foto: string }[];
};

export type OfflineOutboxEntry = {
  id: string;
  type: "saveItem" | "setStoreQris";
  createdAt: number;
  payload: OfflineItemCreate | { storeId: string; url: string };
};

function canUseIndexedDb() {
  return typeof window !== "undefined" && "indexedDB" in window;
}

function openDb(): Promise<IDBDatabase | null> {
  if (!canUseIndexedDb()) return Promise.resolve(null);
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(SNAPSHOTS)) db.createObjectStore(SNAPSHOTS);
      if (!db.objectStoreNames.contains(OUTBOX)) {
        db.createObjectStore(OUTBOX, { keyPath: "id" });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function read<T>(storeName: string, key: IDBValidKey): Promise<T | undefined> {
  const db = await openDb();
  if (!db) return undefined;
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, "readonly");
    const request = tx.objectStore(storeName).get(key);
    request.onsuccess = () => resolve(request.result as T | undefined);
    request.onerror = () => reject(request.error);
  });
}

async function write(storeName: string, value: unknown, key?: IDBValidKey) {
  const db = await openDb();
  if (!db) return;
  return new Promise<void>((resolve, reject) => {
    const tx = db.transaction(storeName, "readwrite");
    const request = key === undefined
      ? tx.objectStore(storeName).put(value)
      : tx.objectStore(storeName).put(value, key);
    request.onerror = () => reject(request.error);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function remove(storeName: string, key: IDBValidKey) {
  const db = await openDb();
  if (!db) return;
  return new Promise<void>((resolve, reject) => {
    const tx = db.transaction(storeName, "readwrite");
    tx.objectStore(storeName).delete(key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function all<T>(storeName: string): Promise<T[]> {
  const db = await openDb();
  if (!db) return [];
  return new Promise((resolve, reject) => {
    const request = db.transaction(storeName, "readonly").objectStore(storeName).getAll();
    request.onsuccess = () => resolve(request.result as T[]);
    request.onerror = () => reject(request.error);
  });
}

export function snapshotKey(query: string, arg?: string) {
  return `${query}:${arg ?? ""}`;
}

export async function getSnapshot<T>(key: string) {
  return read<T>(SNAPSHOTS, key);
}

export async function setSnapshot<T>(key: string, value: T) {
  return write(SNAPSHOTS, value, key);
}

export async function enqueueItemCreate(payload: OfflineItemCreate) {
  const entry: OfflineOutboxEntry = {
    id: `offline-${Date.now()}-${Math.random().toString(36).slice(2)}`,
    type: "saveItem",
    createdAt: Date.now(),
    payload,
  };
  await write(OUTBOX, entry);
  return entry;
}

export async function enqueueStoreQris(storeId: string, url: string) {
  const entry: OfflineOutboxEntry = {
    id: `offline-qris-${Date.now()}-${Math.random().toString(36).slice(2)}`,
    type: "setStoreQris",
    createdAt: Date.now(),
    payload: { storeId, url },
  };
  await write(OUTBOX, entry);
  return entry;
}

export async function listOutbox() {
  return all<OfflineOutboxEntry>(OUTBOX);
}

export async function removeOutbox(id: string) {
  return remove(OUTBOX, id);
}

export function dataUrlToBlob(dataUrl: string) {
  const [header, encoded] = dataUrl.split(",");
  const binary = atob(encoded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  const mime = header.match(/data:(.*?);/)?.[1] ?? "image/jpeg";
  return new Blob([bytes], { type: mime });
}

export function blobToDataUrl(blob: Blob) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

async function uploadIfLocal(value: string, client: ReturnType<typeof createClient>) {
  if (!value.startsWith("data:")) return value;
  const { url } = await client.storage.upload(dataUrlToBlob(value), { public: true });
  return url;
}

export async function flushOutbox(
  saveItem: (payload: OfflineItemCreate) => Promise<string | null>,
  setStoreQris: (storeId: string, url: string) => Promise<unknown>,
) {
  if (typeof navigator !== "undefined" && !navigator.onLine) return 0;
  const entries = (await listOutbox()).sort((a, b) => a.createdAt - b.createdAt);
  if (!entries.length) return 0;
  const client = createClient();
  let flushed = 0;
  for (const entry of entries) {
    try {
      if (entry.type === "setStoreQris") {
        const payload = entry.payload as { storeId: string; url: string };
        const client = createClient();
        const url = await uploadIfLocal(payload.url, client);
        await setStoreQris(payload.storeId, url);
        await removeOutbox(entry.id);
        flushed++;
        continue;
      }
      const itemPayload = entry.payload as OfflineItemCreate;
      const payload = {
        ...itemPayload,
        foto: await uploadIfLocal(itemPayload.foto, client),
        variants: await Promise.all(itemPayload.variants.map(async (variant) => ({
          ...variant,
          foto: await uploadIfLocal(variant.foto, client),
        }))),
      };
      const id = await saveItem(payload);
      if (!id) break;
      await removeOutbox(entry.id);
      flushed++;
    } catch {
      break;
    }
  }
  return flushed;
}

export function createOfflineItem(entry: OfflineOutboxEntry): ItemWithVariants {
  if (entry.type !== "saveItem") throw new Error("Not an item entry");
  const id = entry.id;
  return {
    id,
    storeId: entry.payload.storeId,
    nama: entry.payload.nama,
    deskripsi: entry.payload.deskripsi,
    kategori: entry.payload.kategori,
    foto: entry.payload.foto,
    variants: entry.payload.variants.map((variant, index) => ({
      ...variant,
      id: `${id}-variant-${index}`,
      itemId: id,
      createdAt: new Date(entry.createdAt).toISOString(),
      updatedAt: new Date(entry.createdAt).toISOString(),
    })),
    createdAt: new Date(entry.createdAt).toISOString(),
    updatedAt: new Date(entry.createdAt).toISOString(),
  };
}
