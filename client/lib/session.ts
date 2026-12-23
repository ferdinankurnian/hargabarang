import type { MyStore, StoreInfo } from "../../shared/types";
import { lakebed } from "./lakebed";

export function useSession() {
  const myStores = lakebed.useQuery<MyStore[]>("myStores");
  const activeStoreId = lakebed.useQuery<string | null>("activeStoreId");
  const store = lakebed.useQuery<StoreInfo | null>(
    "store",
    typeof activeStoreId === "string" ? { storeId: activeStoreId } : undefined,
  );

  const isLoading =
    myStores === undefined ||
    activeStoreId === undefined ||
    (activeStoreId !== null && store === undefined);

  return {
    myStores,
    activeStoreId,
    store,
    isLoading,
  };
}
