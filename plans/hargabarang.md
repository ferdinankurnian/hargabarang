# hargabarang — migrasi Next.js → Lakebed

## Kenapa pindah

Versi Next.js (sekarang di `hargabarang-old/`) kerasa lambat di navigasi item
detail karena dynamic route gak keprefetch tanpa `loading.tsx`, dan
benerinnya butuh ngerti prefetch scheduler Next.js secara detail. Keputusan:
pindah ke [Lakebed](https://docs.lakebed.dev) — SPA + query reaktif
(mirip Convex), gak ada konsep prefetch/dynamic-route sama sekali karena
semua client-side routed dan `useQuery` live-subscribe ke server.

**Trade-off yang udah disetujui (bukan gw putusin sepihak):** Lakebed v0
gak punya PWA/service-worker/IndexedDB-offline sama sekali. Fitur offline
read + installable app di versi lama **hilang**, gak ada penggantinya di
framework ini sekarang. Kalau nanti Lakebed nambahin ini, baru bisa
diadopsi ulang.

**Perubahan arah dari draft awal:** draft pertama gw pake cart
localStorage-only (niru versi lama persis). User minta pake native Lakebed
sepenuhnya — db built-in buat semua data termasuk cart, auth built-in
(`ctx.auth`) buat identify user, bukan localStorage. Cart sekarang
server-side, reaktif, sinkron lintas device kalau user sama.

## Stack

- Lakebed (capsule), versi terbaru dari `npx lakebed@latest`
- Preact (client, built-in)
- Tailwind classes langsung di JSX (no build step, built-in)
- DB: `ctx.db` (built-in, engine gak dipublish ke docs)
- Auth: `ctx.auth` — guest auth otomatis, gak perlu login buat pakai app;
  opsional upgrade ke Google sign-in kalau nanti mau multi-device/history
  per akun beneran.
- Storage foto: `client.storage.upload(file, { public: true })` → dapet
  URL, disimpen sebagai string field. Ganti dari `compressImage` canvas +
  data URL di versi lama (data URL kegedean buat disimpen sebagai field
  string di db baru).

## Status implementasi

### Done
- [x] `hargabarang-old/` = Next.js lama, di-preserve utuh, gak disentuh lagi
- [x] Capsule baru discaffold: `npx lakebed new hargabarang --template todo`
- [x] `server/index.ts` — schema `items` + `variants` + `carts`, queries
      (`items`, `item`, `categories`, `stats`, `cartItems`, `cartCount`),
      mutations (`saveItem`, `deleteItem`, `addToCart`, `setCartQty`, `clearCart`)
- [x] `shared/types.ts` — tipe Item/Variant/CartLine/Stats
- [x] `client/lib/format.ts` — formatRupiah + parseHarga
- [x] `client/lib/cart.ts` — `useCart()` di atas query/mutation server (no localStorage)
- [x] `client/lib/image.ts` — compressImage → File JPEG (maxEdge 800)
- [x] Komponen: BottomNav, ItemCard, PhotoUpload, TotalBar, CartDrawer
- [x] Pages: HomePage, ItemDetailPage, ItemFormPage, SettingsPage
- [x] `client/index.tsx` — Router routes `/`, `/tambah`, `/item/:id`,
      `/item/:id/edit`, `/settings`, `*`

### Belum — kerja berikutnya

1. Polish UI residual (drawer, settings, form) — ongoing.
2. ~~**Multi-user toko (owner + employee)**~~ — **DONE** (lihat [`plans/store-members.md`](./store-members.md)).
3. Deploy / domain sudah jalan (`hargabarang.lakebed.app`); re-deploy setelah perubahan.

## Yang sengaja ditinggal dari versi lama

- Offline read (IndexedDB cache) — gak ada equivalent, lihat trade-off di
  atas.
- Installable PWA / service worker — sama, gak ada equivalent.
- `hargabarang.db` (SQLite lokal) / Turso — diganti total sama `ctx.db`
  built-in Lakebed.
