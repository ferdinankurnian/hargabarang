import { useTheme } from "../../lib/theme";

export function LoadingScreen({ label = "Loading..." }: { label?: string }) {
  const { theme } = useTheme();
  const dark = theme === "dark";
  return (
    <main
      className={`flex min-h-screen flex-col items-center justify-center gap-4 ${
        dark ? "bg-[#151b16]" : "bg-[#f6faf6]"
      }`}
    >
      <div
        className={`h-9 w-9 animate-spin rounded-full border-2 border-t-[#478260] ${
          dark ? "border-[#3c4b40]" : "border-[#dce8df]"
        }`}
        aria-hidden="true"
      />
      <p className={`text-sm ${dark ? "text-zinc-500" : "text-zinc-400"}`}>{label}</p>
    </main>
  );
}
