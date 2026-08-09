import { notFound } from "next/navigation";
import { fetchItem } from "@/app/actions";
import { ItemForm } from "@/components/ItemForm";

export default async function EditItemPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const item = await fetchItem(id);
  if (!item) notFound();

  return <ItemForm item={item} />;
}
