import { Link, useMutation, useNavigate, useParams } from "lakebed/client";
import { useState } from "preact/hooks";
import type { ItemWithVariants } from "../../shared/types";
import { Button, IconButton } from "../components/ui/Button";
import { ItemMediaCarousel } from "../components/ItemMediaCarousel";
import { useCart } from "../lib/cart";
import { formatRupiah, parseHarga } from "../lib/format";
import { lakebed } from "../lib/lakebed";
import { useLocale } from "../lib/locale";
import { useActiveStoreId, useStore } from "../lib/store";
import { useThemeColors } from "../lib/theme";

export function ItemDetailPage() {
  const params = useParams<{ id: string }>();
  const itemId = params.id;
  const storeId = useActiveStoreId();
  const store = useStore(storeId);
  const canEdit = store?.canEditItems ?? false;
  const { card, border, muted, heading, placeholder, label } = useThemeColors();
  const { t } = useLocale();
  const item = lakebed.useQuery<ItemWithVariants | null>(
    "item",
    typeof storeId === "string" ? { itemId, storeId } : undefined,
  );
  const deleteItem = useMutation<[storeId: string, itemId: string], void>(
    "deleteItem",
  );
  const navigate = useNavigate();
  const { qtyByVariant, add } = useCart();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [activeVariantId, setActiveVariantId] = useState<string | null>(null);

  if (item === undefined) {
    return (
      <div className="mx-auto flex w-full max-w-lg flex-col gap-4 px-4 py-8">
        <div className={`aspect-square animate-pulse rounded-2xl ${placeholder}`} />
        <div className={`h-6 w-2/3 animate-pulse rounded ${placeholder}`} />
      </div>
    );
  }

  if (!item) {
    return (
      <div className="mx-auto flex w-full max-w-lg flex-col items-center gap-3 px-4 py-16 text-center">
        <p className={muted}>{t("item.notFound")}</p>
        <Link to="/" className="text-sm font-medium text-[#286b50]">
          {t("common.back")}
        </Link>
      </div>
    );
  }

  async function handleDelete() {
    if (!storeId) return;
    setDeleting(true);
    try {
      await deleteItem(storeId, item!.id);
      navigate("/");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-lg flex-col gap-4 px-4 pb-28 pt-4">
      <div className="relative flex h-10 items-center justify-center">
        <IconButton
          variant="outline"
          to="/"
          className="absolute left-0 h-10 w-10 shrink-0"
          aria-label={t("common.back")}
        >
          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width={2}>
            <path stroke-linecap="round" stroke-linejoin="round" d="M15 19l-7-7 7-7" />
          </svg>
        </IconButton>
        <h1 className={`max-w-[60%] truncate text-center text-lg font-semibold ${heading}`}>{item.nama}</h1>
        {canEdit ? (
          <IconButton
            variant="outline"
            to={`/item/${item.id}/edit`}
            className="absolute right-0 h-10 w-10 shrink-0"
            aria-label={t("common.edit")}
          >
            <svg className="h-[18px] w-[18px]" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width={2}>
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                d="M15.232 5.232l3.536 3.536M9 13l6.586-6.586a2 2 0 112.828 2.828L11.828 15.828a2 2 0 01-.707.464l-4.121 1.03 1.03-4.121a2 2 0 01.464-.707z"
              />
            </svg>
          </IconButton>
        ) : null}
      </div>

      <ItemMediaCarousel item={item} activeVariantId={activeVariantId} onVariantChange={setActiveVariantId} />

      {item.kategori ? (
        <span className="inline-flex self-start rounded-full bg-[#e8f3eb] px-3 py-1 text-sm text-[#24583e]">
          {item.kategori}
        </span>
      ) : null}

      {item.deskripsi ? (
        <p className={`whitespace-pre-wrap text-sm ${muted}`}>{item.deskripsi}</p>
      ) : null}


      <div className="flex flex-col gap-2">
        <h2 className={label}>{t("item.variantsPrice")}</h2>
        {(item.variants ?? []).map((v) => {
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
                        itemId: item.id,
                        nama: item.nama,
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
                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width={2}>
                    <path stroke-linecap="round" stroke-linejoin="round" d="M20 12H4" />
                  </svg>
                </IconButton>
                <span className={`w-6 text-center font-semibold tabular-nums ${heading}`}>{qty}</span>
                <IconButton
                  variant="primary"
                  onClick={() =>
                    void add({
                      variantId: v.id,
                      itemId: item.id,
                      nama: item.nama,
                      namaVarian: v.namaVarian,
                      harga: v.harga,
                    })
                  }
                  aria-label={t("item.increaseQty")}
                >
                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width={2}>
                    <path stroke-linecap="round" stroke-linejoin="round" d="M12 5v14M5 12h14" />
                  </svg>
                </IconButton>
              </div>
            </div>
          );
        })}
      </div>

      {canEdit ? (
        <div className={`border-t pt-4 ${border}`}>
          {!confirmDelete ? (
            <Button
              variant="dangerOutline"
              className="w-full"
              onClick={() => setConfirmDelete(true)}
            >
              {t("item.delete")}
            </Button>
          ) : (
            <div className="flex gap-2">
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
          )}
        </div>
      ) : null}
    </div>
  );
}
