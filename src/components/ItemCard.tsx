import { Package } from "lucide-react";
import Link from "next/link";
import { formatRupiah } from "@/lib/format";
import type { ItemWithVariants } from "@/lib/types";

export function ItemCard({ item }: { item: ItemWithVariants }) {
  const minHarga = Math.min(...item.variants.map((v) => v.harga));
  const maxHarga = Math.max(...item.variants.map((v) => v.harga));
  const hargaLabel =
    minHarga === maxHarga
      ? formatRupiah(minHarga)
      : `${formatRupiah(minHarga)} – ${formatRupiah(maxHarga)}`;

  return (
    <Link
      href={`/item/${item.id}`}
      className="flex flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm active:scale-[0.98] transition-transform"
    >
      <div className="aspect-square bg-zinc-100 relative">
        {item.foto ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={item.foto}
            alt={item.nama}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-zinc-300">
            <Package size={40} />
          </div>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-0.5 p-3">
        <h2 className="line-clamp-2 text-sm font-semibold leading-snug text-zinc-900">
          {item.nama}
        </h2>
        {item.kategori ? (
          <span className="text-xs text-teal-700">{item.kategori}</span>
        ) : null}
        <p className="mt-auto pt-1 text-sm font-medium text-zinc-700">
          {hargaLabel}
        </p>
        {item.variants.length > 1 ? (
          <p className="text-xs text-zinc-400">
            {item.variants.length} variant
          </p>
        ) : null}
      </div>
    </Link>
  );
}
