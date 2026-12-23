import { useMutation } from "lakebed/client";
import { useEffect, useState } from "preact/hooks";
import type { ItemWithVariants } from "../../shared/types";
import { useCart } from "../lib/cart";
import { formatRupiah, parseHarga } from "../lib/format";
import { closeItemDetail, useSelectedItemId } from "../lib/itemDetail";
import { lakebed } from "../lib/lakebed";
import { useLocale } from "../lib/locale";
import { useActiveStoreId, useStore } from "../lib/store";
import { useThemeColors } from "../lib/theme";
import { Button, IconButton } from "./ui/Button";
import { ItemMediaCarousel } from "./ItemMediaCarousel";
import { Dropdown } from "./ui/Dropdown";
import { Drawer } from "./ui/Drawer";

export function ItemDetailDrawer() {
  const itemId = useSelectedItemId();
  const storeId = useActiveStoreId();
  const store = useStore(storeId);
  const canEdit = store?.canEditItems ?? false;
  const { card, border, muted, heading, placeholder, label } = useThemeColors();
  const { t } = useLocale();
  const [panelId, setPanelId] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [activeVariantId, setActiveVariantId] = useState<string | null>(null);

  const queried = lakebed.useQuery<ItemWithVariants | null>(
    "item",
    panelId && typeof storeId === "string" ? { itemId: panelId, storeId } : undefined,
  );
  const allItems =
    lakebed.useQuery<ItemWithVariants[]>(
      "items",
      typeof storeId === "string" ? { storeId } : undefined,
    ) ?? [];
  const deleteItem = useMutation<[storeId: string, itemId: string], void>(
    "deleteItem",
  );
  const { qtyByVariant, add, count, openCart } = useCart();

  const fromList = panelId ? allItems.find((i) => i.id === panelId) : undefined;
  const resolvedRaw = fromList ?? queried ?? null;
  const resolved = resolvedRaw
    ? { ...resolvedRaw, variants: resolvedRaw.variants ?? [] }
    : null;

  useEffect(() => {
    if (itemId) {
      setPanelId(itemId);
      setActiveVariantId(null);
    }
  }, [itemId]);

  async function handleDelete() {
    if (!resolved || !storeId) return;
    setDeleting(true);
    try {
      await deleteItem(storeId, resolved.id);
      closeItemDetail();
    } finally {
      setDeleting(false);
    }
  }

  function handleGoToCart() {
    closeItemDetail();
    openCart();
  }

  return (
    <Drawer
      open={!!itemId}
      onClose={closeItemDetail}
      onClosed={() => {
        setPanelId(null);
        setActiveVariantId(null);
        setConfirmDelete(false);
      }}
      title={resolved?.nama ?? t("common.loading")}
      rightAction={
        resolved && canEdit ? (
          <Dropdown trigger={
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
                d="M12 5h.01M12 12h.01M12 19h.01"
              />
            </svg>
          } label={t("item.actions")}>
            <Button
              variant="textDefault"
              to={`/item/${resolved.id}/edit`}
              className={`w-full justify-start rounded-none border-b px-4 py-3 ${border}`}
              onClick={closeItemDetail}
            >
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width={2}>
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  d="M15.232 5.232l3.536 3.536M9 13l6.586-6.586a2 2 0 112.828 2.828L11.828 15.828a2 2 0 01-.707.464l-4.121 1.03 1.03-4.121a2 2 0 01.464-.707z"
                />
              </svg>
              {t("item.edit")}
            </Button>
            <Button
              variant="textDanger"
              className="w-full justify-start rounded-none px-4 py-3"
              onClick={() => setConfirmDelete(true)}
            >
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width={2}>
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6M9 7V4a1 1 0 011-1h4a1 1 0 011 1v3m-7 0h8"
                />
              </svg>
              {t("item.delete")}
            </Button>
          </Dropdown>
        ) : null
      }
      contentClassName="pb-8"
    >
      {!resolved ? (
        <div className="space-y-3 py-4">
          <div className={`aspect-square animate-pulse rounded-2xl ${placeholder}`} />
          <div className={`h-5 w-2/3 animate-pulse rounded ${placeholder}`} />
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          <ItemMediaCarousel item={resolved} activeVariantId={activeVariantId} onVariantChange={setActiveVariantId} />

          {resolved.kategori ? (
            <span className="inline-flex self-start rounded-full bg-[#e8f3eb] px-3 py-1 text-sm text-[#24583e]">
              {resolved.kategori}
            </span>
          ) : null}

          {resolved.deskripsi ? (
            <p className={`whitespace-pre-wrap text-sm ${muted}`}>{resolved.deskripsi}</p>
          ) : null}

          <div className="flex flex-col gap-2">
            <h3 className={label}>{t("item.variantsPrice")}</h3>
            {resolved.variants.map((v) => {
              const qty = qtyByVariant[v.id] ?? 0;
              return (
                <div
                  key={v.id}
                  onClick={() => setActiveVariantId(v.id)}
                  className={`flex cursor-pointer items-center justify-between gap-3 rounded-2xl px-4 py-3 transition-colors ${card} ${activeVariantId === v.id ? "ring-2 ring-[#478260]" : ""}`}
                >
                  <div className="min-w-0 flex-1">
                    <p className={`truncate font-medium ${heading}`}>{v.namaVarian}</p>
                    <p className="text-sm font-semibold text-[#24583e]">
                      {formatRupiah(parseHarga(v.harga))}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <IconButton
                      variant="ghost"
                      onClick={() =>
                        void add(
                          {
                            variantId: v.id,
                            itemId: resolved.id,
                            nama: resolved.nama,
                            namaVarian: v.namaVarian,
                            harga: v.harga,
                          },
                          -1,
                        )
                      }
                      disabled={qty === 0}
                      className="disabled:opacity-30"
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
                    <span className={`w-6 text-center font-semibold tabular-nums ${heading}`}>{qty}</span>
                    <IconButton
                      variant="primary"
                      onClick={() =>
                        void add({
                          variantId: v.id,
                          itemId: resolved.id,
                          nama: resolved.nama,
                          namaVarian: v.namaVarian,
                          harga: v.harga,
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

          <div className={`border-t pt-4 ${border}`}>
            {confirmDelete ? (
              <div className="mb-2 flex gap-2">
                <Button
                  variant="ghost"
                  className="flex-1"
                  onClick={() => setConfirmDelete(false)}
                >
                  {t("common.cancel")}
                </Button>
                <Button
                  variant="danger"
                  className="flex-1"
                  onClick={() => void handleDelete()}
                  disabled={deleting}
                >
                  {deleting ? t("item.deleting") : t("item.yesDelete")}
                </Button>
              </div>
            ) : null}
            <Button className="w-full" onClick={handleGoToCart} disabled={count === 0}>
              {t("item.goToCart", { count })}
            </Button>
          </div>
        </div>
      )}
    </Drawer>
  );
}
