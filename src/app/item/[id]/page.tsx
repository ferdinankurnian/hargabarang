import { notFound } from "next/navigation";
import { fetchItem } from "@/app/actions";
import { ItemDetail } from "@/components/ItemDetail";

export default async function ItemPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  if (id === "new") {
    // handled by separate route, but safety
    notFound();
  }

  const item = await fetchItem(id);
  if (!item) notFound();

  return <ItemDetail item={item} />;
}
