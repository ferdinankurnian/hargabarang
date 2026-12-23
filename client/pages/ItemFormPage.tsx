import { Link, useMutation, useNavigate, useParams } from "lakebed/client";
import { useEffect, useState } from "preact/hooks";
import type { ItemWithVariants } from "../../shared/types";
import { PhotoUpload } from "../components/PhotoUpload";
import { Button, IconButton } from "../components/ui/Button";
import { formatHargaInput } from "../lib/format";
import { lakebed } from "../lib/lakebed";
import { enqueueItemCreate } from "../lib/offline";
import { openItemDetail } from "../lib/itemDetail";
import { useLocale } from "../lib/locale";
import { useActiveStoreId, useStore } from "../lib/store";
import { useThemeColors } from "../lib/theme";

type VariantInput = {
  key: string;
  id?: string;
  namaVarian: string;
  harga: string;
  foto: string;
};

function makeKey() {
  return Math.random().toString(36).slice(2);
}

export function ItemFormPage() {
  const params = useParams<{ id?: string }>();
  const editId = params.id;
  const storeId = useActiveStoreId();
  const store = useStore(storeId);
  const { dark, muted, input, card, border, placeholder } = useThemeColors();
  const { t } = useLocale();
  const existing = lakebed.useQuery<ItemWithVariants | null>(
    "item",
    editId && typeof storeId === "string" ? { itemId: editId, storeId } : undefined,
  );
  const saveItem = useMutation<
    [
      storeId: string,
      itemId: string | null,
      nama: string,
      deskripsi: string,
      kategori: string,
      foto: string,
      variants: { id?: string; namaVarian: string; harga: string; foto: string }[],
    ],
    string | null
  >("saveItem");
  const navigate = useNavigate();

  const [nama, setNama] = useState("");
  const [deskripsi, setDeskripsi] = useState("");
  const [kategori, setKategori] = useState("");
  const [foto, setFoto] = useState("");
  const [variants, setVariants] = useState<VariantInput[]>([
    { key: makeKey(), namaVarian: "Default", harga: "", foto: "" },
  ]);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [hydrated, setHydrated] = useState(!editId);

  const canEdit = store?.canEditItems ?? false;

  useEffect(() => {
    if (!editId) return;
    if (existing === undefined) return;
    if (!existing) {
      setHydrated(true);
      return;
    }
    setNama(existing.nama);
    setDeskripsi(existing.deskripsi);
    setKategori(existing.kategori);
    setFoto(existing.foto ?? "");
    const existingVariants = existing.variants ?? [];
    setVariants(
      existingVariants.length
        ? existingVariants.map((v) => ({
            key: v.id,
            id: v.id,
            namaVarian: v.namaVarian,
            harga: formatHargaInput(v.harga),
            foto: v.foto ?? "",
          }))
        : [{ key: makeKey(), namaVarian: "Default", harga: "", foto: "" }],
    );
    setHydrated(true);
  }, [editId, existing]);

  function updateVariant(key: string, field: "namaVarian" | "harga", value: string) {
    setVariants((prev) =>
      prev.map((v) => (v.key === key ? { ...v, [field]: value } : v)),
    );
  }

  function addVariant() {
    setVariants((prev) => [...prev, { key: makeKey(), namaVarian: "", harga: "", foto: "" }]);
  }

  function removeVariant(key: string) {
    setVariants((prev) => (prev.length <= 1 ? prev : prev.filter((v) => v.key !== key)));
  }

  async function onSubmit(event: Event) {
    event.preventDefault();
    setError("");

    if (!storeId) {
      setError(t("item.errorNoStore"));
      return;
    }
    if (!canEdit) {
      setError(t("item.noPermissionEdit"));
      return;
    }
    if (!nama.trim()) {
      setError(t("item.errorNameRequired"));
      return;
    }

    const defaultName = t("item.defaultVariant");
    const parsedVariants = variants
      .map((v) => ({
        id: v.id,
        namaVarian: v.namaVarian.trim() || defaultName,
        harga: String(Number(v.harga.replace(/[^0-9]/g, "")) || 0),
        foto: v.foto,
      }))
      .filter((v) => v.namaVarian);

    if (parsedVariants.length === 0) {
      setError(t("item.errorVariantRequired"));
      return;
    }

    const offlinePayload = {
      storeId,
      nama: nama.trim(),
      deskripsi: deskripsi.trim(),
      kategori: kategori.trim(),
      foto,
      variants: parsedVariants.map(({ namaVarian, harga, foto: variantFoto }) => ({
        namaVarian,
        harga,
        foto: variantFoto,
      })),
    };

    if (!editId && typeof navigator !== "undefined" && !navigator.onLine) {
      await enqueueItemCreate(offlinePayload);
      window.dispatchEvent(new Event("hargabarang:offline-queue"));
      navigate("/");
      return;
    }

    setSaving(true);
    try {
      const id = await saveItem(
        storeId,
        editId ?? null,
        nama.trim(),
        deskripsi.trim(),
        kategori.trim(),
        foto,
        parsedVariants,
      );
      if (!id) {
        setError(t("item.errorSaveFailed"));
        return;
      }
      navigate("/");
      openItemDetail(id);
    } catch (err) {
      if (!editId && typeof navigator !== "undefined" && !navigator.onLine) {
        await enqueueItemCreate(offlinePayload);
        window.dispatchEvent(new Event("hargabarang:offline-queue"));
        navigate("/");
        return;
      }
      setError(err instanceof Error ? err.message : t("item.errorSaveFailed"));
    } finally {
      setSaving(false);
    }
  }

  if (!canEdit && !editId) {
    return (
      <div className="mx-auto flex w-full max-w-lg flex-col items-center gap-3 px-4 py-16 text-center">
        <p className={muted}>{t("item.noPermissionAdd")}</p>
        <Link to="/" className="text-sm font-medium text-[#286b50]">
          {t("common.back")}
        </Link>
      </div>
    );
  }

  if (editId && !hydrated) {
    return (
      <div className="mx-auto w-full max-w-lg px-4 py-8">
        <div className={`h-8 w-40 animate-pulse rounded ${placeholder}`} />
        <div className={`mt-4 aspect-square animate-pulse rounded-2xl ${placeholder}`} />
      </div>
    );
  }

  if (editId && existing === null) {
    return (
      <div className="mx-auto flex w-full max-w-lg flex-col items-center gap-3 px-4 py-16 text-center">
        <p className={muted}>{t("item.notFound")}</p>
        <Link to="/" className="text-sm font-medium text-[#286b50]">
          {t("common.back")}
        </Link>
      </div>
    );
  }

  if (editId && !canEdit) {
    return (
      <div className="mx-auto flex w-full max-w-lg flex-col items-center gap-3 px-4 py-16 text-center">
        <p className={muted}>{t("item.noPermissionEdit")}</p>
        <Link to="/" className="text-sm font-medium text-[#286b50]">
          {t("common.back")}
        </Link>
      </div>
    );
  }

  return (
    <form
      onSubmit={(e) => void onSubmit(e)}
      className="mx-auto flex w-full max-w-lg flex-col gap-5 px-4 pb-28 pt-20"
    >
      <div
        className={`fixed inset-x-0 top-0 z-40 mx-auto w-full max-w-lg bg-gradient-to-b px-4 pb-6 pt-4 ${
          dark ? "from-zinc-950 via-zinc-950/90 to-transparent" : "from-zinc-50 via-zinc-50/90 to-transparent"
        }`}
      >
        <div className="flex items-center gap-3">
          {editId ? (
            <IconButton
              variant="outline"
              to="/"
              className="h-10 w-10"
              aria-label={t("common.back")}
            >
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width={2}>
                <path stroke-linecap="round" stroke-linejoin="round" d="M15 19l-7-7 7-7" />
              </svg>
            </IconButton>
          ) : null}
          <h1 className="text-lg font-semibold">{editId ? t("item.edit") : t("item.add")}</h1>
        </div>
      </div>

      <PhotoUpload currentUrl={foto} onUpload={setFoto} onError={setError} />

      <div className="flex flex-col gap-1.5">
        <label htmlFor="nama" className={`text-sm font-medium ${muted}`}>
          {t("item.name")}
        </label>
        <input
          id="nama"
          value={nama}
          onInput={(e) => setNama((e.target as HTMLInputElement).value)}
          className={`rounded-2xl border px-4 py-3 text-base outline-none ring-[#478260] focus:ring-2 ${input}`}
          placeholder={t("item.namePlaceholder")}
          required
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="kategori" className={`text-sm font-medium ${muted}`}>
          {t("item.category")}
        </label>
        <input
          id="kategori"
          value={kategori}
          onInput={(e) => setKategori((e.target as HTMLInputElement).value)}
          className={`rounded-2xl border px-4 py-3 text-base outline-none ring-[#478260] focus:ring-2 ${input}`}
          placeholder={t("item.categoryPlaceholder")}
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="deskripsi" className={`text-sm font-medium ${muted}`}>
          {t("item.description")}
        </label>
        <textarea
          id="deskripsi"
          value={deskripsi}
          onInput={(e) => setDeskripsi((e.target as HTMLTextAreaElement).value)}
          rows={3}
          className={`resize-none rounded-2xl border px-4 py-3 text-base outline-none ring-[#478260] focus:ring-2 ${input}`}
          placeholder={t("item.descriptionPlaceholder")}
        />
      </div>


      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <span className={`text-sm font-medium ${muted}`}>{t("item.variantsPrice")}</span>
          <Button
            variant="textTeal"
            size="sm"
            className="px-0"
            onClick={addVariant}
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width={2}>
              <path stroke-linecap="round" stroke-linejoin="round" d="M12 5v14M5 12h14" />
            </svg>
            {t("item.variant")}
          </Button>
        </div>

        {variants.map((v) => (
          <div key={v.key} className={`flex flex-col gap-3 rounded-2xl p-3 ${card}`}>
            <div className="flex gap-2">
              <input
                value={v.namaVarian}
                onInput={(e) =>
                  updateVariant(v.key, "namaVarian", (e.target as HTMLInputElement).value)
                }
                placeholder={t("item.variantNamePlaceholder")}
                className={`flex-1 rounded-xl border px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[#478260] ${border} ${
                  dark ? "bg-zinc-900 text-zinc-50" : "bg-white text-zinc-900"
                }`}
              />
              {variants.length > 1 ? (
                <IconButton
                  variant="ghost"
                  className="h-10 rounded-xl px-3 text-red-500"
                  onClick={() => removeVariant(v.key)}
                  aria-label={t("item.removeVariant")}
                >
                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width={2}>
                    <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </IconButton>
              ) : null}
            </div>
            <div className="relative">
              <span className={`absolute left-3 top-1/2 -translate-y-1/2 text-sm ${muted}`}>Rp</span>
              <input
                type="text"
                inputMode="numeric"
                value={v.harga}
                onInput={(e) =>
                  updateVariant(
                    v.key,
                    "harga",
                    formatHargaInput((e.target as HTMLInputElement).value),
                  )
                }
                placeholder="0"
                className={`w-full rounded-xl border py-2 pl-10 pr-3 text-sm outline-none focus:ring-2 focus:ring-[#478260] ${border} ${
                  dark ? "bg-zinc-900 text-zinc-50" : "bg-white text-zinc-900"
                }`}
              />
            </div>
            <PhotoUpload
              currentUrl={v.foto}
              onUpload={(foto) => setVariants((prev) => prev.map((item) => item.key === v.key ? { ...item, foto } : item))}
              onError={setError}
              label=""
              emptyLabel={t("item.variantPhoto")}
              previewClassName="aspect-[4/3]"
              className="gap-1"
            />
          </div>
        ))}
      </div>

      {error ? <p className="text-sm text-red-600">{error}</p> : null}

      <Button type="submit" size="lg" className="mt-2" disabled={saving}>
        {saving ? t("common.saving") : t("common.save")}
      </Button>
    </form>
  );
}
