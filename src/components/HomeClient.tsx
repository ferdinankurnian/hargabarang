"use client";

import { Package } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState, useTransition } from "react";
import { fetchCategories, fetchItems } from "@/app/actions";
import {
  cacheItems,
  getCachedCategories,
  getCachedItems,
  isOnline,
} from "@/lib/offline-store";
import type { ItemWithVariants } from "@/lib/types";
import { ItemCard } from "./ItemCard";

export function HomeClient({
  initialItems,
  initialCategories,
}: {
  initialItems: ItemWithVariants[];
  initialCategories: string[];
}) {
  const [items, setItems] = useState(initialItems);
  const [categories, setCategories] = useState(initialCategories);
  const [search, setSearch] = useState("");
  const [kategori, setKategori] = useState("");
  const [isPending, startTransition] = useTransition();
  const [offline, setOffline] = useState(false);

  // Seed IndexedDB from server render so offline works after first visit
  useEffect(() => {
    if (initialItems.length > 0) {
      void cacheItems(initialItems);
    }
  }, [initialItems]);

  useEffect(() => {
    const onStatus = () => setOffline(!navigator.onLine);
    onStatus();
    window.addEventListener("online", onStatus);
    window.addEventListener("offline", onStatus);
    return () => {
      window.removeEventListener("online", onStatus);
      window.removeEventListener("offline", onStatus);
    };
  }, []);

  const refresh = useCallback((q: string, kat: string) => {
    startTransition(async () => {
      try {
        if (!isOnline()) {
          const [nextItems, nextCats] = await Promise.all([
            getCachedItems(q || undefined, kat || undefined),
            getCachedCategories(),
          ]);
          setItems(nextItems);
          setCategories(nextCats);
          return;
        }

        const [nextItems, nextCats] = await Promise.all([
          fetchItems(q || undefined, kat || undefined),
          fetchCategories(),
        ]);
        setItems(nextItems);
        setCategories(nextCats);

        // Keep a full offline snapshot (unfiltered)
        if (!q && !kat) {
          void cacheItems(nextItems);
        } else {
          const all = await fetchItems();
          void cacheItems(all);
        }
      } catch {
        const [nextItems, nextCats] = await Promise.all([
          getCachedItems(q || undefined, kat || undefined),
          getCachedCategories(),
        ]);
        setItems(nextItems);
        setCategories(nextCats);
      }
    });
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      refresh(search, kategori);
    }, 200);
    return () => clearTimeout(t);
  }, [search, kategori, refresh]);

  return (
    <div className="mx-auto flex w-full max-w-lg flex-col gap-4 px-4 py-4 pb-52">
      <header>
        <h1 className="text-xl font-bold tracking-tight text-teal-900">
          Hargabarang
        </h1>
        <p className="text-xs text-zinc-500">
          Cek harga di toko
          {offline ? (
            <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-amber-800">
              Offline
            </span>
          ) : null}
        </p>
      </header>

      {items.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 py-16 text-center">
          <Package size={56} className="text-zinc-300" />
          <p className="text-zinc-500">
            {search || kategori ? "Tidak ada hasil" : "Belum ada barang"}
          </p>
          {!search && !kategori ? (
            <Link
              href="/item/new"
              className="mt-2 rounded-full bg-teal-700 px-5 py-2.5 text-sm font-medium text-white"
            >
              Tambah barang pertama
            </Link>
          ) : null}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          {items.map((item) => (
            <ItemCard key={item.id} item={item} />
          ))}
        </div>
      )}

      {/* Search + category filter, pinned just above the bottom nav */}
      <div className="fixed inset-x-0 bottom-16 z-20 border-t border-zinc-200 bg-white">
        <div className="mx-auto w-full max-w-lg px-4 pt-3">
          <div className="relative">
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari barang..."
              className="w-full rounded-2xl border border-zinc-200 bg-white py-3 pl-4 pr-10 text-base outline-none ring-teal-600 focus:ring-2"
              autoComplete="off"
            />
            {isPending ? (
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-zinc-400">
                ...
              </span>
            ) : null}
          </div>

          {categories.length > 0 ? (
            <div className="flex gap-2 overflow-x-auto py-3 -mx-1 px-1">
              <button
                type="button"
                onClick={() => setKategori("")}
                className={`shrink-0 rounded-full px-3 py-1.5 text-sm font-medium transition ${
                  kategori === ""
                    ? "bg-teal-700 text-white"
                    : "bg-white text-zinc-600 border border-zinc-200"
                }`}
              >
                Semua
              </button>
              {categories.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setKategori(c === kategori ? "" : c)}
                  className={`shrink-0 rounded-full px-3 py-1.5 text-sm font-medium transition ${
                    kategori === c
                      ? "bg-teal-700 text-white"
                      : "bg-white text-zinc-600 border border-zinc-200"
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          ) : (
            <div className="pb-3" />
          )}
        </div>
      </div>
    </div>
  );
}
