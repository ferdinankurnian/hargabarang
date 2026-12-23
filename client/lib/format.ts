export function formatRupiah(n: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(n);
}

export function parseHarga(raw: string): number {
  return Number(String(raw).replace(/[^0-9]/g, "")) || 0;
}

/** Format digits with thousand separators: 5000 → "5.000" */
export function formatHargaInput(raw: string): string {
  const digits = String(raw).replace(/[^0-9]/g, "");
  if (!digits) return "";
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}
