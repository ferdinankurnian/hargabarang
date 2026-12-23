import {
  Link,
  Route,
  Router,
  Routes,
  useAuth,
} from "lakebed/client";
import { BottomNav } from "./components/BottomNav";
import { CartDrawer } from "./components/CartDrawer";
import { ItemDetailDrawer } from "./components/ItemDetailDrawer";
import { QrisDrawer } from "./components/QrisDrawer";
import { StoreSwitcherDrawer } from "./components/StoreSwitcherDrawer";
import { LoadingScreen } from "./components/ui/LoadingScreen";
import { useLocale } from "./lib/locale";
import { useOfflineSync } from "./lib/lakebed";
import { useSession } from "./lib/session";
import { useTheme, useThemeColors } from "./lib/theme";
import { HomePage } from "./pages/HomePage";
import { BookPage } from "./pages/BookPage";
import { ItemDetailPage } from "./pages/ItemDetailPage";
import { ItemFormPage } from "./pages/ItemFormPage";
import { LoginPage } from "./pages/LoginPage";
import { OnboardingPage } from "./pages/OnboardingPage";
import { SettingsPage } from "./pages/SettingsPage";
import { ManageStorePage } from "./pages/ManageStorePage";
import { SalesPage } from "./pages/SalesPage";

if (!document.querySelector('link[rel="manifest"]')) {
  const manifest = document.createElement("link");
  manifest.rel = "manifest";
  manifest.href = "/manifest.webmanifest";
  document.head.appendChild(manifest);
}

function NotFound() {
  const { heading, muted } = useThemeColors();
  const { t } = useLocale();
  return (
    <section className="mx-auto flex max-w-lg flex-col items-center gap-3 px-4 py-16 text-center">
      <h1 className={`text-4xl font-bold ${heading}`}>404</h1>
      <p className={`text-sm ${muted}`}>{t("app.pageNotFound")}</p>
      <Link to="/" className="text-sm font-medium text-[#286b50]">
        {t("app.backHome")}
      </Link>
    </section>
  );
}

function MainApp() {
  useOfflineSync();
  const { theme } = useTheme();
  const dark = theme === "dark";
  return (
    <Router>
      <main
        className={`min-h-screen antialiased ${
          dark ? "bg-[#151b16] text-[#edf5ef]" : "bg-[#f6faf6] text-[#1b251e]"
        }`}
      >
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/book" element={<BookPage />} />
          <Route path="/tambah" element={<ItemFormPage />} />
          <Route path="/item/:id" element={<ItemDetailPage />} />
          <Route path="/item/:id/edit" element={<ItemFormPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/statistik" element={<SalesPage />} />
          <Route path="/settings/manage" element={<ManageStorePage />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <CartDrawer />
      <ItemDetailDrawer />
      <QrisDrawer />
      <StoreSwitcherDrawer />
      <BottomNav />
    </Router>
  );
}

function AuthenticatedApp() {
  const { isLoading, myStores } = useSession();
  const { t } = useLocale();

  if (isLoading) {
    return <LoadingScreen label={t("app.loadingStore")} />;
  }

  if (!myStores || myStores.length === 0) {
    return <OnboardingPage />;
  }

  return <MainApp />;
}

export function App() {
  const auth = useAuth();
  const { t } = useLocale();

  if (auth.isLoading) {
    return <LoadingScreen label={t("app.checkingSession")} />;
  }

  if (auth.isGuest || !auth.isAuthenticated) {
    return <LoginPage />;
  }

  return <AuthenticatedApp />;
}
