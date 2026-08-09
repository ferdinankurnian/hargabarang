import { SearchX } from "lucide-react";
import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-[60vh] w-full max-w-lg flex-col items-center justify-center gap-4 px-4 text-center">
      <SearchX size={48} className="text-zinc-300" />
      <h1 className="text-xl font-semibold text-zinc-900">
        Halaman tidak ditemukan
      </h1>
      <p className="text-sm text-zinc-500">
        Barang atau halaman yang dicari tidak ada.
      </p>
      <Link
        href="/"
        className="mt-2 rounded-full bg-teal-700 px-5 py-2.5 text-sm font-medium text-white"
      >
        Kembali ke beranda
      </Link>
    </div>
  );
}
