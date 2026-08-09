# Hargabarang

App buat cek & atur harga barang di toko — **bukan kasir**.

## Stack

- Next.js 16 (App Router + Turbopack)
- bun
- Turso / local SQLite (`@libsql/client`)
- IndexedDB (cache offline baca data)
- Serwist PWA (service worker + installable)
- Tailwind CSS 4

## Dev

```bash
bun install
bun dev
```

Buka http://localhost:3000

Tanpa env Turso, data disimpan di `hargabarang.db` (local file SQLite).

Untuk Turso, set di `.env.local`:

```
TURSO_DATABASE_URL=libsql://...
TURSO_AUTH_TOKEN=...
```

## Offline

- **App shell**: Service Worker (Serwist) precache + runtime cache. Installable via manifest.
- **Data baca**: snapshot item disimpan di IndexedDB saat online. Search/filter tetap jalan offline.
- **Tulis (tambah/edit/hapus)**: butuh online (server SQLite/Turso). Keranjang tetap di `localStorage`.

## Fitur

- Home: search real-time + filter kategori + grid item
- Detail item: list variant + counter keranjang (+/−)
- Tambah / edit item: form + foto kamera (dikompres) + variant dinamis
- Keranjang sementara (localStorage) + total bar
- Bottom nav + indikator offline

Lihat `plans/hargabarang.md` untuk spesifikasi lengkap.
