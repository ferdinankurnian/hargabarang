import { SignInWithGoogle } from "lakebed/client";
import { useLocale } from "../lib/locale";
import { useThemeColors } from "../lib/theme";

export function LoginPage() {
  const { dark, page, card, muted, accent } = useThemeColors();
  const { t } = useLocale();
  return (
    <main className={`flex min-h-screen items-center justify-center px-6 ${page}`}>
      <section className={`w-full max-w-sm rounded-[2.5rem_2.5rem_1rem_2.5rem] p-8 shadow-[0_16px_48px_rgba(30,70,45,0.11)] ${card}`}>
        <div className="mb-8 text-center">
          <div className="mx-auto mb-5 flex h-16 w-16 rotate-[-5deg] items-center justify-center rounded-[1.4rem_1.4rem_1.4rem_0.5rem] bg-[#286b50] text-white shadow-lg shadow-[#286b50]/20">
            <svg className="h-7 w-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width={1.8}>
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z"
              />
            </svg>
          </div>
          <h1 className={`text-3xl font-bold tracking-tight ${accent}`}>hargabarang</h1>
          <p className={`mt-2 text-sm ${muted}`}>{t("login.subtitle")}</p>
        </div>

        <SignInWithGoogle
          className={`flex w-full items-center justify-center gap-2 rounded-2xl border px-4 py-3.5 text-sm font-semibold shadow-sm transition active:scale-[0.99] ${
            dark
              ? "border-[#3c4b40] bg-[#202a23] text-[#e8f3eb] hover:border-[#637266] hover:bg-[#2a352d]"
              : "border-[#dce8df] bg-white text-[#35483a] hover:border-[#c6d5c9] hover:bg-[#f1f8f2]"
          }`}
        />

        <p className={`mt-6 text-center text-xs leading-relaxed ${muted}`}>{t("login.footer")}</p>
      </section>
    </main>
  );
}
