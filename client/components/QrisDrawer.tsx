import { useEffect, useState } from "preact/hooks";
import { useLocale } from "../lib/locale";
import { blobToDataUrl, getSnapshot, setSnapshot, snapshotKey } from "../lib/offline";
import { useActiveStoreId, useQrisDrawer, useStore } from "../lib/store";
import { useThemeColors } from "../lib/theme";
import { Drawer } from "./ui/Drawer";

export function QrisDrawer() {
  const storeId = useActiveStoreId();
  const store = useStore(storeId);
  const { qrisOpen, closeQris } = useQrisDrawer();
  const [cachedQris, setCachedQris] = useState("");
  const qrisUrl = store?.qrisUrl || cachedQris;
  const { muted, placeholderIcon } = useThemeColors();
  const { t } = useLocale();

  useEffect(() => {
    if (!storeId) return;
    void getSnapshot<string>(snapshotKey("qris", storeId)).then((value) => {
      if (value) setCachedQris(value);
    });
    if (store?.qrisUrl && !store.qrisUrl.startsWith("data:")) {
      void fetch(store.qrisUrl)
        .then((response) => response.blob())
        .then(blobToDataUrl)
        .then((value) => {
          setCachedQris(value);
          return setSnapshot(snapshotKey("qris", storeId), value);
        })
        .catch(() => undefined);
    }
  }, [storeId, store?.qrisUrl]);

  return (
    <Drawer
      open={qrisOpen}
      onClose={closeQris}
      title={t("qris.title")}
      contentClassName="flex flex-col items-center justify-center gap-4"
    >
      {qrisUrl ? (
        <div className="rounded-3xl bg-white p-3">
          <img
            src={qrisUrl}
            alt="QRIS"
            className="max-h-full max-w-full rounded-2xl object-contain"
          />
        </div>
      ) : (
        <div className="flex flex-col items-center gap-3 text-center">
          <svg
            className={`h-16 w-16 ${placeholderIcon}`}
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            stroke-width={1.5}
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 4h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z"
            />
          </svg>
          <p className={`text-sm ${muted}`}>{t("qris.notSet")}</p>
          <p className={`text-xs ${muted}`}>{t("qris.ownerHint")}</p>
        </div>
      )}
    </Drawer>
  );
}
