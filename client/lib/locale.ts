import { useEffect, useState } from "preact/hooks";

export type Locale = "id" | "en";

const STORAGE_KEY = "hargabarang.locale";

const messages = {
  id: {
    // Common
    "common.back": "Kembali",
    "common.cancel": "Batal",
    "common.save": "Simpan",
    "common.saving": "Menyimpan...",
    "common.loading": "Memuat...",
    "common.failed": "Gagal",
    "common.create": "Buat",
    "common.join": "Gabung",
    "common.active": "Aktif",
    "common.copy": "Salin",
    "common.copied": "Tersalin",
    "common.edit": "Edit",
    "common.delete": "Hapus",
    "common.uploading": "Mengunggah...",

    // Roles
    "role.owner": "Pemilik",
    "role.employee": "Karyawan",
    "role.guest": "Cek harga di toko",

    // Nav
    "nav.search": "Cari",
    "nav.book": "Buku",
    "nav.add": "Tambah",
    "nav.settings": "Pengaturan",
    "book.title": "Buku",
    "book.subtitle": "Simpan nomor penting supaya gampang dicopy.",
    "book.searchPlaceholder": "Cari nama atau nomor...",
    "book.name": "Nama",
    "book.namePlaceholder": "Contoh: Token listrik rumah",
    "book.number": "Nomor atau token",
    "book.numberPlaceholder": "Masukkan nomor atau token",
    "book.add": "Tambah ke Buku",
    "book.empty": "Belum ada catatan di Buku.",
    "book.filterAll": "Semua",
    "book.filterPhone": "Nomor HP",
    "book.filterPln": "ID PLN",
    "book.category": "Jenis nomor",

    // App shell / index
    "app.checkingSession": "Memeriksa sesi...",
    "app.loadingStore": "Memuat toko kamu...",
    "app.pageNotFound": "Halaman tidak ditemukan",
    "app.backHome": "Kembali ke beranda",

    // Login
    "login.subtitle": "Masuk untuk memakai aplikasi. Akses terbatas untuk akun yang sudah login.",
    "login.footer": "Masuk dengan Google via Lakebed Auth. Akun Google yang valid diperlukan untuk memakai aplikasi.",

    // Onboarding
    "onboarding.title": "Siapkan tokomu",
    "onboarding.subtitle": "Buat toko baru atau gabung toko yang sudah ada dengan kode undangan.",
    "onboarding.createStore": "Buat toko",
    "onboarding.joinWithCode": "Gabung dengan kode undangan",
    "onboarding.storeName": "Nama toko",
    "onboarding.storeNamePlaceholder": "contoh: Toko Maju",
    "onboarding.inviteCode": "Kode undangan",
    "onboarding.creating": "Membuat...",
    "onboarding.joining": "Bergabung...",
    "onboarding.joinStore": "Gabung toko",
    "onboarding.errorNameRequired": "Nama toko wajib diisi",
    "onboarding.errorCodeRequired": "Kode undangan wajib diisi",
    "onboarding.errorAlreadyOwns": "Kamu sudah punya toko",
    "onboarding.errorInvalidCode": "Kode undangan tidak valid",
    "onboarding.errorAlreadyMember": "Kamu sudah jadi anggota toko ini",
    "onboarding.errorAlreadyEmployee": "Kamu sudah gabung toko lain sebagai karyawan",

    // Home
    "home.switchStore": "Ganti toko",
    "home.cart": "Keranjang",
    "home.all": "Semua",
    "home.noResults": "Tidak ada hasil",
    "home.noItems": "Belum ada barang",
    "home.addFirst": "Tambah barang pertama",
    "home.searchPlaceholder": "Cari barang...",
    "home.showQris": "Tampilkan QRIS",

    // Item form
    "item.add": "Tambah barang",
    "item.edit": "Edit barang",
    "item.name": "Nama *",
    "item.namePlaceholder": "contoh: Kaos Polos",
    "item.category": "Kategori",
    "item.categoryPlaceholder": "contoh: Pakaian",
    "item.description": "Deskripsi",
    "item.descriptionPlaceholder": "Opsional",
    "item.variantsPrice": "Varian & Harga",
    "item.variant": "Varian",
    "item.variantNamePlaceholder": "Nama varian (contoh: Merah - L)",
    "item.variantPhoto": "Foto varian",
    "item.defaultVariant": "Default",
    "item.removeVariant": "Hapus varian",
    "item.notFound": "Barang tidak ditemukan",
    "item.noPermissionAdd": "Kamu tidak punya izin menambah barang",
    "item.noPermissionEdit": "Kamu tidak punya izin mengedit barang",
    "item.errorNoStore": "Tidak ada toko aktif",
    "item.errorNameRequired": "Nama wajib diisi",
    "item.errorVariantRequired": "Minimal 1 varian diperlukan",
    "item.errorSaveFailed": "Gagal menyimpan",
    "item.delete": "Hapus barang",
    "item.yesDelete": "Ya, hapus",
    "item.deleting": "Menghapus...",
    "item.actions": "Aksi barang",
    "item.decreaseQty": "Kurangi jumlah",
    "item.increaseQty": "Tambah jumlah",
    "item.goToCart": "Ke keranjang ({count})",

    // Photo upload
    "photo.label": "Foto",
    "photo.take": "Ambil foto",
    "photo.remove": "Hapus foto",
    "photo.maxSize": "Foto maksimal 8MB",
    "photo.processFailed": "Gagal memproses foto",

    // Cart
    "cart.title": "Keranjang",
    "cart.subtitle": "{count} item · sementara",
    "cart.clear": "Kosongkan keranjang",
    "cart.total": "Total",
    "cart.empty": "Keranjang masih kosong",

    // QRIS
    "qris.title": "QRIS",
    "qris.notSet": "QRIS belum diatur",
    "qris.ownerHint": "Pemilik bisa unggah QRIS dari Pengaturan",
    "qris.none": "Belum ada QRIS",
    "qris.upload": "Unggah QRIS",
    "qris.change": "Ganti QRIS",
    "qris.remove": "Hapus QRIS",

    // Store switcher
    "store.switch": "Ganti toko",
    "store.createYours": "+ Buat tokomu",
    "store.joinAsEmployee": "+ Gabung sebagai karyawan",
    "store.namePlaceholder": "Nama toko",
    "store.invitePlaceholder": "Kode undangan",

    // Settings
    "settings.title": "Pengaturan",
    "settings.subtitle": "Akun & toko",
    "settings.account": "Akun",
    "settings.signOut": "Keluar",
    "settings.googleLogin": "Login Google",
    "settings.store": "Toko",
    "settings.items": "Barang",
    "settings.categories": "Kategori",
    "settings.variants": "Varian",
    "settings.employees": "Karyawan",
    "settings.manageStore": "Kelola toko",
    "settings.pendingSync": "Menunggu sinkronisasi",
    "settings.pendingSyncSending": "Koneksi tersedia, sedang mengirim data...",
    "settings.pendingSyncOffline": "Akan dikirim otomatis saat internet kembali.",
    "settings.pendingSyncCount": "{count} barang menunggu dikirim",
    "settings.pendingSyncMore": "+{count} barang lainnya",
    "settings.appearance": "Tampilan",
    "settings.darkMode": "Mode gelap",
    "settings.darkModeHint": "Lebih nyaman di malam hari",
    "settings.toggleDarkMode": "Ubah mode gelap",
    "settings.language": "Bahasa",
    "settings.languageHint": "Pilih bahasa aplikasi",
    "settings.toggleLanguage": "Ubah bahasa",
    "settings.langId": "Indonesia",
    "settings.langEn": "English",

    // Manage store
    "manage.title": "Kelola toko",
    "manage.onlyOwner": "Hanya pemilik toko yang bisa mengelola toko ini.",
    "manage.backSettings": "← Pengaturan",
    "manage.rename": "Ubah nama toko",
    "manage.deleteStore": "Hapus toko",
    "manage.deleting": "Menghapus...",
    "manage.deleteConfirm": "Hapus toko ini secara permanen? Semua barang dan anggota akan dihapus.",
    "manage.inviteCode": "Kode undangan",
    "manage.rotate": "Putar",
    "manage.members": "Anggota ({count})",

    // Member drawer
    "member.employee": "Karyawan",
    "member.settings": "Pengaturan karyawan",
    "member.nickname": "Nama panggilan",
    "member.nicknamePlaceholder": "contoh: Budi kasir",
    "member.nicknameHint": "Ditampilkan di daftar anggota toko ini.",
    "member.canEdit": "Bisa edit barang",
    "member.canEditHint": "Tambah, edit, dan hapus produk",
    "member.saveChanges": "Simpan perubahan",
    "member.remove": "Keluarkan dari toko",
    "member.removeConfirm": "Keluarkan karyawan ini dari toko?",
  },
  en: {
    // Common
    "common.back": "Back",
    "common.cancel": "Cancel",
    "common.save": "Save",
    "common.saving": "Saving...",
    "common.loading": "Loading...",
    "common.failed": "Failed",
    "common.create": "Create",
    "common.join": "Join",
    "common.active": "Active",
    "common.copy": "Copy",
    "common.copied": "Copied",
    "common.edit": "Edit",
    "common.delete": "Delete",
    "common.uploading": "Uploading...",

    // Roles
    "role.owner": "Owner",
    "role.employee": "Employee",
    "role.guest": "Check prices at the store",

    // Nav
    "nav.search": "Search",
    "nav.book": "Book",
    "nav.add": "Add",
    "nav.settings": "Settings",
    "book.title": "Book",
    "book.subtitle": "Save important numbers so they are easy to copy.",
    "book.searchPlaceholder": "Search names or numbers...",
    "book.name": "Name",
    "book.namePlaceholder": "For example: Home electricity token",
    "book.number": "Number or token",
    "book.numberPlaceholder": "Enter a number or token",
    "book.add": "Add to Book",
    "book.empty": "No entries in Book yet.",
    "book.filterAll": "All",
    "book.filterPhone": "Phone number",
    "book.filterPln": "PLN ID",
    "book.category": "Number type",

    // App shell / index
    "app.checkingSession": "Checking session...",
    "app.loadingStore": "Loading your store...",
    "app.pageNotFound": "Page not found",
    "app.backHome": "Back to home",

    // Login
    "login.subtitle": "Sign in to use the app. Access is limited to logged-in accounts.",
    "login.footer": "Sign in with Google via Lakebed Auth. A valid Google account is required to use the app.",

    // Onboarding
    "onboarding.title": "Set up your store",
    "onboarding.subtitle": "Create a new store or join an existing one with an invite code.",
    "onboarding.createStore": "Create a store",
    "onboarding.joinWithCode": "Join with invite code",
    "onboarding.storeName": "Store name",
    "onboarding.storeNamePlaceholder": "e.g. Toko Maju",
    "onboarding.inviteCode": "Invite code",
    "onboarding.creating": "Creating...",
    "onboarding.joining": "Joining...",
    "onboarding.joinStore": "Join store",
    "onboarding.errorNameRequired": "Store name is required",
    "onboarding.errorCodeRequired": "Invite code is required",
    "onboarding.errorAlreadyOwns": "You already own a store",
    "onboarding.errorInvalidCode": "Invalid invite code",
    "onboarding.errorAlreadyMember": "You are already a member of this store",
    "onboarding.errorAlreadyEmployee": "You already joined another store as employee",

    // Home
    "home.switchStore": "Switch store",
    "home.cart": "Cart",
    "home.all": "All",
    "home.noResults": "No results",
    "home.noItems": "No items yet",
    "home.addFirst": "Add your first item",
    "home.searchPlaceholder": "Search items...",
    "home.showQris": "Show QRIS",

    // Item form
    "item.add": "Add item",
    "item.edit": "Edit item",
    "item.name": "Name *",
    "item.namePlaceholder": "e.g. Plain T-Shirt",
    "item.category": "Category",
    "item.categoryPlaceholder": "e.g. Clothing",
    "item.description": "Description",
    "item.descriptionPlaceholder": "Optional",
    "item.variantsPrice": "Variants & Price",
    "item.variant": "Variant",
    "item.variantNamePlaceholder": "Variant name (e.g. Red - L)",
    "item.variantPhoto": "Variant photo",
    "item.defaultVariant": "Default",
    "item.removeVariant": "Remove variant",
    "item.notFound": "Item not found",
    "item.noPermissionAdd": "You don't have permission to add items",
    "item.noPermissionEdit": "You don't have permission to edit items",
    "item.errorNoStore": "No active store",
    "item.errorNameRequired": "Name is required",
    "item.errorVariantRequired": "At least 1 variant required",
    "item.errorSaveFailed": "Failed to save",
    "item.delete": "Delete item",
    "item.yesDelete": "Yes, delete",
    "item.deleting": "Deleting...",
    "item.actions": "Item actions",
    "item.decreaseQty": "Decrease quantity",
    "item.increaseQty": "Increase quantity",
    "item.goToCart": "Go to cart ({count})",

    // Photo upload
    "photo.label": "Photo",
    "photo.take": "Take photo",
    "photo.remove": "Remove photo",
    "photo.maxSize": "Photo max 8MB",
    "photo.processFailed": "Failed to process photo",

    // Cart
    "cart.title": "Cart",
    "cart.subtitle": "{count} item · temporary",
    "cart.clear": "Clear cart",
    "cart.total": "Total",
    "cart.empty": "Your cart is empty",

    // QRIS
    "qris.title": "QRIS",
    "qris.notSet": "QRIS not set",
    "qris.ownerHint": "Owner can upload QRIS from Settings",
    "qris.none": "No QRIS",
    "qris.upload": "Upload QRIS",
    "qris.change": "Change QRIS",
    "qris.remove": "Remove QRIS",

    // Store switcher
    "store.switch": "Switch store",
    "store.createYours": "+ Create your store",
    "store.joinAsEmployee": "+ Join as employee",
    "store.namePlaceholder": "Store name",
    "store.invitePlaceholder": "Invite code",

    // Settings
    "settings.title": "Settings",
    "settings.subtitle": "Account & store",
    "settings.account": "Account",
    "settings.signOut": "Sign out",
    "settings.googleLogin": "Google login",
    "settings.store": "Store",
    "settings.items": "Items",
    "settings.categories": "Categories",
    "settings.variants": "Variants",
    "settings.employees": "Employees",
    "settings.manageStore": "Manage store",
    "settings.pendingSync": "Waiting to sync",
    "settings.pendingSyncSending": "Connection is available, sending data...",
    "settings.pendingSyncOffline": "Will be sent automatically when you are back online.",
    "settings.pendingSyncCount": "{count} item(s) waiting to send",
    "settings.pendingSyncMore": "+{count} more item(s)",
    "settings.appearance": "Appearance",
    "settings.darkMode": "Dark mode",
    "settings.darkModeHint": "Easier on the eyes at night",
    "settings.toggleDarkMode": "Toggle dark mode",
    "settings.language": "Language",
    "settings.languageHint": "Choose app language",
    "settings.toggleLanguage": "Toggle language",
    "settings.langId": "Indonesia",
    "settings.langEn": "English",

    // Manage store
    "manage.title": "Manage store",
    "manage.onlyOwner": "Only the store owner can manage this store.",
    "manage.backSettings": "← Settings",
    "manage.rename": "Rename store",
    "manage.deleteStore": "Delete store",
    "manage.deleting": "Deleting...",
    "manage.deleteConfirm": "Delete this store permanently? All items and members will be removed.",
    "manage.inviteCode": "Invite code",
    "manage.rotate": "Rotate",
    "manage.members": "Members ({count})",

    // Member drawer
    "member.employee": "Employee",
    "member.settings": "Employee settings",
    "member.nickname": "Nickname",
    "member.nicknamePlaceholder": "e.g. Budi kasir",
    "member.nicknameHint": "Shown in the member list for this store.",
    "member.canEdit": "Can edit items",
    "member.canEditHint": "Add, edit, and delete products",
    "member.saveChanges": "Save changes",
    "member.remove": "Remove from store",
    "member.removeConfirm": "Remove this employee from the store?",
  },
} as const;

export type MessageKey = keyof (typeof messages)["id"];

function readStoredLocale(): Locale | null {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    return stored === "id" || stored === "en" ? stored : null;
  } catch {
    return null;
  }
}

function getInitialLocale(): Locale {
  if (typeof window === "undefined") return "id";
  const stored = readStoredLocale();
  if (stored) return stored;
  const nav = window.navigator?.language?.toLowerCase() ?? "";
  if (nav.startsWith("id")) return "id";
  return "en";
}

let locale: Locale = getInitialLocale();
const listeners = new Set<(locale: Locale) => void>();

function applyLocale(next: Locale) {
  locale = next;
  try {
    window.localStorage.setItem(STORAGE_KEY, next);
  } catch {
    // localStorage unavailable — locale just won't persist.
  }
  for (const listener of listeners) {
    listener(next);
  }
}

export function setLocale(next: Locale) {
  applyLocale(next);
}

export function toggleLocale() {
  applyLocale(locale === "id" ? "en" : "id");
}

/** Simple `{name}` interpolation. */
export function t(key: MessageKey, vars?: Record<string, string | number>, loc: Locale = locale): string {
  let str: string = messages[loc][key] ?? messages.en[key] ?? key;
  if (vars) {
    for (const [k, v] of Object.entries(vars)) {
      str = str.replace(new RegExp(`\\{${k}\\}`, "g"), String(v));
    }
  }
  return str;
}

export function useLocale() {
  const [value, setValue] = useState(locale);
  useEffect(() => {
    listeners.add(setValue);
    setValue(locale);
    return () => {
      listeners.delete(setValue);
    };
  }, []);
  return {
    locale: value,
    setLocale,
    toggleLocale,
    t: (key: MessageKey, vars?: Record<string, string | number>) => t(key, vars, value),
    isId: value === "id",
  };
}
