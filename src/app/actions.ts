"use server";

import { revalidatePath } from "next/cache";
import {
  deleteItem,
  getAllItems,
  getCategories,
  getItemById,
  getStats,
  type UpsertItemInput,
  upsertItem,
} from "@/lib/items";

export async function fetchItems(search?: string, kategori?: string) {
  return getAllItems(search, kategori);
}

export async function fetchItem(id: string) {
  return getItemById(id);
}

export async function fetchCategories() {
  return getCategories();
}

export async function fetchStats() {
  try {
    return await getStats();
  } catch {
    return {
      itemCount: 0,
      variantCount: 0,
      kategoriCount: 0,
      withFotoCount: 0,
      connected: false,
      usingTurso: Boolean(process.env.TURSO_DATABASE_URL),
    };
  }
}

export async function saveItem(input: UpsertItemInput) {
  const id = await upsertItem(input);
  revalidatePath("/");
  revalidatePath(`/item/${id}`);
  revalidatePath("/item/new");
  return id;
}

export async function removeItem(id: string) {
  await deleteItem(id);
  revalidatePath("/");
}
