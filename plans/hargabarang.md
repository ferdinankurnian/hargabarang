# Hargabarang

## Apa itu?
App buat cek & atur harga barang di toko — **bukan kasir**. Gak ada transaksi, gak ada struk, gak ada pembayaran. Fokusnya cuma satu: "barang ini harganya berapa & ada variant apa aja."

## Buat siapa?
Single user, single toko. Multi-toko/multi-user itu urusan jauh belakangan, bukan concern sekarang.

## Core value
- Gak perlu inget2 harga di kepala atau bongkar catatan
- Barang bervariant (ukuran/warna/dll) kecatet rapi, gak nunjung jadi satu row campur aduk
- Ada foto biar gampang dikenalin pas nyari di rak

## Bukan ini (scope boundary)
- ❌ Sistem kasir/pembayaran
- ❌ Inventory management berat (stok opname, laporan, dll)
- ❌ Barcode scanner / AI object detection — manual add

## Stack
- **Next.js 16** (App Router, Turbopack)
- **PWA** (manifest + service worker) — installable, jalan offline di dalem toko
- **bun** sebagai package manager & dev server
- **Turso** — SQLite server-side, setup cepet (bikin DB, copy connection string + token, connect pake `@libsql/client`). Offline: **Turso Sync** — device punya local replica, baca/tulis instan, auto push/pull ke server pas online
- Foto: `<input type="file" capture="environment">` — ambil dari kamera langsung, no ML

## Data model
```
items
  - id
  - nama
  - deskripsi
  - kategori
  - foto

variants
  - id
  - item_id (FK -> items)
  - nama_variant   (misal "Merah - L")
  - harga
```
Item tanpa variant tetep punya 1 row default di `variants`, biar query konsisten gak usah cabang logic.

## Screens (mobile-first)
1. **Home** — search bar (real-time filter, bukan tekan enter) + grid item
2. **Detail item** — foto + list variant & harganya, counter (+/-) per variant buat masukin ke keranjang
3. **Add/edit item** — form + upload foto, tambah variant dinamis
4. **Kategori** — tag bebas, bukan hierarki nested, buat filter
5. **Total bar** — floating di bawah layar, muncul kalo keranjang ada isi, nampilin total + tombol clear

## Fitur
- Search real-time by nama
- 1 foto per item
- Kategori (flat tag)
- Item + variant (minimal 1 variant per item)
- Offline-first, sync ke server (Turso)
- Keranjang sementara — counter (+/-) per variant, nampilin total, tombol clear. State-nya di **localStorage** (device doang, tahan app kill/reload), ilang cuma pas ditekan clear — gak pernah nyampe server/DB, gak ada histori

## Gak akan ada (final, bukan "nanti")
- Stok — resiko nyeret balik ke logic kasir
- Sistem kasir/pembayaran
- Keranjang disimpen jadi transaksi/histori pembelian — ilang pas clear
- Barcode scanner / AI object detection