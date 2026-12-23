import type { ComponentChildren, JSX } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import { useTheme } from "../../lib/theme";

const CLOSE_MS = 300;
const DRAG_CLOSE_THRESHOLD = 96;

export type DrawerSize = "full" | "fit";

export function drawerIconBtnClass(dark: boolean) {
  return `flex h-10 w-10 items-center justify-center rounded-full border ${
    dark ? "border-[#3c4b40] bg-[#202a23] text-[#d5e4d8]" : "border-[#dce8df] bg-white text-[#4d5e50]"
  }`;
}

export function CloseIcon() {
  return (
    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width={2}>
      <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
    </svg>
  );
}

export function DrawerIconButton({
  onClick,
  ariaLabel,
  className = "",
  children,
}: {
  onClick?: () => void;
  ariaLabel: string;
  className?: string;
  children: ComponentChildren;
}) {
  const { theme } = useTheme();
  return (
    <button
      type="button"
      onClick={onClick}
      className={`${drawerIconBtnClass(theme === "dark")} ${className}`}
      aria-label={ariaLabel}
    >
      {children}
    </button>
  );
}

export type DrawerProps = {
  open: boolean;
  onClose: () => void;
  onClosed?: () => void;
  title?: ComponentChildren;
  subtitle?: string;
  ariaLabel?: string;
  rightAction?: ComponentChildren;
  footer?: ComponentChildren;
  children: ComponentChildren;
  contentClassName?: string;
  panelClassName?: string;
  /** Fixed height of the header row (both handle and title block). Default `h-12`. */
  headerClassName?: string;
  /** `full` = 90dvh sheet. `fit` = grows with content up to 90dvh. */
  size?: DrawerSize;
  /** Drag handle down to dismiss. Default true. */
  draggable?: boolean;
};

export function Drawer({
  open,
  onClose,
  onClosed,
  title,
  subtitle,
  ariaLabel,
  rightAction,
  footer,
  children,
  contentClassName = "",
  panelClassName = "",
  headerClassName = "",
  size = "full",
  draggable = true,
}: DrawerProps) {
  const [mounted, setMounted] = useState(false);
  const [visible, setVisible] = useState(false);
  const [dragY, setDragY] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const { theme } = useTheme();
  const dark = theme === "dark";
  const onClosedRef = useRef(onClosed);
  const isDraggingRef = useRef(false);
  const dragStartYRef = useRef(0);
  const dragStartOffsetRef = useRef(0);
  onClosedRef.current = onClosed;

  useEffect(() => {
    if (open) {
      setMounted(true);
      setVisible(false);
      setDragY(0);
      setIsDragging(false);
      isDraggingRef.current = false;
      let raf2 = 0;
      const raf1 = requestAnimationFrame(() => {
        raf2 = requestAnimationFrame(() => setVisible(true));
      });
      const prev = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      return () => {
        cancelAnimationFrame(raf1);
        cancelAnimationFrame(raf2);
        document.body.style.overflow = prev;
      };
    }

    if (!mounted) return;

    setVisible(false);
    setIsDragging(false);
    isDraggingRef.current = false;
    const t = window.setTimeout(() => {
      setMounted(false);
      setDragY(0);
      onClosedRef.current?.();
    }, CLOSE_MS);
    return () => window.clearTimeout(t);
  }, [open, mounted]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  function onDragPointerDown(e: PointerEvent) {
    if (!draggable) return;
    const target = e.target as HTMLElement | null;
    if (target?.closest("button, a, input, textarea, select")) return;
    isDraggingRef.current = true;
    setIsDragging(true);
    dragStartYRef.current = e.clientY;
    dragStartOffsetRef.current = dragY;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  }

  function onDragPointerMove(e: PointerEvent) {
    if (!isDraggingRef.current) return;
    const delta = e.clientY - dragStartYRef.current;
    setDragY(Math.max(0, dragStartOffsetRef.current + delta));
  }

  function onDragPointerUp(e: PointerEvent) {
    if (!isDraggingRef.current) return;
    isDraggingRef.current = false;
    setIsDragging(false);
    (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
    if (dragY >= DRAG_CLOSE_THRESHOLD) {
      setDragY(0);
      onClose();
      return;
    }
    setDragY(0);
  }

  if (!mounted) return null;

  const titleContent: JSX.Element | null = title ? (
    subtitle ? (
      <div className="flex h-12 max-w-[55%] flex-col items-center justify-center gap-0.5 text-center">
        <h2 className="w-full truncate text-md font-semibold leading-snug">{title}</h2>
        <p className={`w-full truncate text-xs leading-snug ${dark ? "text-zinc-400" : "text-zinc-500"}`}>
          {subtitle}
        </p>
      </div>
    ) : (
      <div className="flex h-12 max-w-[55%] items-center justify-center text-center">
        <h2 className="w-full truncate text-lg font-semibold leading-snug">{title}</h2>
      </div>
    )
  ) : null;

  const panelHeightClass =
    size === "full" ? "h-[90dvh]" : "h-auto max-h-[90dvh]";
  const contentLayoutClass =
    size === "full"
      ? "min-h-0 flex-1 overflow-y-auto overscroll-contain"
      : "max-h-[calc(90dvh-7.5rem)] overflow-y-auto overscroll-contain";

  const panelTransform = visible ? `translateY(${dragY}px)` : "translateY(100%)";
  const panelTransition = isDragging ? "none" : "transform 300ms ease-out";
  const backdropOpacity = visible
    ? Math.max(0, 0.4 - dragY / 500)
    : 0;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center">
<button
        type="button"
        aria-label="Close"
        className="absolute inset-0 transition-opacity duration-300"
        style={{ backgroundColor: `rgba(0,0,0,${backdropOpacity})` }}
        onClick={onClose}
      />
      <div
        className={`relative z-10 flex w-full max-w-lg flex-col rounded-t-3xl shadow-2xl ${
          dark ? "bg-[#151b16] text-[#edf5ef]" : "bg-[#f6faf6] text-[#1b251e]"
        } ${panelHeightClass} ${panelClassName}`}
        style={{ transform: panelTransform, transition: panelTransition }}
        role="dialog"
        aria-modal="true"
        aria-label={ariaLabel ?? (typeof title === "string" ? title : undefined)}
      >
        <div
          className="shrink-0 touch-none select-none"
          onPointerDown={onDragPointerDown}
          onPointerMove={onDragPointerMove}
          onPointerUp={onDragPointerUp}
          onPointerCancel={onDragPointerUp}
        >
          <div className="flex flex-col items-center pb-1 pt-2">
            <div className={`h-[4px] w-10 rounded-full ${dark ? "bg-zinc-700" : "bg-zinc-300"}`} />
          </div>

          <div
            className={`relative flex shrink-0 items-center justify-center px-4 ${
              headerClassName || "h-12"
            } pb-3`}
          >
            <DrawerIconButton
              onClick={onClose}
              ariaLabel="Close"
              className="absolute left-4"
            >
              <CloseIcon />
            </DrawerIconButton>
            {titleContent}
            {rightAction ? <div className="absolute right-4">{rightAction}</div> : null}
          </div>
        </div>

        <div className={`px-4 pb-6 ${contentLayoutClass} ${contentClassName}`}>
          {children}
        </div>

        {footer ? <div className="shrink-0">{footer}</div> : null}
      </div>
    </div>
  );
}
