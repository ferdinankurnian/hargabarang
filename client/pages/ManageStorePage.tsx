import { Link, useNavigate } from "lakebed/client";
import { useEffect, useRef, useState } from "preact/hooks";
import type { Member } from "../../shared/types";
import { MemberDrawer } from "../components/MemberDrawer";
import { Button, IconButton } from "../components/ui/Button";
import { memberLabel } from "../components/settings/StatGrid";
import { compressImage } from "../lib/image";
import { lakebed } from "../lib/lakebed";
import { blobToDataUrl, enqueueStoreQris, getSnapshot, setSnapshot, snapshotKey } from "../lib/offline";
import { useLocale } from "../lib/locale";
import { useActiveStoreId, useStore, useStoreActions } from "../lib/store";
import { useThemeColors } from "../lib/theme";

export function ManageStorePage() {
  const navigate = useNavigate();
  const storeId = useActiveStoreId();
  const store = useStore(storeId);
  const { dark, card, border, muted, heading, label, input, placeholder } = useThemeColors();
  const { t } = useLocale();
  const members =
    lakebed.useQuery<Member[]>(
      "members",
      typeof storeId === "string" ? { storeId } : undefined,
    ) ?? [];

  const {
    renameStore,
    deleteStore,
    setStoreQris,
    rotateInviteCode,
  } = useStoreActions();

  const [renameValue, setRenameValue] = useState("");
  const [renaming, setRenaming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [inviteBusy, setInviteBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [selectedMember, setSelectedMember] = useState<Member | null>(null);
  const [memberDrawerOpen, setMemberDrawerOpen] = useState(false);
  const [qrisUploading, setQrisUploading] = useState(false);
  const [localQris, setLocalQris] = useState("");
  const qrisInputRef = useRef<HTMLInputElement>(null);

  const isOwner = store?.role === "owner";

  useEffect(() => {
    if (!storeId || !store) return;
    if (store.qrisUrl) {
      setLocalQris(store.qrisUrl);
      return;
    }
    void getSnapshot<string>(snapshotKey("qris", storeId)).then((value) => {
      if (value) setLocalQris(value);
    });
  }, [storeId, store?.qrisUrl]);

  if (!isOwner) {
    return (
      <div className="mx-auto flex w-full max-w-lg flex-col gap-4 px-4 py-4 pb-28">
        <Link to="/settings" className="text-sm font-medium text-[#286b50]">{t("manage.backSettings")}</Link>
        <p className={`text-sm ${muted}`}>{t("manage.onlyOwner")}</p>
      </div>
    );
  }

  if (!store || storeId === undefined) {
    return (
      <div className="mx-auto flex w-full max-w-lg flex-col gap-4 px-4 py-8 pb-28">
        <div className={`h-8 w-32 animate-pulse rounded-lg ${placeholder}`} />
        <div className={`h-40 animate-pulse rounded-2xl ${placeholder}`} />
      </div>
    );
  }

  async function handleRename() {
    if (!renameValue.trim()) return;
    setRenaming(true);
    try {
      await renameStore(storeId as string, renameValue.trim());
      setRenameValue("");
    } finally {
      setRenaming(false);
    }
  }

  async function handleDelete() {
    if (!confirm(t("manage.deleteConfirm"))) return;
    setDeleting(true);
    try {
      const res = await deleteStore(storeId as string);
      if (res.ok) navigate("/settings");
    } finally {
      setDeleting(false);
    }
  }

  async function handleRotate() {
    setInviteBusy(true);
    try {
      await rotateInviteCode(storeId as string);
    } finally {
      setInviteBusy(false);
    }
  }

  async function handleCopyInvite() {
    if (!store.inviteCode) return;
    try {
      await navigator.clipboard.writeText(store.inviteCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // ignore
    }
  }

  function openMember(m: Member) {
    if (m.role !== "employee") return;
    setSelectedMember(m);
    setMemberDrawerOpen(true);
  }

  function closeMemberDrawer() {
    setMemberDrawerOpen(false);
    setSelectedMember(null);
  }

  async function handleQrisFile(event: Event) {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file || typeof storeId !== "string") return;
    if (file.size > 8 * 1024 * 1024) return;

    setQrisUploading(true);
    try {
      const compressed = await compressImage(file);
      if (!navigator.onLine) {
        const localUrl = await blobToDataUrl(compressed);
        await setSnapshot(snapshotKey("qris", storeId), localUrl);
        await enqueueStoreQris(storeId, localUrl);
        setLocalQris(localUrl);
        window.dispatchEvent(new Event("hargabarang:offline-queue"));
        return;
      }
      const { createClient } = await import("lakebed/client");
      const client = createClient();
      const { url } = await client.storage.upload(compressed, { public: true });
      await setStoreQris(storeId, url);
      await setSnapshot(snapshotKey("qris", storeId), url);
      setLocalQris(url);
    } finally {
      setQrisUploading(false);
      if (qrisInputRef.current) qrisInputRef.current.value = "";
    }
  }

  function roleLabel(role: string) {
    if (role === "owner") return t("role.owner");
    if (role === "employee") return t("role.employee");
    return role;
  }

  return (
    <div className="mx-auto flex w-full max-w-lg flex-col gap-5 px-4 pb-28 pt-20">
      <div
        className={`fixed inset-x-0 top-0 z-40 mx-auto w-full max-w-lg bg-gradient-to-b px-4 pb-6 pt-4 ${
          dark ? "from-zinc-950 via-zinc-950/90 to-transparent" : "from-zinc-50 via-zinc-50/90 to-transparent"
        }`}
      >
        <div className="flex items-center gap-3">
          <IconButton variant="outline" to="/settings" className="h-10 w-10" aria-label={t("common.back")}>
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width={2}>
              <path stroke-linecap="round" stroke-linejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
          </IconButton>
          <h1 className="text-2xl font-bold tracking-tight">{t("manage.title")}</h1>
        </div>
      </div>

      <section className={`rounded-2xl p-4 ${card}`}>
        <h2 className={`mb-3 ${label}`}>{t("settings.store")}</h2>
        <div className="mb-4 flex flex-col gap-2">
          <label className={`text-xs font-medium ${muted}`}>{t("manage.rename")}</label>
          <div className="flex gap-2">
            <input
              value={renameValue}
              onInput={(e) => setRenameValue((e.target as HTMLInputElement).value)}
              placeholder={store.name}
              className={`min-w-0 flex-1 rounded-xl border px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[#478260] ${input}`}
            />
            <Button
              size="sm"
              className="px-3"
              onClick={() => void handleRename()}
              disabled={renaming || !renameValue.trim()}
            >
              {t("common.save")}
            </Button>
          </div>
        </div>
        <Button
          variant="dangerOutline"
          className="w-full"
          onClick={() => void handleDelete()}
          disabled={deleting}
        >
          {deleting ? t("manage.deleting") : t("manage.deleteStore")}
        </Button>
      </section>

      <section className={`rounded-2xl p-4 ${card}`}>
        <h2 className={`mb-3 ${label}`}>{t("qris.title")}</h2>
        <div className="flex flex-col items-center gap-3">
          {localQris ? (
            <div className="rounded-2xl bg-white p-2">
              <img
                src={localQris}
                alt="QRIS"
                className="h-28 w-28 rounded-xl object-contain"
              />
            </div>
          ) : (
            <div className={`flex h-32 w-32 items-center justify-center rounded-2xl border border-dashed text-xs ${border} ${muted}`}>
              {t("qris.none")}
            </div>
          )}
          <input
            ref={qrisInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => void handleQrisFile(e)}
          />
          <Button
            variant="outline"
            className="w-full py-2.5"
            onClick={() => qrisInputRef.current?.click()}
            disabled={qrisUploading}
          >
            {qrisUploading
              ? t("common.uploading")
              : localQris
                ? t("qris.change")
                : t("qris.upload")}
          </Button>
          {localQris ? (
            <Button
              variant="textDanger"
              onClick={() => void setStoreQris(storeId as string, "")}
            >
              {t("qris.remove")}
            </Button>
          ) : null}
        </div>
      </section>

      <section className={`rounded-2xl p-4 ${card}`}>
        <h2 className={`mb-3 ${label}`}>{t("settings.employees")}</h2>

        <div className={`mb-4 rounded-xl p-3 ${dark ? "bg-zinc-800" : "bg-zinc-50"}`}>
          <p className={`mb-1 text-xs font-medium ${muted}`}>{t("manage.inviteCode")}</p>
          <div className="flex items-center gap-2">
            <code className={`flex-1 text-lg font-bold tracking-widest ${heading}`}>
              {store.inviteCode || "——"}
            </code>
            <Button
              variant="outline"
              size="xs"
              onClick={() => void handleCopyInvite()}
            >
              {copied ? t("common.copied") : t("common.copy")}
            </Button>
            <Button
              variant="outline"
              size="xs"
              onClick={() => void handleRotate()}
              disabled={inviteBusy}
            >
              {t("manage.rotate")}
            </Button>
          </div>
        </div>

        <p className={`mb-2 text-xs font-medium ${muted}`}>
          {t("manage.members", { count: members.length })}
        </p>
        <div className="flex flex-col gap-2">
          {members.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => openMember(m)}
              disabled={m.role !== "employee"}
              className={`flex items-center justify-between rounded-xl px-3 py-2.5 text-left ${
                m.role === "employee"
                  ? dark
                    ? `border ${border} bg-zinc-900 active:bg-zinc-800`
                    : "border border-zinc-200 bg-white active:bg-zinc-50"
                  : dark
                    ? "bg-zinc-800"
                    : "bg-zinc-50"
              }`}
            >
              <div className="min-w-0">
                <p className={`truncate text-sm font-medium ${heading}`}>
                  {memberLabel(m, t("role.owner"))}
                </p>
                <p className={`text-xs ${muted}`}>{roleLabel(m.role)}</p>
              </div>
              {m.role === "employee" ? (
                <svg
                  className={`h-4 w-4 shrink-0 ${muted}`}
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  stroke-width={2}
                >
                  <path stroke-linecap="round" stroke-linejoin="round" d="M9 5l7 7-7 7" />
                </svg>
              ) : null}
            </button>
          ))}
        </div>
      </section>

      <MemberDrawer
        member={selectedMember}
        open={memberDrawerOpen}
        onClose={closeMemberDrawer}
        storeId={storeId as string}
      />
    </div>
  );
}
