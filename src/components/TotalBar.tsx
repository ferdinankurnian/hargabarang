"use client";

import { formatRupiah } from "@/lib/format";
import { useCart } from "./CartProvider";

export function TotalBar() {
  const { total, count, clear } = useCart();

  if (count === 0) return null;

  return (
    <div className="fixed bottom-16 inset-x-0 z-40 border-t border-zinc-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-lg items-center justify-between gap-3 px-4 py-3">
        <div>
          <p className="text-xs text-zinc-500">{count} item</p>
          <p className="text-lg font-semibold text-teal-800">
            {formatRupiah(total)}
          </p>
        </div>
        <button
          type="button"
          onClick={clear}
          className="rounded-full bg-zinc-100 px-4 py-2 text-sm font-medium text-zinc-700 active:bg-zinc-200"
        >
          Clear
        </button>
      </div>
    </div>
  );
}
