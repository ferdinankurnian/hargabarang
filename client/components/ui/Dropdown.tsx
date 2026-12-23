import type { ComponentChildren } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import { drawerIconBtnClass } from "./Drawer";
import { useTheme } from "../../lib/theme";

const CLOSE_MS = 120;

export type DropdownProps = {
  /** Content inside the trigger button (e.g. an icon). */
  trigger: ComponentChildren;
  /** Accessible label for the trigger button. */
  label?: string;
  /** Extra classes for the trigger button. */
  triggerClassName?: string;
  /** Menu content. Clicking anywhere inside closes the menu. */
  children: ComponentChildren;
  /** Which edge the menu aligns to. Default `right`. */
  align?: "left" | "right";
  /** Menu width class. Default `w-44`. */
  menuClassName?: string;
};

export function Dropdown({
  trigger,
  label = "Menu",
  triggerClassName = "",
  children,
  align = "right",
  menuClassName = "w-44",
}: DropdownProps) {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [visible, setVisible] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const { theme } = useTheme();
  const dark = theme === "dark";

  useEffect(() => {
    if (open) {
      setMounted(true);
      setVisible(false);
      let raf2 = 0;
      const raf1 = requestAnimationFrame(() => {
        raf2 = requestAnimationFrame(() => setVisible(true));
      });
      return () => {
        cancelAnimationFrame(raf1);
        cancelAnimationFrame(raf2);
      };
    }

    if (!mounted) return;
    setVisible(false);
    const t = window.setTimeout(() => setMounted(false), CLOSE_MS);
    return () => window.clearTimeout(t);
  }, [open, mounted]);

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      const target = e.target as Node | null;
      if (rootRef.current && target && !rootRef.current.contains(target)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("pointerdown", onPointer);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("pointerdown", onPointer);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        aria-label={label}
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className={`${drawerIconBtnClass(dark)} ${open ? (dark ? "bg-zinc-800" : "bg-zinc-100") : ""} ${triggerClassName}`}
      >
        {trigger}
      </button>
      {mounted ? (
        <div
          className={`absolute top-12 z-30 overflow-hidden rounded-2xl border py-1.5 shadow-xl shadow-zinc-900/10 transition-[transform,opacity] duration-150 ease-out ${
            dark ? "border-zinc-800 bg-zinc-900" : "border-zinc-200 bg-white"
          } ${align === "right" ? "right-0 origin-top-right" : "left-0 origin-top-left"} ${
            visible ? "scale-100 opacity-100" : "scale-95 opacity-0"
          } ${menuClassName}`}
          onClick={() => setOpen(false)}
        >
          {children}
        </div>
      ) : null}
    </div>
  );
}
