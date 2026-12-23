# Plan: Toko multi-user (owner + employee)

## Goal

Biar satu toko bisa dipakai bersama. Pemilik undang karyawan; karyawan login
Google, lalu lihat / pakai katalog toko yang sama. Satu user bisa **punya toko
sendiri (owner)** *dan* **gabung toko orang lain (employee)** sekaligus.

## Roles

| Role | Permission |
|---|---|
| **owner** | Full di tokonya: CRUD barang, undang/hapus karyawan, rename toko, set permission karyawan, rotate invite |
| **employee** | Selalu: lihat barang + **cart** (per user per toko). Edit/hapus barang: **tergantung flag toko** yang di-set owner. Tidak boleh manage members / invite / hapus toko. |

### Keputusan user (locked)

- [x] Owner bisa **option**-kan apakah karyawan boleh **edit/hapus barang**
- [x] Karyawan **pakai cart** (cart per user per toko)
- [x] Satu akun Google boleh **punya 1 toko** (role owner) **dan** **join 1 toko** (role employee) — dua membership berbeda, toko berbeda
- [x] Karyawan di toko orang lain tetap bisa jadi **owner di toko sendiri**
- [ ] Invite via **kode** atau **email**? → default plan: **kode 6 karakter** (belum ditentang)

### Limit per akun (v1)

| | Max |
|---|---|
| Toko yang di-**own** | **1** |
| Toko yang di-**join** (employee) | **1** |
| Total membership | sampai **2** (1 owner + 1 employee) |

`createStore` reject kalau user sudah owner di suatu toko.  
`joinStore` reject kalau user sudah employee di suatu toko (boleh join walaupun sudah punya toko owned).

## Schema

```ts
stores: table({
  name: string(),
  ownerId: string(),              // ctx.auth.userId pembuat
  inviteCode: string(),           // kode join
  employeeCanEdit: string(),      // "true" | "false" — boleh edit/hapus barang
  qrisUrl: string(),              // URL foto QRIS (storage), kosong = belum upload
})
  .index("by_owner", ["ownerId"])
  .index("by_invite", ["inviteCode"])

members: table({
  storeId: id("stores"),
  userId: string(),
  role: string(),                 // "owner" | "employee"
  displayName: string(),
  email: string(),
})
  .index("by_user", ["userId"])
  .index("by_store", ["storeId"])
  .index("by_store_user", ["storeId", "userId"])

items: … + storeId: id("stores")
  .index("by_store", ["storeId"])

carts: … + storeId: id("stores")
  .index("by_user_store", ["userId", "storeId"])
```

Notes:
- `employeeCanEdit` di **store** (bukan per-member) biar owner set sekali buat semua karyawan. Kalau nanti perlu per-orang, pindah ke `members`.
- Satu `userId` boleh banyak baris `members` (owner di toko A, employee di toko B).
- Cart **per userId + storeId** — karyawan A/B di toko sama punya cart sendiri.

## Server helpers

```ts
async function membership(ctx, storeId) { /* member row or null */ }
async function requireMember(ctx, storeId) { … }
async function requireOwner(ctx, storeId) { … }

async function canEditItems(ctx, storeId) {
  const m = await membership(ctx, storeId);
  if (!m) return false;
  if (m.role === "owner") return true;
  const store = await ctx.db.stores.get(storeId);
  return store?.employeeCanEdit === "true";
}
```

- `saveItem` / `deleteItem` → `canEditItems`
- cart mutations → `requireMember` saja
- invite / members / rename / `setEmployeeCanEdit` → `requireOwner`

## Mutations

- `createStore(name)` → store + member owner + inviteCode + `employeeCanEdit: "false"` default; **reject** kalau user sudah punya toko owned
- `joinStore(inviteCode)` → member employee; **reject** kalau sudah employee di toko lain / sudah member toko itu; **boleh** meski user sudah owner toko sendiri
- `rotateInviteCode(storeId)` → owner
- `setEmployeeCanEdit(storeId, enabled: boolean)` → owner
- `removeMember(storeId, userId)` → owner (bukan diri sendiri jika sole owner)
- `renameStore(storeId, name)` → owner
- `setStoreQris(storeId, url)` → owner only; `url` dari `storage.upload` (boleh string kosong = hapus)
- `setActiveStore(storeId)` — opsional; atau client-only preference

## Queries

- `myStores` → semua membership user (role + nama toko) — buat switcher
- `store` → toko aktif + role user + `employeeCanEdit`
- `members` → list anggota toko aktif (owner lihat full; employee boleh lihat list read-only)
- `items` / `item` / `categories` / `stats` / cart* → scoped `storeId` aktif + membership

## Client flow

### Onboarding

Setelah Google login:
1. `myStores` kosong → **Create store** *atau* **Join with code** (boleh dua-duanya ditawar)
2. Punya ≥1 → masuk dengan store aktif (last selected / pertama)

### Switch store (v1, wajib — max 2 toko per akun)

- Settings / header: daftar membership (biasanya 1–2) + badge `Owner` / `Employee`
- Pilih → set active store → barang & cart re-scope ke toko itu

### Settings (per toko aktif)

- Nama toko, role kamu
- **Invite code** + copy + rotate (**owner**)
- Toggle **“Employees can edit items”** (**owner**)
- **QRIS**: upload / ganti / hapus foto (**owner** only) — pakai `PhotoUpload` / storage yang sama
- Daftar anggota + remove (**owner**)
- Create another store / Join another store (link)

### Home — tombol QR + drawer QRIS

- Search bar existing; **di sampingnya** tombol QR (icon)
- Tap → **bottom drawer** (same pattern cart/item detail, h ~90dvh, animasi open/close)
- Isi drawer: foto QRIS toko aktif (besar, center). Kalau `qrisUrl` kosong → empty state “QRIS not set” (employee lihat sama; hanya owner yang set di Settings)
- Semua **member** toko (owner + employee) boleh buka drawer; upload hanya owner

### UI permission

- Sembunyikan Add / Edit / Delete barang kalau `!canEditItems`
- Cart selalu ada untuk member
- Manage members / toggle edit: owner only

## Migrasi data existing

Items sekarang **global, tanpa owner**. Opsi:

- **A (rekomendasi):** wipe / deploy anggap fresh — user create toko baru.
- **B:** one-shot assign semua item ke 1 store default (rapuh).

Breaking: data lama kemungkinan perlu input ulang.

## Urutan implementasi

1. Schema stores/members + `storeId` di items/carts + `employeeCanEdit`
2. Helpers membership / canEditItems / requireOwner
3. createStore / joinStore / setEmployeeCanEdit / members queries
4. Scope barang + cart ke store aktif
5. Onboarding create/join
6. Settings: invite, toggle employee edit, member list, **upload QRIS**
7. Home: tombol QR di samping search + **QrisDrawer**
8. Store switcher (wajib karena multi-toko per user)

## Out of scope v1

- Billing / seat limit
- Role di luar owner/employee
- Invite email magic link
- Transfer ownership
- Permission per-karyawan (bukan per-toko)
- Audit log
