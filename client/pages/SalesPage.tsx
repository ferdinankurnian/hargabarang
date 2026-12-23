import { useMemo, useState } from "preact/hooks";
import { lakebed } from "../lib/lakebed";
import { useActiveStoreId, useStore } from "../lib/store";
import { formatRupiah } from "../lib/format";
import { useThemeColors } from "../lib/theme";
import { Card } from "../components/ui/Card";

type SaleLine = { nama: string; namaVarian: string; harga: number; qty: number };
type Sale = { id: string; cashierName: string; total: number; lines: SaleLine[]; soldAt: string; paymentMethod: string };

function localDateKey(value: Date) {
  return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, "0")}-${String(value.getDate()).padStart(2, "0")}`;
}

export function SalesPage() {
  const storeId = useActiveStoreId();
  const store = useStore(storeId);
  const { dark, heading, muted, accent } = useThemeColors();
  const [openId, setOpenId] = useState<string | null>(null);
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [paymentFilter, setPaymentFilter] = useState("Semua");
  const allSales = lakebed.useQuery<Sale[]>("salesHistory", typeof storeId === "string" ? { storeId } : undefined) ?? [];
  const sales = useMemo(() => allSales.filter((sale) => {
    const date = localDateKey(new Date(sale.soldAt));
    return (!fromDate || date >= fromDate) && (!toDate || date <= toDate) && (paymentFilter === "Semua" || sale.paymentMethod === paymentFilter);
  }), [allSales, fromDate, toDate, paymentFilter]);
  const stats = useMemo(() => {
    const todayKey = localDateKey(new Date());
    const todaySales = sales.filter((sale) => localDateKey(new Date(sale.soldAt)) === todayKey);
    const units = sales.reduce((sum, sale) => sum + sale.lines.reduce((n, line) => n + line.qty, 0), 0);
    const products = new Map<string, number>();
    for (const sale of sales) for (const line of sale.lines) products.set(line.nama, (products.get(line.nama) ?? 0) + line.qty);
    const days = Array.from({ length: 7 }, (_, index) => {
      const date = new Date(); date.setDate(date.getDate() - (6 - index));
      const key = localDateKey(date);
      return { key, label: date.toLocaleDateString("id-ID", { weekday: "short" }), total: sales.filter((sale) => localDateKey(new Date(sale.soldAt)) === key).reduce((sum, sale) => sum + sale.total, 0) };
    });
    return { todaySales, units, products: [...products].sort((a, b) => b[1] - a[1]).slice(0, 5), days, maxDay: Math.max(1, ...days.map((day) => day.total)) };
  }, [sales]);

  return <div className="mx-auto flex w-full max-w-lg flex-col gap-4 px-4 py-4 pb-28">
    <header className={`rounded-[2rem_2rem_1rem_2rem] px-5 py-5 ${dark ? "bg-[#243b2c]" : "bg-[#dcefe2]"}`}><h1 className={`text-3xl font-bold tracking-tight ${accent}`}>Statistik & transaksi</h1><p className={`mt-1 text-sm ${muted}`}>{store?.name || "Ringkasan penjualan toko"}</p></header>
    <Card><h2 className={`mb-3 font-semibold ${heading}`}>Filter transaksi</h2><div className="grid grid-cols-2 gap-2"><label className={`text-xs ${muted}`}>Dari tanggal<input type="date" value={fromDate} onInput={(e) => setFromDate((e.currentTarget as HTMLInputElement).value)} className="mt-1 w-full rounded-xl border bg-transparent px-2 py-2 text-sm" /></label><label className={`text-xs ${muted}`}>Sampai tanggal<input type="date" value={toDate} onInput={(e) => setToDate((e.currentTarget as HTMLInputElement).value)} className="mt-1 w-full rounded-xl border bg-transparent px-2 py-2 text-sm" /></label></div><label className={`mt-3 block text-xs ${muted}`}>Metode pembayaran<select value={paymentFilter} onChange={(e) => setPaymentFilter((e.currentTarget as HTMLSelectElement).value)} className="mt-1 w-full rounded-xl border bg-transparent px-3 py-2 text-sm"><option>Semua</option><option>Tunai</option><option>QRIS</option><option>Transfer</option></select></label><button type="button" onClick={() => { setFromDate(""); setToDate(""); setPaymentFilter("Semua"); }} className="mt-2 text-sm font-medium text-[#286b50]">Hapus filter</button></Card>
    <div className="grid grid-cols-2 gap-3">
      <Card className={`rounded-[2rem_1rem_2rem_2rem] ${dark ? "bg-[#243b2c]" : "bg-[#dcefe2]"}`}><p className={`text-xs font-medium ${muted}`}>Omzet hari ini</p><p className={`mt-2 text-xl font-bold ${heading}`}>{formatRupiah(stats.todaySales.reduce((sum, sale) => sum + sale.total, 0))}</p></Card>
      <Card><p className={`text-xs ${muted}`}>Transaksi hari ini</p><p className={`mt-1 text-lg font-bold ${heading}`}>{stats.todaySales.length}</p></Card>
      <Card><p className={`text-xs ${muted}`}>Total omzet</p><p className={`mt-1 text-lg font-bold ${heading}`}>{formatRupiah(sales.reduce((sum, sale) => sum + sale.total, 0))}</p></Card>
      <Card><p className={`text-xs ${muted}`}>Barang terjual</p><p className={`mt-1 text-lg font-bold ${heading}`}>{stats.units}</p></Card>
    </div>
    <Card><h2 className={`mb-4 text-lg font-bold ${heading}`}>Omzet 7 hari terakhir</h2><div className="flex h-40 items-end gap-2">{stats.days.map((day) => <div key={day.key} className="flex h-full flex-1 flex-col items-center justify-end gap-1"><span className={`text-[10px] ${muted}`}>{day.total ? formatRupiah(day.total) : "—"}</span><div className="w-full rounded-full bg-[#478260]" style={{ height: `${Math.max(day.total ? 8 : 2, day.total / stats.maxDay * 80)}%` }} /><span className={`text-xs ${muted}`}>{day.label}</span></div>)}</div></Card>
    <Card><h2 className={`mb-3 font-semibold ${heading}`}>Produk paling laku</h2>{stats.products.length ? stats.products.map(([name, qty]) => <div key={name} className={`flex justify-between border-b py-2 last:border-0 ${muted}`}><span className="truncate pr-3">{name}</span><span className={`font-semibold ${heading}`}>{qty} terjual</span></div>) : <p className={`text-sm ${muted}`}>Belum ada transaksi.</p>}</Card>
    <section><h2 className={`mb-3 font-semibold ${heading}`}>Riwayat transaksi ({sales.length})</h2>{sales.length ? <div className="flex flex-col gap-2">{sales.map((sale) => <Card key={sale.id} className="p-0"><button type="button" className="flex w-full items-center gap-3 p-4 text-left" onClick={() => setOpenId(openId === sale.id ? null : sale.id)}><div className="min-w-0 flex-1"><p className={`font-semibold ${heading}`}>{formatRupiah(sale.total)}</p><p className={`mt-1 text-xs ${muted}`}>{new Date(sale.soldAt).toLocaleString("id-ID")} · {sale.cashierName} · {sale.paymentMethod}</p></div><span className={`text-sm ${muted}`}>{sale.lines.reduce((n, line) => n + line.qty, 0)} item</span></button>{openId === sale.id ? <div className="border-t px-4 py-3"><div className="flex flex-col gap-2">{sale.lines.map((line, index) => <div key={index} className="flex justify-between gap-3 text-sm"><span className={muted}>{line.nama} · {line.namaVarian} × {line.qty}</span><span className={heading}>{formatRupiah(line.harga * line.qty)}</span></div>)}</div><button type="button" onClick={() => window.print()} className="mt-3 rounded-lg border px-3 py-2 text-sm font-medium">Cetak struk</button></div> : null}</Card>)}</div> : <Card><p className={`text-sm ${muted}`}>Belum ada transaksi untuk filter ini.</p></Card>}</section>
  </div>;
}
