"use client";

import { ArrowLeft, Minus, Package, Plus } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { removeItem } from "@/app/actions";
import { formatRupiah } from "@/lib/format";
import { removeCachedItem } from "@/lib/offline-store";
import type { ItemWithVariants } from "@/lib/types";
import { useCart } from "./CartProvider";

export function ItemDetail({ item }: { item: ItemWithVariants }) {
  const { cart, add } = useCart();
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [confirmDelete, setConfirmDelete] = useState(false);

  const handleDelete = () => {
    startTransition(async () => {
      await removeItem(item.id);
      await removeCachedItem(item.id);
      router.push("/");
      router.refresh();
    });
  };

  return (
    <div className="mx-auto flex w-full max-w-lg flex-col gap-4 px-4 py-4">
      <div className="flex items-center gap-3">
        <Link
          href="/"
          className="flex h-10 w-10 items-center justify-center rounded-full bg-white border border-zinc-200 text-zinc-600"
        >
          <ArrowLeft size={20} />
        </Link>
        <h1 className="flex-1 truncate text-lg font-semibold">{item.nama}</h1>
        <Link
          href={`/item/${item.id}/edit`}
          className="rounded-full bg-zinc-100 px-3 py-2 text-sm font-medium text-zinc-700"
        >
          Edit
        </Link>
      </div>

      <div className="aspect-square overflow-hidden rounded-2xl bg-zinc-100">
        {item.foto ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={item.foto}
            alt={item.nama}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-zinc-300">
            <Package size={64} />
          </div>
        )}
      </div>

      {item.kategori ? (
        <span className="inline-flex self-start rounded-full bg-teal-50 px-3 py-1 text-sm text-teal-800">
          {item.kategori}
        </span>
      ) : null}

      {item.deskripsi ? (
        <p className="text-sm text-zinc-600 whitespace-pre-wrap">
          {item.deskripsi}
        </p>
      ) : null}

      <div className="flex flex-col gap-2">
        <h2 className="text-sm font-semibold text-zinc-500 uppercase tracking-wide">
          Variant & Harga
        </h2>
        {item.variants.map((v) => {
          const qty = cart[v.id]?.qty ?? 0;
          return (
            <div
              key={v.id}
              className="flex items-center justify-between gap-3 rounded-2xl border border-zinc-200 bg-white px-4 py-3"
            >
              <div className="min-w-0 flex-1">
                <p className="font-medium text-zinc-900 truncate">
                  {v.nama_variant}
                </p>
                <p className="text-sm text-teal-800 font-semibold">
                  {formatRupiah(v.harga)}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    add(
                      {
                        variantId: v.id,
                        itemId: item.id,
                        nama: item.nama,
                        namaVariant: v.nama_variant,
                        harga: v.harga,
                      },
                      -1,
                    )
                  }
                  disabled={qty === 0}
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-zinc-100 disabled:opacity-30 active:bg-zinc-200"
                >
                  <Minus size={16} />
                </button>
                <span className="w-6 text-center font-semibold tabular-nums">
                  {qty}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    add({
                      variantId: v.id,
                      itemId: item.id,
                      nama: item.nama,
                      namaVariant: v.nama_variant,
                      harga: v.harga,
                    })
                  }
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-teal-700 text-white active:bg-teal-800"
                >
                  <Plus size={16} />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <div className="pt-4 border-t border-zinc-200">
        {!confirmDelete ? (
          <button
            type="button"
            onClick={() => setConfirmDelete(true)}
            className="w-full rounded-2xl border border-red-200 py-3 text-sm font-medium text-red-600"
          >
            Hapus barang
          </button>
        ) : (
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setConfirmDelete(false)}
              className="flex-1 rounded-2xl bg-zinc-100 py-3 text-sm font-medium"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={handleDelete}
              disabled={isPending}
              className="flex-1 rounded-2xl bg-red-600 py-3 text-sm font-medium text-white disabled:opacity-50"
            >
              {isPending ? "Menghapus..." : "Ya, hapus"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
