"use server";

import { revalidatePath } from "next/cache";
import {
  deleteItem,
  getAllItems,
  getCategories,
  getItemById,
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
