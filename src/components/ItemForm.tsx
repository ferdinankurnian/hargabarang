"use client";

import { ArrowLeft, Camera, Plus, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  type ChangeEvent,
  type FormEvent,
  useState,
  useTransition,
} from "react";
import { fetchItem, saveItem } from "@/app/actions";
import { compressImage } from "@/lib/image";
import { cacheItem } from "@/lib/offline-store";
import type { ItemWithVariants } from "@/lib/types";

type VariantInput = {
  key: string;
  id?: string;
  nama_variant: string;
  harga: string;
};

function makeKey() {
  return Math.random().toString(36).slice(2);
}

export function ItemForm({ item }: { item?: ItemWithVariants }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [nama, setNama] = useState(item?.nama ?? "");
  const [deskripsi, setDeskripsi] = useState(item?.deskripsi ?? "");
  const [kategori, setKategori] = useState(item?.kategori ?? "");
  const [foto, setFoto] = useState<string | null>(item?.foto ?? null);
  const [variants, setVariants] = useState<VariantInput[]>(
    item?.variants?.length
      ? item.variants.map((v) => ({
          key: v.id,
          id: v.id,
          nama_variant: v.nama_variant,
          harga: String(v.harga),
        }))
      : [{ key: makeKey(), nama_variant: "Default", harga: "" }],
  );
  const [error, setError] = useState("");

  const onPhoto = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 8 * 1024 * 1024) {
      setError("Foto max 8MB");
      return;
    }
    try {
      const dataUrl = await compressImage(file);
      setFoto(dataUrl);
      setError("");
    } catch {
      setError("Gagal memproses foto");
    }
  };

  const updateVariant = (
    key: string,
    field: "nama_variant" | "harga",
    value: string,
  ) => {
    setVariants((prev) =>
      prev.map((v) => (v.key === key ? { ...v, [field]: value } : v)),
    );
  };

  const addVariant = () => {
    setVariants((prev) => [
      ...prev,
      { key: makeKey(), nama_variant: "", harga: "" },
    ]);
  };

  const removeVariant = (key: string) => {
    setVariants((prev) =>
      prev.length <= 1 ? prev : prev.filter((v) => v.key !== key),
    );
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError("");

    if (!nama.trim()) {
      setError("Nama wajib diisi");
      return;
    }

    const parsedVariants = variants
      .map((v) => ({
        id: v.id,
        nama_variant: v.nama_variant.trim() || "Default",
        harga: Number(v.harga.replace(/[.,]/g, "")) || 0,
      }))
      .filter((v) => v.nama_variant);

    if (parsedVariants.length === 0) {
      setError("Minimal 1 variant");
      return;
    }

    startTransition(async () => {
      try {
        const id = await saveItem({
          id: item?.id,
          nama: nama.trim(),
          deskripsi: deskripsi.trim(),
          kategori: kategori.trim(),
          foto,
          variants: parsedVariants,
        });
        const saved = await fetchItem(id);
        if (saved) await cacheItem(saved);
        router.push(`/item/${id}`);
        router.refresh();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Gagal menyimpan");
      }
    });
  };

  return (
    <form
      onSubmit={onSubmit}
      className="mx-auto flex w-full max-w-lg flex-col gap-5 px-4 pb-4 pt-24"
    >
      <div className="fixed inset-x-0 top-0 z-40 mx-auto w-full max-w-lg bg-gradient-to-b from-white via-white/80 to-transparent px-4 pb-6 pt-4">
        <div className="flex items-center gap-3">
          <Link
            href={item ? `/item/${item.id}` : "/"}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-white border border-zinc-200 text-zinc-600"
          >
            <ArrowLeft size={20} />
          </Link>
          <h1 className="text-lg font-semibold">
            {item ? "Edit barang" : "Tambah barang"}
          </h1>
        </div>
      </div>

      {/* Foto */}
      <div className="flex flex-col gap-2">
        <span className="text-sm font-medium text-zinc-600">Foto</span>
        <div className="relative aspect-square overflow-hidden rounded-2xl bg-zinc-100">
          {foto ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={foto}
              alt="Preview"
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-zinc-400">
              <Camera size={36} />
              <span className="text-sm">Ambil foto</span>
            </div>
          )}
          <input
            type="file"
            accept="image/*"
            capture="environment"
            onChange={onPhoto}
            className="absolute inset-0 cursor-pointer opacity-0"
          />
        </div>
        {foto ? (
          <button
            type="button"
            onClick={() => setFoto(null)}
            className="self-start text-sm text-red-600"
          >
            Hapus foto
          </button>
        ) : null}
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="nama" className="text-sm font-medium text-zinc-600">
          Nama *
        </label>
        <input
          id="nama"
          value={nama}
          onChange={(e) => setNama(e.target.value)}
          className="rounded-2xl border border-zinc-200 bg-white px-4 py-3 text-base outline-none ring-teal-600 focus:ring-2"
          placeholder="Contoh: Kaos Polos"
          required
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="kategori" className="text-sm font-medium text-zinc-600">
          Kategori
        </label>
        <input
          id="kategori"
          value={kategori}
          onChange={(e) => setKategori(e.target.value)}
          className="rounded-2xl border border-zinc-200 bg-white px-4 py-3 text-base outline-none ring-teal-600 focus:ring-2"
          placeholder="Contoh: Pakaian"
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label
          htmlFor="deskripsi"
          className="text-sm font-medium text-zinc-600"
        >
          Deskripsi
        </label>
        <textarea
          id="deskripsi"
          value={deskripsi}
          onChange={(e) => setDeskripsi(e.target.value)}
          rows={3}
          className="rounded-2xl border border-zinc-200 bg-white px-4 py-3 text-base outline-none ring-teal-600 focus:ring-2 resize-none"
          placeholder="Opsional"
        />
      </div>

      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-zinc-600">
            Variant & Harga
          </span>
          <button
            type="button"
            onClick={addVariant}
            className="flex items-center gap-1 text-sm font-medium text-teal-700"
          >
            <Plus size={16} /> Variant
          </button>
        </div>

        {variants.map((v) => (
          <div
            key={v.key}
            className="flex flex-col gap-2 rounded-2xl border border-zinc-200 bg-white p-3"
          >
            <div className="flex gap-2">
              <input
                value={v.nama_variant}
                onChange={(e) =>
                  updateVariant(v.key, "nama_variant", e.target.value)
                }
                placeholder="Nama variant (mis. Merah - L)"
                className="flex-1 rounded-xl border border-zinc-200 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-teal-600"
              />
              {variants.length > 1 ? (
                <button
                  type="button"
                  onClick={() => removeVariant(v.key)}
                  className="flex items-center rounded-xl px-3 text-red-500"
                >
                  <X size={16} />
                </button>
              ) : null}
            </div>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-zinc-400">
                Rp
              </span>
              <input
                type="text"
                inputMode="numeric"
                value={v.harga}
                onChange={(e) =>
                  updateVariant(
                    v.key,
                    "harga",
                    e.target.value.replace(/[^0-9]/g, ""),
                  )
                }
                placeholder="0"
                className="w-full rounded-xl border border-zinc-200 py-2 pl-10 pr-3 text-sm outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>
          </div>
        ))}
      </div>

      {error ? <p className="text-sm text-red-600">{error}</p> : null}

      <button
        type="submit"
        disabled={isPending}
        className="mt-2 rounded-2xl bg-teal-700 py-3.5 text-base font-semibold text-white active:bg-teal-800 disabled:opacity-50"
      >
        {isPending ? "Menyimpan..." : "Simpan"}
      </button>
    </form>
  );
}
