import Link from "next/link";

export default function OfflinePage() {
  return (
    <div className="mx-auto flex min-h-[60vh] w-full max-w-lg flex-col items-center justify-center gap-4 px-4 text-center">
      <span className="text-5xl">📡</span>
      <h1 className="text-xl font-semibold text-zinc-900">Sedang offline</h1>
      <p className="text-sm text-zinc-500">
        Halaman ini belum tersimpan. Buka beranda dulu saat online, biar data
        bisa dibaca offline.
      </p>
      <Link
        href="/"
        className="mt-2 rounded-full bg-teal-700 px-5 py-2.5 text-sm font-medium text-white"
      >
        Ke beranda
      </Link>
    </div>
  );
}
