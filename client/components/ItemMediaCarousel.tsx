import type { ItemWithVariants } from "../../shared/types";
import { useState } from "preact/hooks";
import { useThemeColors } from "../lib/theme";
import { IconButton } from "./ui/Button";

type Props = {
  item: ItemWithVariants;
  activeVariantId: string | null;
  onVariantChange: (variantId: string | null) => void;
};

export function ItemMediaCarousel({ item, activeVariantId, onVariantChange }: Props) {
  const { placeholder, placeholderIcon, muted } = useThemeColors();
  const variants = item.variants ?? [];
  const slides = [
    { id: null as string | null, url: item.foto, label: item.nama },
    ...variants.map((variant) => ({ id: variant.id, url: variant.foto, label: variant.namaVarian })),
  ];
  const activeIndex = Math.max(0, slides.findIndex((slide) => slide.id === activeVariantId));
  const [touchStartX, setTouchStartX] = useState<number | null>(null);

  function move(step: number) {
    const next = (activeIndex + step + slides.length) % slides.length;
    onVariantChange(slides[next].id);
  }

  function handleTouchStart(event: TouchEvent) {
    setTouchStartX(event.touches[0]?.clientX ?? null);
  }

  function handleTouchEnd(event: TouchEvent) {
    const startX = touchStartX;
    setTouchStartX(null);
    const endX = event.changedTouches[0]?.clientX;
    if (startX === null || endX === undefined) return;
    const distance = endX - startX;
    if (Math.abs(distance) < 40) return;
    move(distance < 0 ? 1 : -1);
  }

  return (
    <div className="flex flex-col gap-2">
      <div
        className={`relative aspect-[3/4] touch-pan-y overflow-hidden rounded-2xl ${placeholder}`}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        <div
          className="flex h-full transition-transform duration-300 ease-out"
          style={{ transform: `translateX(-${activeIndex * 100}%)` }}
        >
          {slides.map((slide) => (
            <div key={slide.id ?? "item"} className="flex h-full min-w-full flex-none items-center justify-center">
              {slide.url ? (
                <img src={slide.url} alt={`${item.nama} - ${slide.label}`} className="h-full w-full object-contain" />
              ) : (
                <div className={`flex h-full w-full flex-col items-center justify-center gap-2 ${placeholderIcon}`}>
                  <svg className="h-16 w-16" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width={1.5}>
                    <path stroke-linecap="round" stroke-linejoin="round" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7v10l8 4m0-10v10" />
                  </svg>
                  <span className={`text-xs ${muted}`}>Belum ada foto</span>
                </div>
              )}
            </div>
          ))}
        </div>
        {slides.length > 1 ? (
          <>
            <IconButton variant="outline" className="absolute left-3 top-1/2 -translate-y-1/2 shadow-sm" onClick={() => move(-1)} aria-label="Foto sebelumnya">
              <span aria-hidden="true">‹</span>
            </IconButton>
            <IconButton variant="outline" className="absolute right-3 top-1/2 -translate-y-1/2 shadow-sm" onClick={() => move(1)} aria-label="Foto berikutnya">
              <span aria-hidden="true">›</span>
            </IconButton>
          </>
        ) : null}
      </div>
      {slides.length > 1 ? (
        <div className="flex items-center justify-center gap-1.5" aria-label="Navigasi foto">
          {slides.map((slide, index) => (
            <button
              key={slide.id ?? "item"}
              type="button"
              onClick={() => onVariantChange(slide.id)}
              className={`h-1.5 rounded-full transition-all ${index === activeIndex ? "w-5 bg-[#286b50]" : "w-1.5 bg-zinc-300"}`}
              aria-label={`Tampilkan ${slide.label}`}
            />
          ))}
        </div>
      ) : null}
    </div>
  );
}
