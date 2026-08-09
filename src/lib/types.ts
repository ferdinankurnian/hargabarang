export type Item = {
  id: string;
  nama: string;
  deskripsi: string;
  kategori: string;
  foto: string | null; // data URL or path
  created_at?: string;
  updated_at?: string;
};

export type Variant = {
  id: string;
  item_id: string;
  nama_variant: string;
  harga: number;
};

export type ItemWithVariants = Item & {
  variants: Variant[];
};

export type CartItem = {
  variantId: string;
  itemId: string;
  nama: string;
  namaVariant: string;
  harga: number;
  qty: number;
};

export type Cart = Record<string, CartItem>; // key = variantId
