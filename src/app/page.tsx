import { HomeClient } from "@/components/HomeClient";
import { fetchCategories, fetchItems } from "./actions";

export default async function Home() {
  const [items, categories] = await Promise.all([
    fetchItems(),
    fetchCategories(),
  ]);

  return <HomeClient initialItems={items} initialCategories={categories} />;
}
