import type { ItemWithVariants } from "../../shared/types";
import { formatRupiah, parseHarga } from "../lib/format";
import { openItemDetail } from "../lib/itemDetail";
import { useThemeColors } from "../lib/theme";

export function ItemCard({ item }: { item: ItemWithVariants }) {
  const { card, heading, muted, placeholder, placeholderIcon } = useThemeColors();
  const prices = (item.variants ?? []).map((v) => parseHarga(v.harga));
  const minHarga = prices.length ? Math.min(...prices) : 0;
  const maxHarga = prices.length ? Math.max(...prices) : 0;
  const hargaLabel =
    minHarga === maxHarga
      ? formatRupiah(minHarga)
      : `${formatRupiah(minHarga)} – ${formatRupiah(maxHarga)}`;

  return (
    <button
      type="button"
      onClick={() => openItemDetail(item.id)}
      className={`flex flex-col overflow-hidden rounded-[2rem] text-left shadow-[0_8px_24px_rgba(30,70,45,0.08)] transition-transform duration-200 hover:-translate-y-0.5 active:scale-[0.97] ${card}`}
    >
      <div className={`relative m-1.5 aspect-square overflow-hidden rounded-[1.65rem] ${placeholder}`}>
        {item.foto ? (
          <img src={item.foto} alt={item.nama} className="h-full w-full object-cover" />
        ) : (
          <div className={`flex h-full w-full items-center justify-center ${placeholderIcon}`}>
            <svg className="h-10 w-10" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width={1.5}>
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"
              />
            </svg>
          </div>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-1 px-4 pb-4 pt-2.5">
        <h2 className={`line-clamp-2 text-sm font-semibold leading-snug ${heading}`}>{item.nama}</h2>
        {item.kategori ? <span className="text-xs font-medium text-[#478260]">{item.kategori}</span> : null}
        <p className={`mt-auto pt-1 text-sm font-medium ${heading}`}>{hargaLabel}</p>
        {(item.variants ?? []).length > 1 ? (
          <p className={`text-xs ${muted}`}>{(item.variants ?? []).length} variant</p>
        ) : null}
      </div>
    </button>
  );
}
