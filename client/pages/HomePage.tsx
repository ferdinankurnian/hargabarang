import { useMemo, useState } from "preact/hooks";
import type { ItemWithVariants } from "../../shared/types";
import { ItemCard } from "../components/ItemCard";
import { Button, IconButton } from "../components/ui/Button";
import { useCart } from "../lib/cart";
import { useOfflineItems } from "../lib/lakebed";
import { useActiveStoreId, useQrisDrawer, useStore, useStoreSwitcherDrawer } from "../lib/store";
import { useLocale } from "../lib/locale";
import { useThemeColors } from "../lib/theme";

export function HomePage() {
  const storeId = useActiveStoreId();
  const store = useStore(storeId);
  const { dark, muted, accent, chip, placeholderIcon } = useThemeColors();
  const { t } = useLocale();
  const items = useOfflineItems(storeId);
  const [search, setSearch] = useState("");
  const [kategori, setKategori] = useState("");
  const { count, openCart } = useCart();
  const { openQris } = useQrisDrawer();
  const { openStoreSwitcher } = useStoreSwitcherDrawer();
  const canEdit = store?.canEditItems ?? false;

  const categories = useMemo(() => {
    const set = new Set<string>();
    for (const item of items) {
      if (item.kategori.trim()) set.add(item.kategori.trim());
    }
    return [...set].sort((a, b) => a.localeCompare(b, "id"));
  }, [items]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (kategori && item.kategori.trim() !== kategori) return false;
      if (!q) return true;
      return (
        item.nama.toLowerCase().includes(q) ||
        item.deskripsi.toLowerCase().includes(q) ||
        item.kategori.toLowerCase().includes(q) ||
        item.variants.some((v) => v.namaVarian.toLowerCase().includes(q))
      );
    });
  }, [items, search, kategori]);

  return (
    <div className="mx-auto flex w-full max-w-lg flex-col gap-4 px-4 py-4 pb-36">
      <header className={`relative isolate flex items-center justify-between gap-3 overflow-hidden rounded-[2rem] px-5 py-5 ${dark ? "bg-[#243b2c]" : "bg-[#dcefe2]"}`}>
        <span aria-hidden="true" className={`absolute -right-5 -top-10 -z-10 h-32 w-32 rounded-full ${dark ? "bg-[#31533d]" : "bg-[#b8dfc3]"}`} />
        <span aria-hidden="true" className={`absolute -bottom-10 right-20 -z-10 h-20 w-20 rounded-full ${dark ? "bg-[#2a4734]" : "bg-[#cbe8d2]"}`} />
        <button
          type="button"
          onClick={openStoreSwitcher}
          className="min-w-0 flex-1 text-left active:opacity-70"
          aria-label={t("home.switchStore")}
        >
          <h1 className={`max-w-[15rem] text-3xl font-bold leading-tight tracking-tight ${accent}`}>
            {store?.name || "hargabarang"}
          </h1>
          <p className={`flex items-center gap-1 text-xs ${muted}`}>
            <span>
              {store?.role === "owner"
                ? t("role.owner")
                : store?.role === "employee"
                  ? t("role.employee")
                  : t("role.guest")}
            </span>
            <svg
              className={`h-3 w-3 shrink-0 ${muted}`}
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              stroke-width={2}
            >
              <path stroke-linecap="round" stroke-linejoin="round" d="M19 9l-7 7-7-7" />
            </svg>
          </p>
        </button>
        <IconButton
          variant="outline"
          onClick={openCart}
          className="h-11 w-11"
          aria-label={t("home.cart")}
        >
          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width={2}>
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z"
            />
          </svg>
          {count > 0 ? (
            <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#286b50] px-1 text-[11px] font-semibold text-white">
              {count > 99 ? "99+" : count}
            </span>
          ) : null}
        </IconButton>
      </header>

      {categories.length > 0 ? (
        <div className="-mx-1 flex gap-2 overflow-x-auto px-1">
          <button
            type="button"
            onClick={() => setKategori("")}
            className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition ${
              kategori === "" ? "bg-[#286b50] text-white" : `border ${chip}`
            }`}
          >
            {t("home.all")}
          </button>
          {(categories ?? []).map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setKategori(c === kategori ? "" : c)}
              className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition ${
                kategori === c ? "bg-[#286b50] text-white" : `border ${chip}`
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      ) : null}

      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 py-16 text-center">
          <svg className={`h-14 w-14 ${placeholderIcon}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width={1.5}>
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"
            />
          </svg>
          <p className={muted}>
            {search || kategori ? t("home.noResults") : t("home.noItems")}
          </p>
          {!search && !kategori && canEdit ? (
            <Button to="/tambah" size="pill" className="mt-2">
              {t("home.addFirst")}
            </Button>
          ) : null}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          {filtered.map((item) => (
            <ItemCard key={item.id} item={item} />
          ))}
        </div>
      )}

      <div className="pointer-events-none fixed inset-x-0 bottom-20 z-20">
        <div className="pointer-events-auto mx-auto flex w-full max-w-lg items-center gap-2 px-4">
          <input
            type="search"
            value={search}
            onInput={(e) => setSearch((e.target as HTMLInputElement).value)}
            placeholder={t("home.searchPlaceholder")}
            className={`min-w-0 flex-1 rounded-full border py-3.5 pl-5 pr-5 text-base shadow-lg outline-none ring-[#478260] backdrop-blur focus:ring-2 ${
              dark
                ? "border-[#3c4b40]/80 bg-[#202a23]/95 text-[#edf5ef] shadow-black/30 placeholder:text-[#a1b3a5]"
                : "border-[#dce8df]/80 bg-white/95 text-[#1b251e] shadow-zinc-900/10 placeholder:text-[#718074]"
            }`}
            autoComplete="off"
          />
          <IconButton
            variant="outline"
            onClick={openQris}
            className={`h-14 w-14 shrink-0 shadow-lg ${dark ? "shadow-black/30" : "shadow-zinc-900/10"}`}
            aria-label={t("home.showQris")}
          >
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width={2}>
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 4h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z"
              />
            </svg>
          </IconButton>
        </div>
      </div>
    </div>
  );
}
