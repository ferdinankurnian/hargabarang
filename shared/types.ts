export type Variant = {
  id: string;
  itemId: string;
  namaVarian: string;
  harga: string;
  foto: string;
  createdAt: string;
  updatedAt: string;
};

export type Item = {
  id: string;
  storeId: string;
  nama: string;
  deskripsi: string;
  kategori: string;
  foto: string;
  createdAt: string;
  updatedAt: string;
};

export type ItemWithVariants = Item & {
  variants: Variant[];
};

export type CartLine = {
  id: string;
  userId: string;
  storeId: string;
  itemId: string;
  variantId: string;
  nama: string;
  namaVarian: string;
  harga: string;
  qty: string;
  createdAt: string;
  updatedAt: string;
};

export type Stats = {
  itemCount: number;
  variantCount: number;
  kategoriCount: number;
  employeeCount: number;
};

export type MyStore = {
  storeId: string;
  name: string;
  role: "owner" | "employee" | string;
  employeeCanEdit: string;
  inviteCode: string;
  qrisUrl: string;
};

export type StoreInfo = {
  id: string;
  name: string;
  role: "owner" | "employee" | string;
  employeeCanEdit: string;
  inviteCode: string;
  qrisUrl: string;
  canEditItems: boolean;
};

export type Member = {
  id: string;
  storeId: string;
  userId: string;
  role: string;
  displayName: string;
  email: string;
  nickname: string;
  canEditItems: string;
  createdAt: string;
  updatedAt: string;
};
