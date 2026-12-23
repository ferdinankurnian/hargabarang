import { useMutation } from "lakebed/client";
import { useState } from "preact/hooks";
import { Button } from "../components/ui/Button";
import { Drawer } from "../components/ui/Drawer";
import { lakebed } from "../lib/lakebed";
import { useLocale } from "../lib/locale";
import { useActiveStoreId } from "../lib/store";
import { useThemeColors } from "../lib/theme";

type BookEntry = { id: string; nama: string; nomor: string };

export function BookPage() {
  const storeId = useActiveStoreId();
  const { t } = useLocale();
  const { dark, card, border, input, muted, heading } = useThemeColors();
  const entries = lakebed.useQuery<BookEntry[]>("bookEntries", storeId ? { storeId } : undefined) ?? [];
  const saveEntry = useMutation<[storeId: string, nama: string, nomor: string], string | null>("saveBookEntry");
  const updateEntry = useMutation<[storeId: string, entryId: string, nama: string, nomor: string], boolean>("updateBookEntry");
  const deleteEntry = useMutation<[storeId: string, entryId: string], void>("deleteBookEntry");
  const [nama, setNama] = useState("");
  const [nomor, setNomor] = useState("");
  const [copiedId, setCopiedId] = useState("");
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [search, setSearch] = useState("");
  const filteredEntries = entries.filter((entry) =>
    `${entry.nama} ${entry.nomor}`.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase()),
  );

  async function submit(event: Event) {
    event.preventDefault();
    if (!storeId || !nama.trim() || !nomor.trim()) return;
    setSaving(true);
    try {
      if (editingId) {
        await updateEntry(storeId, editingId, nama, nomor);
        setEditingId("");
      } else {
        await saveEntry(storeId, nama, nomor);
      }
      setNama("");
      setNomor("");
      setFormOpen(false);
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="mx-auto flex w-full max-w-lg flex-col gap-5 px-4 pb-28 pt-6">
      <header className={`rounded-[2rem_2rem_1rem_2rem] px-5 py-5 ${dark ? "bg-[#243b2c]" : "bg-[#dcefe2]"}`}>
        <h1 className={`text-3xl font-bold tracking-tight ${heading}`}>{t("book.title")}</h1>
        <p className={`mt-1 text-sm ${muted}`}>{t("book.subtitle")}</p>
      </header>

      <input
        type="search"
        value={search}
        onInput={(e) => setSearch((e.target as HTMLInputElement).value)}
        placeholder={t("book.searchPlaceholder")}
        aria-label={t("book.searchPlaceholder")}
        className={`rounded-2xl border px-4 py-3 text-base outline-none focus:ring-2 focus:ring-[#478260] ${input}`}
      />

      {filteredEntries.length ? filteredEntries.map((entry) => (
        <article key={entry.id} className={`flex items-center gap-3 rounded-[1.75rem_1.75rem_0.75rem_1.75rem] border p-4 shadow-sm ${card} ${border}`}>
          <div className="min-w-0 flex-1">
            <h2 className={`font-medium ${heading}`}>{entry.nama}</h2>
            <p className={`mt-1 whitespace-pre-wrap break-all text-sm ${muted}`}>{entry.nomor}</p>
          </div>
          <div className="flex shrink-0 flex-col gap-1">
            <Button variant="outline" size="sm" onClick={async () => {
              await navigator.clipboard.writeText(entry.nomor);
              setCopiedId(entry.id);
              window.setTimeout(() => setCopiedId(""), 1600);
            }}>{copiedId === entry.id ? t("common.copied") : t("common.copy")}</Button>
            <Button variant="textTeal" size="sm" onClick={() => { setEditingId(entry.id); setNama(entry.nama); setNomor(entry.nomor); setFormOpen(true); }}>{t("common.edit")}</Button>
            <Button variant="textDanger" size="sm" onClick={() => storeId && void deleteEntry(storeId, entry.id)}>{t("common.delete")}</Button>
          </div>
        </article>
      )) : <p className={`py-8 text-center text-sm ${muted}`}>{entries.length ? t("home.noResults") : t("book.empty")}</p>}

      <button
        type="button"
        onClick={() => { setEditingId(""); setNama(""); setNomor(""); setFormOpen(true); }}
        aria-label={t("book.add")}
        className="fixed bottom-20 right-4 z-30 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#286b50] text-white shadow-lg active:bg-[#1e513b]"
      >
        <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width={2}><path stroke-linecap="round" stroke-linejoin="round" d="M12 5v14M5 12h14" /></svg>
      </button>

      <Drawer open={formOpen} onClose={() => setFormOpen(false)} title={editingId ? t("common.edit") : t("book.add")} size="fit">
        <form onSubmit={(e) => void submit(e)} className="flex flex-col gap-4 px-4 pb-6 pt-2">
          <label className={`flex flex-col gap-1.5 text-sm font-medium ${muted}`}>
            {t("book.name")}
            <input value={nama} onInput={(e) => setNama((e.target as HTMLInputElement).value)} placeholder={t("book.namePlaceholder")} className={`rounded-xl border px-3 py-2.5 text-base outline-none focus:ring-2 focus:ring-[#478260] ${input}`} required />
          </label>
          <label className={`flex flex-col gap-1.5 text-sm font-medium ${muted}`}>
            {t("book.number")}
            <textarea value={nomor} onInput={(e) => setNomor((e.target as HTMLTextAreaElement).value)} placeholder={t("book.numberPlaceholder")} rows={3} className={`resize-y rounded-xl border px-3 py-2.5 text-base outline-none focus:ring-2 focus:ring-[#478260] ${input}`} required />
          </label>
          <Button type="submit" disabled={saving}>{saving ? t("common.saving") : editingId ? t("common.save") : t("book.add")}</Button>
          {editingId ? <Button type="button" variant="ghost" onClick={() => { setFormOpen(false); setEditingId(""); setNama(""); setNomor(""); }}>{t("common.cancel")}</Button> : null}
        </form>
      </Drawer>
    </section>
  );
}
