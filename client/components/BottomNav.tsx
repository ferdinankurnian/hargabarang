import { Link, useLocation } from "lakebed/client";
import { useLocale } from "../lib/locale";
import { useActiveStoreId, useStore } from "../lib/store";
import { useTheme } from "../lib/theme";

type NavItem = {
  path: string;
  label: string;
  icon: "search" | "plus" | "settings" | "chart" | "book";
};

function Icon({ name, active }: { name: NavItem["icon"]; active: boolean }) {
  const stroke = active ? 2.5 : 2;
  if (name === "search") {
    return (
      <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width={stroke}>
        <path stroke-linecap="round" stroke-linejoin="round" d="M21 21l-4.35-4.35M11 18a7 7 0 100-14 7 7 0 000 14z" />
      </svg>
    );
  }
  if (name === "plus") {
    return (
      <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width={stroke}>
        <path stroke-linecap="round" stroke-linejoin="round" d="M12 5v14M5 12h14" />
      </svg>
    );
  }
  if (name === "chart") {
    return <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width={stroke}><path stroke-linecap="round" stroke-linejoin="round" d="M3 3v18h18M7 14l4-4 4 4 6-7" /></svg>;
  }
  if (name === "book") {
    return <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width={stroke}><path stroke-linecap="round" stroke-linejoin="round" d="M4 5.75A2.75 2.75 0 016.75 3H20v17H6.75A2.75 2.75 0 014 17.25V5.75zM4 17.5A2.5 2.5 0 016.5 15H20M8 7h8M8 10h8" /></svg>;
  }
  return (
    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width={stroke}>
      <path
        stroke-linecap="round"
        stroke-linejoin="round"
        d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"
      />
      <path stroke-linecap="round" stroke-linejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
    </svg>
  );
}

export function BottomNav() {
  const location = useLocation();
  const storeId = useActiveStoreId();
  const store = useStore(storeId);
  const canEdit = store?.canEditItems ?? false;
  const { theme } = useTheme();
  const dark = theme === "dark";
  const { t } = useLocale();

  const navItems: NavItem[] = [
    { path: "/", label: t("nav.search"), icon: "search" },
    { path: "/book", label: t("nav.book"), icon: "book" },
    { path: "/statistik", label: "Statistik", icon: "chart" },
    ...(canEdit ? [{ path: "/tambah", label: t("nav.add"), icon: "plus" as const }] : []),
    { path: "/settings", label: t("nav.settings"), icon: "settings" },
  ];

  function isActive(path: string) {
    if (path === "/") return location.pathname === "/";
    return location.pathname === path || location.pathname.startsWith(`${path}/`);
  }

  return (
    <nav
      className={`fixed inset-x-0 bottom-0 z-30 rounded-t-[1.75rem] border-t px-1 pt-1 shadow-[0_-8px_28px_rgba(26,54,35,0.08)] backdrop-blur-xl ${
        dark ? "border-[#3c4b40] bg-[#1c251e]/95" : "border-[#e8f3eb] bg-[#fbfefb]/95"
      }`}
    >
      <div className="mx-auto flex w-full max-w-lg">
        {navItems.map((item) => {
          const active = isActive(item.path);
          return (
            <Link
              key={item.path}
              to={item.path}
              className={`flex flex-1 flex-col items-center gap-1 py-2.5 text-xs font-medium ${
                active ? (dark ? "text-[#a5d8b8]" : "text-[#286b50]") : dark ? "text-[#a1b3a5]" : "text-[#718074]"
              }`}
            >
              <span className={`flex h-8 min-w-14 items-center justify-center rounded-full transition-all duration-200 ${active ? (dark ? "bg-[#34503b]" : "bg-[#c5e7ce]") : ""}`}><Icon name={item.icon} active={active} /></span>
              {item.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
