import { useMemo, useState } from "preact/hooks";
import { useMutation } from "lakebed/client";
import type { ItemWithVariants } from "../../shared/types";
import { formatRupiah, parseHarga } from "../lib/format";
import { useCart } from "../lib/cart";
import { lakebed } from "../lib/lakebed";
import { useLocale } from "../lib/locale";
import { useActiveStoreId } from "../lib/store";
import { useThemeColors } from "../lib/theme";
import { Drawer, DrawerIconButton } from "./ui/Drawer";
import { IconButton } from "./ui/Button";

export function CartDrawer() {
  const { lines, total, count, add, clear, cartOpen, closeCart } = useCart();
  const storeId = useActiveStoreId();
  const { card, border, muted, heading, placeholder, placeholderIcon } = useThemeColors();
  const { t } = useLocale();
  const [receipt, setReceipt] = useState<any>(null);
  const [paymentMethod, setPaymentMethod] = useState("Tunai");
  const checkout = useMutation<[string, string], any>("checkout");
  const summary = lakebed.useQuery<{ count: number; total: number; todayCount: number; todayTotal: number }>("salesSummary", typeof storeId === "string" ? { storeId } : undefined);
  const allItems =
    lakebed.useQuery<ItemWithVariants[]>(
      "items",
      typeof storeId === "string" ? { storeId } : undefined,
    ) ?? [];

  const fotoByItemId = useMemo(() => {
    const map = new Map<string, string>();
    for (const item of allItems) {
      if (item.foto) map.set(item.id, item.foto);
    }
    return map;
  }, [allItems]);

  return (
    <Drawer
      open={cartOpen}
      onClose={closeCart}
      title={t("cart.title")}
      subtitle={t("cart.subtitle", { count })}
      rightAction={
        count > 0 ? (
          <DrawerIconButton onClick={() => void clear()} ariaLabel={t("cart.clear")}>
            <svg
              className="h-5 w-5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              stroke-width={2}
            >
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6M9 7V4a1 1 0 011-1h4a1 1 0 011 1v3m-7 0h8"
              />
            </svg>
          </DrawerIconButton>
        ) : null
      }
      footer={
        count > 0 ? (
          <div className={`border-t px-4 py-4 ${border}`}>
            <div className="flex items-center justify-between">
              <span className={`text-sm ${muted}`}>{t("cart.total")}</span>
              <span className="text-xl font-semibold text-[#24583e]">{formatRupiah(total)}</span>
            </div>
            <label className={`mt-3 block text-sm ${muted}`}>Metode pembayaran<select value={paymentMethod} onChange={(e) => setPaymentMethod((e.currentTarget as HTMLSelectElement).value)} className={`mt-1 w-full rounded-xl border px-3 py-2.5 text-sm ${card}`}><option value="Tunai">Tunai</option><option value="QRIS">QRIS</option><option value="Transfer">Transfer</option></select></label>
            <button type="button" disabled={!storeId} onClick={async () => { if (!storeId) return; const sale = await checkout(storeId, paymentMethod); if (sale) { setReceipt(sale); closeCart(); } }} className="mt-3 w-full rounded-xl bg-[#286b50] px-4 py-3 font-semibold text-white disabled:opacity-50">Bayar & cetak struk</button>
            <p className={`mt-2 text-center text-xs ${muted}`}>Hari ini: {summary?.todayCount ?? 0} transaksi · {formatRupiah(summary?.todayTotal ?? 0)}</p>
          </div>
        ) : null
      }
    >
      {receipt ? <div className="receipt-print fixed inset-0 z-[100] overflow-auto bg-white p-6 text-zinc-900">
        <style>{"@media print { body * { visibility: hidden !important; } .receipt-print, .receipt-print * { visibility: visible !important; } .receipt-print { position: absolute !important; inset: 0 !important; overflow: visible !important; } }"}</style>
        <div className="mx-auto max-w-sm font-mono text-sm">
          <h2 className="text-center text-lg font-bold">{receipt.storeName || "Struk Pembelian"}</h2>
          <p className="text-center">Struk Pembelian</p><p className="my-3 border-b border-dashed" />
          <p>{new Date(receipt.soldAt).toLocaleString("id-ID")}</p><p>Kasir: {receipt.cashierName}</p><p>Pembayaran: {receipt.paymentMethod}</p><p className="my-3 border-b border-dashed" />
          {receipt.lines.map((line: any, i: number) => <div key={i} className="mb-2"><p>{line.nama} · {line.namaVarian}</p><div className="flex justify-between"><span>{line.qty} × {formatRupiah(line.harga)}</span><span>{formatRupiah(line.qty * line.harga)}</span></div></div>)}
          <p className="my-3 border-b border-dashed" /><div className="flex justify-between text-base font-bold"><span>Total</span><span>{formatRupiah(receipt.total)}</span></div>
          <p className="mt-5 text-center">Terima kasih!</p>
          <div className="mt-6 flex gap-2 print:hidden"><button onClick={() => window.print()} className="flex-1 rounded-xl bg-[#286b50] px-4 py-3 font-semibold text-white">Cetak Struk</button><button onClick={() => setReceipt(null)} className="rounded-xl border px-4 py-3">Tutup</button></div>
        </div>
      </div> : null}
      {lines.length === 0 ? (
        <div className="flex flex-col items-center gap-3 py-16 text-center">
          <svg
            className={`h-12 w-12 ${placeholderIcon}`}
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            stroke-width={1.5}
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z"
            />
          </svg>
          <p className={`text-sm ${muted}`}>{t("cart.empty")}</p>
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          {lines.map((line) => {
            const foto = fotoByItemId.get(line.itemId);
            return (
              <div
                key={line.id}
                className={`flex items-center gap-3 rounded-2xl px-3 py-3 ${card}`}
              >
                <div className={`h-14 w-14 shrink-0 overflow-hidden rounded-xl ${placeholder}`}>
                  {foto ? (
                    <img src={foto} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <div className={`flex h-full w-full items-center justify-center ${placeholderIcon}`}>
                      <svg
                        className="h-6 w-6"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        stroke-width={1.5}
                      >
                        <path
                          stroke-linecap="round"
                          stroke-linejoin="round"
                          d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"
                        />
                      </svg>
                    </div>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className={`truncate font-medium ${heading}`}>{line.nama}</p>
                  <p className={`truncate text-xs ${muted}`}>{line.namaVarian}</p>
                  <p className="text-sm font-semibold text-[#24583e]">
                    {formatRupiah(parseHarga(line.harga))}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <IconButton
                    variant="ghost"
                    onClick={() =>
                      void add(
                        {
                          itemId: line.itemId,
                          variantId: line.variantId,
                          nama: line.nama,
                          namaVarian: line.namaVarian,
                          harga: line.harga,
                        },
                        -1,
                      )
                    }
                    aria-label={t("item.decreaseQty")}
                  >
                    <svg
                      className="h-4 w-4"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      stroke-width={2}
                    >
                      <path stroke-linecap="round" stroke-linejoin="round" d="M20 12H4" />
                    </svg>
                  </IconButton>
                  <span className={`w-6 text-center font-semibold tabular-nums ${heading}`}>{line.qty}</span>
                  <IconButton
                    variant="primary"
                    onClick={() =>
                      void add({
                        itemId: line.itemId,
                        variantId: line.variantId,
                        nama: line.nama,
                        namaVarian: line.namaVarian,
                        harga: line.harga,
                      })
                    }
                    aria-label={t("item.increaseQty")}
                  >
                    <svg
                      className="h-4 w-4"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      stroke-width={2}
                    >
                      <path stroke-linecap="round" stroke-linejoin="round" d="M12 5v14M5 12h14" />
                    </svg>
                  </IconButton>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </Drawer>
  );
}
