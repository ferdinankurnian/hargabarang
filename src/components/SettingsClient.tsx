"use client";

import {
  Cloud,
  CloudOff,
  Database,
  HardDrive,
  ImageIcon,
  Package,
  RefreshCw,
  Tags,
} from "lucide-react";
import { useCallback, useEffect, useState, useTransition } from "react";
import { fetchItems, fetchStats } from "@/app/actions";
import {
  cacheItems,
  clearOfflineCache,
  getCachedItemCount,
  getLastSyncedAt,
  isOnline,
} from "@/lib/offline-store";

type Stats = Awaited<ReturnType<typeof fetchStats>>;

function formatTime(ts: number | null) {
  if (!ts) return "Belum pernah";
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(ts));
}

export function SettingsClient({ initialStats }: { initialStats: Stats }) {
  const [stats, setStats] = useState(initialStats);
  const [online, setOnline] = useState(true);
  const [lastSyncedAt, setLastSyncedAt] = useState<number | null>(null);
  const [cacheCount, setCacheCount] = useState(0);
  const [message, setMessage] = useState("");
  const [isPending, startTransition] = useTransition();

  const refreshLocal = useCallback(async () => {
    const [synced, count] = await Promise.all([
      getLastSyncedAt(),
      getCachedItemCount(),
    ]);
    setLastSyncedAt(synced);
    setCacheCount(count);
  }, []);

  useEffect(() => {
    void refreshLocal();
    const onStatus = () => setOnline(navigator.onLine);
    onStatus();
    window.addEventListener("online", onStatus);
    window.addEventListener("offline", onStatus);
    return () => {
      window.removeEventListener("online", onStatus);
      window.removeEventListener("offline", onStatus);
    };
  }, [refreshLocal]);

  const syncNow = () => {
    setMessage("");
    startTransition(async () => {
      try {
        if (!isOnline()) {
          setMessage("Sedang offline — tidak bisa sync");
          return;
        }
        const [nextStats, items] = await Promise.all([
          fetchStats(),
          fetchItems(),
        ]);
        await cacheItems(items);
        setStats(nextStats);
        await refreshLocal();
        setMessage("Sync berhasil");
      } catch {
        setMessage("Sync gagal");
      }
    });
  };

  const clearCache = () => {
    setMessage("");
    startTransition(async () => {
      await clearOfflineCache();
      await refreshLocal();
      setMessage("Cache offline dihapus");
    });
  };

  return (
    <div className="mx-auto flex w-full max-w-lg flex-col gap-5 px-4 py-4 pb-28">
      <header>
        <h1 className="text-xl font-bold tracking-tight text-teal-900">
          Settings
        </h1>
        <p className="text-xs text-zinc-500">Status sync & statistik toko</p>
      </header>

      {/* Koneksi */}
      <section className="rounded-2xl border border-zinc-200 bg-white p-4">
        <h2 className="mb-3 text-sm font-semibold text-zinc-500 uppercase tracking-wide">
          Koneksi
        </h2>
        <div className="flex flex-col gap-3">
          <Row
            icon={online ? Cloud : CloudOff}
            label="Jaringan"
            value={online ? "Online" : "Offline"}
            tone={online ? "ok" : "warn"}
          />
          <Row
            icon={Database}
            label="Server DB"
            value={
              !stats.connected
                ? "Tidak terhubung"
                : stats.usingTurso
                  ? "Turso"
                  : "Local SQLite"
            }
            tone={stats.connected ? "ok" : "bad"}
          />
          <Row
            icon={HardDrive}
            label="Cache offline"
            value={`${cacheCount} item`}
          />
          <Row
            icon={RefreshCw}
            label="Sync terakhir"
            value={formatTime(lastSyncedAt)}
          />
        </div>

        <div className="mt-4 flex flex-col gap-2">
          <button
            type="button"
            onClick={syncNow}
            disabled={isPending || !online}
            className="flex items-center justify-center gap-2 rounded-2xl bg-teal-700 py-3 text-sm font-semibold text-white active:bg-teal-800 disabled:opacity-50"
          >
            <RefreshCw size={16} className={isPending ? "animate-spin" : ""} />
            {isPending ? "Sync..." : "Sync sekarang"}
          </button>
          <button
            type="button"
            onClick={clearCache}
            disabled={isPending || cacheCount === 0}
            className="rounded-2xl border border-zinc-200 py-3 text-sm font-medium text-zinc-600 active:bg-zinc-50 disabled:opacity-50"
          >
            Hapus cache offline
          </button>
          {message ? (
            <p className="text-center text-sm text-zinc-500">{message}</p>
          ) : null}
        </div>
      </section>

      {/* Stats */}
      <section className="rounded-2xl border border-zinc-200 bg-white p-4">
        <h2 className="mb-3 text-sm font-semibold text-zinc-500 uppercase tracking-wide">
          Statistik
        </h2>
        <div className="grid grid-cols-2 gap-3">
          <StatCard
            icon={Package}
            label="Barang"
            value={String(stats.itemCount)}
          />
          <StatCard
            icon={Tags}
            label="Variant"
            value={String(stats.variantCount)}
          />
          <StatCard
            icon={Tags}
            label="Kategori"
            value={String(stats.kategoriCount)}
          />
          <StatCard
            icon={ImageIcon}
            label="Punya foto"
            value={String(stats.withFotoCount)}
          />
        </div>
      </section>
    </div>
  );
}

function Row({
  icon: Icon,
  label,
  value,
  tone,
}: {
  icon: typeof Cloud;
  label: string;
  value: string;
  tone?: "ok" | "warn" | "bad";
}) {
  const toneClass =
    tone === "ok"
      ? "text-teal-700"
      : tone === "warn"
        ? "text-amber-700"
        : tone === "bad"
          ? "text-red-600"
          : "text-zinc-900";

  return (
    <div className="flex items-center gap-3">
      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-zinc-100 text-zinc-600">
        <Icon size={18} />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-xs text-zinc-500">{label}</p>
        <p className={`text-sm font-medium ${toneClass}`}>{value}</p>
      </div>
    </div>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof Package;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-2xl bg-zinc-50 px-3 py-3">
      <div className="mb-2 flex items-center gap-1.5 text-zinc-500">
        <Icon size={14} />
        <span className="text-xs">{label}</span>
      </div>
      <p className="text-2xl font-semibold tabular-nums text-zinc-900">
        {value}
      </p>
    </div>
  );
}
