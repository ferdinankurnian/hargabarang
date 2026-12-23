import { useState } from "preact/hooks";
import { Button } from "../components/ui/Button";
import { useLocale } from "../lib/locale";
import { useStoreActions } from "../lib/store";
import { useThemeColors } from "../lib/theme";

export function OnboardingPage() {
  const { createStore, joinStore } = useStoreActions();
  const { page, card, muted, accent, input } = useThemeColors();
  const { t } = useLocale();
  const [mode, setMode] = useState<"choose" | "create" | "join">("choose");
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function onCreate(e: Event) {
    e.preventDefault();
    setError("");
    if (!name.trim()) {
      setError(t("onboarding.errorNameRequired"));
      return;
    }
    setBusy(true);
    try {
      const res = await createStore(name.trim());
      if (!res.ok) {
        setError(
          res.error === "already owns a store"
            ? t("onboarding.errorAlreadyOwns")
            : res.error || t("common.failed"),
        );
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : t("common.failed"));
    } finally {
      setBusy(false);
    }
  }

  async function onJoin(e: Event) {
    e.preventDefault();
    setError("");
    if (!code.trim()) {
      setError(t("onboarding.errorCodeRequired"));
      return;
    }
    setBusy(true);
    try {
      const res = await joinStore(code.trim());
      if (!res.ok) {
        const map: Record<string, string> = {
          "invalid code": t("onboarding.errorInvalidCode"),
          "already member": t("onboarding.errorAlreadyMember"),
          "already employee elsewhere": t("onboarding.errorAlreadyEmployee"),
        };
        setError(map[res.error || ""] || res.error || t("common.failed"));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : t("common.failed"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className={`flex min-h-screen items-center justify-center px-6 ${page}`}>
      <section className={`w-full max-w-sm rounded-[2.5rem_2.5rem_1rem_2.5rem] p-8 shadow-[0_16px_48px_rgba(30,70,45,0.11)] ${card}`}>
        <div className="mb-6 text-center">
          <div className="mx-auto mb-5 flex h-16 w-16 rotate-[-5deg] items-center justify-center rounded-[1.4rem_1.4rem_1.4rem_0.5rem] bg-[#286b50] text-white shadow-lg shadow-[#286b50]/20">
            <svg className="h-7 w-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width={1.8}>
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"
              />
            </svg>
          </div>
          <h1 className={`text-2xl font-bold tracking-tight ${accent}`}>{t("onboarding.title")}</h1>
          <p className={`mt-2 text-sm ${muted}`}>{t("onboarding.subtitle")}</p>
        </div>

        {mode === "choose" ? (
          <div className="flex flex-col gap-3">
            <Button
              size="lg"
              className="w-full"
              onClick={() => {
                setMode("create");
                setError("");
              }}
            >
              {t("onboarding.createStore")}
            </Button>
            <Button
              variant="outline"
              size="lg"
              className="w-full"
              onClick={() => {
                setMode("join");
                setError("");
              }}
            >
              {t("onboarding.joinWithCode")}
            </Button>
          </div>
        ) : null}

        {mode === "create" ? (
          <form onSubmit={(e) => void onCreate(e)} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="store-name" className={`text-sm font-medium ${muted}`}>
                {t("onboarding.storeName")}
              </label>
              <input
                id="store-name"
                value={name}
                onInput={(e) => setName((e.target as HTMLInputElement).value)}
                className={`rounded-2xl border px-4 py-3 text-base outline-none ring-[#478260] focus:ring-2 ${input}`}
                placeholder={t("onboarding.storeNamePlaceholder")}
                autoFocus
              />
            </div>
            {error ? <p className="text-sm text-red-600">{error}</p> : null}
            <Button type="submit" size="lg" className="w-full" disabled={busy}>
              {busy ? t("onboarding.creating") : t("onboarding.createStore")}
            </Button>
            <button
              type="button"
              onClick={() => {
                setMode("choose");
                setError("");
              }}
              className={`text-sm ${muted}`}
            >
              {t("common.back")}
            </button>
          </form>
        ) : null}

        {mode === "join" ? (
          <form onSubmit={(e) => void onJoin(e)} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="invite-code" className={`text-sm font-medium ${muted}`}>
                {t("onboarding.inviteCode")}
              </label>
              <input
                id="invite-code"
                value={code}
                onInput={(e) => setCode((e.target as HTMLInputElement).value.toUpperCase())}
                className={`rounded-2xl border px-4 py-3 text-center text-lg font-semibold tracking-widest outline-none ring-[#478260] focus:ring-2 ${input}`}
                placeholder="ABC123"
                maxLength={6}
                autoFocus
              />
            </div>
            {error ? <p className="text-sm text-red-600">{error}</p> : null}
            <Button type="submit" size="lg" className="w-full" disabled={busy}>
              {busy ? t("onboarding.joining") : t("onboarding.joinStore")}
            </Button>
            <button
              type="button"
              onClick={() => {
                setMode("choose");
                setError("");
              }}
              className={`text-sm ${muted}`}
            >
              {t("common.back")}
            </button>
          </form>
        ) : null}
      </section>
    </main>
  );
}
