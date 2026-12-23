import { useState } from "preact/hooks";
import { useLocale } from "../lib/locale";
import {
  useActiveStoreId,
  useMyStores,
  useStoreActions,
  useStoreSwitcherDrawer,
} from "../lib/store";
import { useThemeColors } from "../lib/theme";
import { Drawer } from "./ui/Drawer";
import { Button } from "./ui/Button";

export function StoreSwitcherDrawer() {
  const storeId = useActiveStoreId();
  const myStores = useMyStores() ?? [];
  const { setActiveStore, createStore, joinStore } = useStoreActions();
  const { storeSwitcherOpen, closeStoreSwitcher } = useStoreSwitcherDrawer();
  const { dark, border, muted, heading, input } = useThemeColors();
  const { t } = useLocale();
  const [showJoin, setShowJoin] = useState(false);
  const [showCreate, setShowCreate] = useState(false);
  const [joinCode, setJoinCode] = useState("");
  const [createName, setCreateName] = useState("");
  const [actionError, setActionError] = useState("");
  const [actionBusy, setActionBusy] = useState(false);

  const canOwnMore = !myStores.some((s) => s.role === "owner");
  const canJoinMore = !myStores.some((s) => s.role === "employee");

  function resetForms() {
    setShowJoin(false);
    setShowCreate(false);
    setJoinCode("");
    setCreateName("");
    setActionError("");
  }

  async function handleSelectStore(targetStoreId: string) {
    if (targetStoreId === storeId) {
      closeStoreSwitcher();
      return;
    }
    await setActiveStore(targetStoreId);
    closeStoreSwitcher();
  }

  async function handleJoin(e: Event) {
    e.preventDefault();
    setActionError("");
    setActionBusy(true);
    try {
      const res = await joinStore(joinCode.trim());
      if (!res.ok) {
        setActionError(res.error || t("common.failed"));
      } else {
        setShowJoin(false);
        setJoinCode("");
        if (res.storeId) await setActiveStore(res.storeId);
        closeStoreSwitcher();
      }
    } catch (err) {
      setActionError(err instanceof Error ? err.message : t("common.failed"));
    } finally {
      setActionBusy(false);
    }
  }

  async function handleCreate(e: Event) {
    e.preventDefault();
    setActionError("");
    setActionBusy(true);
    try {
      const res = await createStore(createName.trim());
      if (!res.ok) {
        setActionError(res.error || t("common.failed"));
      } else {
        setShowCreate(false);
        setCreateName("");
        closeStoreSwitcher();
      }
    } catch (err) {
      setActionError(err instanceof Error ? err.message : t("common.failed"));
    } finally {
      setActionBusy(false);
    }
  }

  function roleLabel(role: string) {
    if (role === "owner") return t("role.owner");
    if (role === "employee") return t("role.employee");
    return role;
  }

  return (
    <Drawer
      open={storeSwitcherOpen}
      onClose={closeStoreSwitcher}
      onClosed={resetForms}
      title={t("store.switch")}
      ariaLabel={t("store.switch")}
      size="fit"
      contentClassName="flex flex-col gap-2 pb-6"
    >
      {myStores.map((s) => (
        <button
          key={s.storeId}
          type="button"
          onClick={() => void handleSelectStore(s.storeId)}
          className={`flex items-center justify-between rounded-xl border px-3 py-3 text-left ${
            s.storeId === storeId
              ? dark
                ? "border-[#478260] bg-[#233a2b]"
                : "border-[#478260] bg-[#e8f3eb]"
              : dark
                ? `${border} bg-zinc-900 active:bg-zinc-800`
                : "border-zinc-200 bg-white active:bg-zinc-50"
          }`}
        >
          <div>
            <p className={`text-sm font-medium ${heading}`}>{s.name}</p>
            <p className={`text-xs ${muted}`}>{roleLabel(s.role)}</p>
          </div>
          {s.storeId === storeId ? (
            <span className="text-xs font-medium text-[#286b50]">{t("common.active")}</span>
          ) : (
            <svg
              className={`h-4 w-4 ${muted}`}
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              stroke-width={2}
            >
              <path stroke-linecap="round" stroke-linejoin="round" d="M9 5l7 7-7 7" />
            </svg>
          )}
        </button>
      ))}

      {(canOwnMore || canJoinMore) && (
        <div className={`mt-2 flex flex-col gap-2 border-t pt-3 ${border}`}>
          {canOwnMore ? (
            <button
              type="button"
              onClick={() => {
                setShowCreate(true);
                setShowJoin(false);
                setActionError("");
              }}
              className="text-sm font-medium text-[#286b50]"
            >
              {t("store.createYours")}
            </button>
          ) : null}
          {canJoinMore ? (
            <button
              type="button"
              onClick={() => {
                setShowJoin(true);
                setShowCreate(false);
                setActionError("");
              }}
              className="text-sm font-medium text-[#286b50]"
            >
              {t("store.joinAsEmployee")}
            </button>
          ) : null}
        </div>
      )}

      {showCreate ? (
        <form onSubmit={(e) => void handleCreate(e)} className="mt-2 flex flex-col gap-2">
          <input
            value={createName}
            onInput={(e) => setCreateName((e.target as HTMLInputElement).value)}
            placeholder={t("store.namePlaceholder")}
            className={`rounded-xl border px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[#478260] ${input}`}
          />
          {actionError ? <p className="text-xs text-red-600">{actionError}</p> : null}
          <div className="flex gap-2">
            <Button type="submit" size="sm" className="flex-1" disabled={actionBusy}>
              {t("common.create")}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="flex-1"
              onClick={() => setShowCreate(false)}
            >
              {t("common.cancel")}
            </Button>
          </div>
        </form>
      ) : null}

      {showJoin ? (
        <form onSubmit={(e) => void handleJoin(e)} className="mt-2 flex flex-col gap-2">
          <input
            value={joinCode}
            onInput={(e) => setJoinCode((e.target as HTMLInputElement).value.toUpperCase())}
            placeholder={t("store.invitePlaceholder")}
            maxLength={6}
            className={`rounded-xl border px-3 py-2 text-center text-sm font-semibold tracking-widest outline-none focus:ring-2 focus:ring-[#478260] ${input}`}
          />
          {actionError ? <p className="text-xs text-red-600">{actionError}</p> : null}
          <div className="flex gap-2">
            <Button type="submit" size="sm" className="flex-1" disabled={actionBusy}>
              {t("common.join")}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="flex-1"
              onClick={() => setShowJoin(false)}
            >
              {t("common.cancel")}
            </Button>
          </div>
        </form>
      ) : null}
    </Drawer>
  );
}
