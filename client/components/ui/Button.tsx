import type { JSX } from "preact";
import { Link } from "lakebed/client";
import { useTheme } from "../../lib/theme";

const base =
  "relative inline-flex select-none items-center justify-center gap-2 font-medium transition-[transform,background-color] active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50";

export type ButtonVariant =
  | "primary"
  | "outline"
  | "ghost"
  | "dangerOutline"
  | "danger"
  | "textDanger"
  | "textTeal"
  | "textDefault";

export type ButtonSize = "xs" | "sm" | "md" | "lg" | "pill";

const variantClasses: Record<ButtonVariant, { light: string; dark: string }> = {
  primary: {
    light: "bg-[#286b50] text-white active:bg-[#1e513b]",
    dark: "bg-[#a5d8b8] text-[#123d2c] active:bg-[#8fc9a5]",
  },
  outline: {
    light: "border border-[#dce8df] bg-white text-[#35483a] active:bg-[#e8f3eb]",
    dark: "border border-[#3c4b40] bg-[#202a23] text-[#e8f3eb] active:bg-[#2a352d]",
  },
  ghost: {
    light: "bg-[#e8f3eb] text-[#26392d] active:bg-[#dce8df]",
    dark: "bg-[#2a352d] text-[#edf5ef] active:bg-[#3c4b40]",
  },
  dangerOutline: {
    light: "border border-red-200 text-red-600 active:bg-red-50",
    dark: "border border-red-900 text-red-400 active:bg-red-950",
  },
  danger: {
    light: "bg-red-600 text-white active:bg-red-700",
    dark: "bg-red-600 text-white active:bg-red-500",
  },
  textDanger: {
    light: "text-red-600 active:opacity-70",
    dark: "text-red-400 active:opacity-70",
  },
  textTeal: {
    light: "text-[#286b50] active:opacity-70",
    dark: "text-[#a5d8b8] active:opacity-70",
  },
  textDefault: {
    light: "text-zinc-900 active:opacity-70",
    dark: "text-zinc-100 active:opacity-70",
  },
};

/** Light-mode variant classes, kept for anything that still expects a flat map. */
export const buttonVariants: Record<ButtonVariant, string> = Object.fromEntries(
  Object.entries(variantClasses).map(([key, value]) => [key, value.light]),
) as Record<ButtonVariant, string>;

export const buttonSizes: Record<ButtonSize, string> = {
  xs: "rounded-lg px-2.5 py-1.5 text-xs",
  sm: "rounded-xl px-4 py-2 text-sm",
  md: "rounded-2xl px-2 py-3 text-sm",
  lg: "rounded-2xl px-2 py-3.5 text-base",
  pill: "rounded-full px-5 py-2.5 text-sm",
};

export type ButtonProps = {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Render as a router Link instead of a button. */
  to?: string;
} & Omit<JSX.IntrinsicElements["button"], "to">;

export function Button({
  variant = "primary",
  size = "md",
  to,
  className = "",
  ...rest
}: ButtonProps) {
  const { theme } = useTheme();
  const variantClass = variantClasses[variant][theme === "dark" ? "dark" : "light"];
  const classes = `${base} ${variantClass} ${buttonSizes[size]} ${className}`;
  if (to) {
    const { onClick, disabled, type: _type, ...linkRest } = rest;
    return (
      <Link to={to} className={classes} onClick={onClick}>
        {linkRest.children}
      </Link>
    );
  }
  return <button type="button" className={classes} {...rest} />;
}

const iconVariantClasses = {
  ghost: {
    light: "bg-[#e8f3eb] text-[#26392d] active:bg-[#dce8df]",
    dark: "bg-[#2a352d] text-[#edf5ef] active:bg-[#3c4b40]",
  },
  primary: {
    light: "bg-[#286b50] text-white active:bg-[#1e513b]",
    dark: "bg-[#a5d8b8] text-[#123d2c] active:bg-[#8fc9a5]",
  },
  outline: {
    light: "border border-[#dce8df] bg-white text-[#35483a] active:bg-[#e8f3eb]",
    dark: "border border-[#3c4b40] bg-[#202a23] text-[#e8f3eb] active:bg-[#2a352d]",
  },
} as const;

export type IconButtonVariant = keyof typeof iconVariantClasses;

export function IconButton({
  variant = "ghost",
  to,
  className = "",
  ...rest
}: { variant?: IconButtonVariant; to?: string } & Omit<
  JSX.IntrinsicElements["button"],
  "variant"
>) {
  const { theme } = useTheme();
  const variantClass = iconVariantClasses[variant][theme === "dark" ? "dark" : "light"];
  const classes = `${base} h-9 w-9 rounded-full ${variantClass} ${className}`;
  if (to) {
    const { onClick, type: _type, ...linkRest } = rest;
    return (
      <Link to={to} className={classes} onClick={onClick}>
        {linkRest.children}
      </Link>
    );
  }
  return <button type="button" className={classes} {...rest} />;
}
