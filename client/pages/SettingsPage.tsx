import { signOut, useAuth } from "lakebed/client";
import { useEffect, useState } from "preact/hooks";
import { useCachedQuery } from "../lib/lakebed";
import { listOutbox, type OfflineOutboxEntry } from "../lib/offline";
import { useLocale } from "../lib/locale";
import { useActiveStoreId, useStore } from "../lib/store";
import { useThemeColors } from "../lib/theme";
import { StatGrid } from "../components/settings/StatGrid";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { Switch } from "../components/ui/Switch";
import type { Stats } from "../../shared/types";

function maskEmail(email: string) {
  const at = email.indexOf("@");
  if (at <= 0) return "***";
  const user = email.slice(0, at);
  const domain = email.slice(at);
  if (user.length <= 2) return "*" + domain;
  return user[0] + "***" + user[user.length - 1] + domain;
}

export function SettingsPage() {
  const auth = useAuth();
  const storeId = useActiveStoreId();
  const store = useStore(storeId);
  const { dark, toggleTheme, label, heading, muted, border, accent } = useThemeColors();
  const { locale, toggleLocale, t } = useLocale();
  const raw = useCachedQuery<Stats>(
    "stats",
    typeof storeId === "string" ? storeId : undefined,
  );
  const stats = {
    itemCount: raw?.itemCount ?? 0,
    variantCount: raw?.variantCount ?? 0,
    kategoriCount: raw?.kategoriCount ?? 0,
    employeeCount: raw?.employeeCount ?? 0,
  };
  const emailLabel = auth.email ? maskEmail(auth.email) : t("settings.googleLogin");
  const isOwner = store?.role === "owner";
  const [pending, setPending] = useState<OfflineOutboxEntry[]>([]);
  const [online, setOnline] = useState(
    typeof navigator === "undefined" ? true : navigator.onLine,
  );

  useEffect(() => {
    const refresh = () => {
      void listOutbox().then((entries) => {
        setPending(entries.filter((entry) => entry.payload.storeId === storeId));
      });
    };
    const handleOnline = () => {
      setOnline(true);
      refresh();
    };
    const handleOffline = () => setOnline(false);
    refresh();
    window.addEventListener("hargabarang:offline-queue", refresh);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("hargabarang:offline-queue", refresh);
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, [storeId]);

  return (
    <div className="mx-auto flex w-full max-w-lg flex-col gap-5 px-4 py-4 pb-28">
      <header className={`rounded-[2rem_2rem_1rem_2rem] px-5 py-5 ${dark ? "bg-[#243b2c]" : "bg-[#dcefe2]"}`}>
        <h1 className={`text-3xl font-bold tracking-tight ${accent}`}>{t("settings.title")}</h1>
        <p className={`mt-1 text-sm ${muted}`}>{t("settings.subtitle")}</p>
      </header>

      <Card>
        <h2 className={`mb-3 ${label}`}>{t("settings.account")}</h2>
        <div className="flex items-center gap-3">
          {auth.picture ? (
            <img
              src={auth.picture}
              alt=""
              referrerPolicy="no-referrer"
              className={`h-11 w-11 rounded-full border object-cover ${border}`}
            />
          ) : (
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#286b50] text-sm font-semibold text-white">
              {(auth.displayName || "?").slice(0, 1).toUpperCase()}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <p className={`truncate text-sm font-semibold ${heading}`}>
              {auth.displayName || "User"}
            </p>
            <p className={`truncate text-xs ${muted}`}>{emailLabel}</p>
          </div>
        </div>
        <Button
          type="button"
          variant="outline"
          className="mt-4 w-full"
          onClick={() => signOut()}
        >
          {t("settings.signOut")}
        </Button>
      </Card>

      {store ? (
        <Card>
          <h2 className={`mb-1 ${label}`}>{t("settings.store")}</h2>
          <p className={`mb-4 text-lg font-semibold ${heading}`}>{store.name}</p>

          <StatGrid
            items={[
              { label: t("settings.items"), value: String(stats.itemCount) },
              { label: t("settings.categories"), value: String(stats.kategoriCount) },
              { label: t("settings.variants"), value: String(stats.variantCount) },
              { label: t("settings.employees"), value: String(stats.employeeCount) },
            ]}
          />

          {isOwner ? (
            <Button to="/settings/manage" className="mt-4 w-full">
              {t("settings.manageStore")}
            </Button>
          ) : null}
        </Card>
      ) : null}

      {pending.length > 0 ? (
        <Card>
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300">
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width={2}>
                <path stroke-linecap="round" stroke-linejoin="round" d="M12 6v6l4 2m6-2a10 10 0 11-20 0 10 10 0 0120 0z" />
              </svg>
            </div>
            <div className="min-w-0 flex-1">
              <h2 className={`font-semibold ${heading}`}>{t("settings.pendingSync")}</h2>
              <p className={`mt-1 text-sm ${muted}`}>
                {online
                  ? t("settings.pendingSyncSending")
                  : t("settings.pendingSyncOffline")}
              </p>
              <div className={`mt-3 border-t pt-3 ${border}`}>
                <p className={`text-sm ${heading}`}>
                  {t("settings.pendingSyncCount", { count: pending.length })}
                </p>
                <ul className={`mt-2 space-y-1 text-xs ${muted}`}>
                  {pending.slice(0, 3).map((entry) => (
                    <li key={entry.id} className="truncate">
                      • {entry.type === "setStoreQris" ? t("qris.title") : entry.payload.nama}
                    </li>
                  ))}
                  {pending.length > 3 ? (
                    <li>{t("settings.pendingSyncMore", { count: pending.length - 3 })}</li>
                  ) : null}
                </ul>
              </div>
            </div>
          </div>
        </Card>
      ) : null}

      <Card>
        <h2 className={`mb-3 ${label}`}>{t("settings.appearance")}</h2>
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className={`text-sm font-semibold ${heading}`}>{t("settings.darkMode")}</p>
            <p className={`text-xs ${muted}`}>{t("settings.darkModeHint")}</p>
          </div>
          <Switch checked={dark} onChange={toggleTheme} label={t("settings.toggleDarkMode")} />
        </div>

        <div className={`mt-4 border-t pt-4 ${border}`}>
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className={`text-sm font-semibold ${heading}`}>{t("settings.language")}</p>
              <p className={`text-xs ${muted}`}>
                {locale === "id" ? t("settings.langId") : t("settings.langEn")} — {t("settings.languageHint")}
              </p>
            </div>
            <Switch
              checked={locale === "en"}
              onChange={toggleLocale}
              label={t("settings.toggleLanguage")}
            />
          </div>
        </div>
      </Card>
    </div>
  );
}
