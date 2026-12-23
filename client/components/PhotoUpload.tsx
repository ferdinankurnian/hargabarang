import { useRef, useState } from "preact/hooks";
import { compressImage } from "../lib/image";
import { useLocale } from "../lib/locale";
import { useThemeColors } from "../lib/theme";
import { Button } from "./ui/Button";

type PhotoUploadProps = {
  currentUrl: string;
  onUpload: (url: string) => void;
  onError?: (message: string) => void;
  label?: string;
  emptyLabel?: string;
  showRemove?: boolean;
  className?: string;
  previewClassName?: string;
};

function blobToDataUrl(blob: Blob) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

export function PhotoUpload({
  currentUrl,
  onUpload,
  onError,
  label,
  emptyLabel,
  showRemove = true,
  className = "",
  previewClassName = "aspect-square",
}: PhotoUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const { muted, placeholder, placeholderIcon } = useThemeColors();
  const { t } = useLocale();

  const resolvedLabel = label ?? t("photo.label");
  const resolvedEmpty = emptyLabel ?? t("photo.take");

  async function handleChange(event: Event) {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) return;

    if (file.size > 8 * 1024 * 1024) {
      onError?.(t("photo.maxSize"));
      return;
    }

    setUploading(true);
    try {
      const compressed = await compressImage(file);
      if (typeof navigator !== "undefined" && !navigator.onLine) {
        onUpload(await blobToDataUrl(compressed));
        return;
      }
      const { createClient } = await import("lakebed/client");
      const client = createClient();
      const { url } = await client.storage.upload(compressed, { public: true });
      onUpload(url);
    } catch {
      try {
        const compressed = await compressImage(file);
        onUpload(await blobToDataUrl(compressed));
      } catch {
        onError?.(t("photo.processFailed"));
      }
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <div className={`flex flex-col gap-2 ${className}`}>
      {resolvedLabel ? <span className={`text-sm font-medium ${muted}`}>{resolvedLabel}</span> : null}
      <div className={`relative overflow-hidden rounded-2xl ${placeholder} ${previewClassName}`}>
        {currentUrl ? (
          <img src={currentUrl} alt="Preview" className="h-full w-full object-cover" />
        ) : (
          <div className={`flex h-full w-full flex-col items-center justify-center gap-2 ${placeholderIcon}`}>
            <svg className="h-9 w-9" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width={1.5}>
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z"
              />
              <path stroke-linecap="round" stroke-linejoin="round" d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
            <span className="text-sm">{uploading ? t("common.uploading") : resolvedEmpty}</span>
          </div>
        )}
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          capture="environment"
          onChange={handleChange}
          disabled={uploading}
          className="absolute inset-0 cursor-pointer opacity-0 disabled:cursor-wait"
        />
      </div>
      {currentUrl && showRemove ? (
        <Button
          variant="textDanger"
          className="self-start px-0"
          onClick={() => onUpload("")}
        >
          {t("photo.remove")}
        </Button>
      ) : null}
    </div>
  );
}
