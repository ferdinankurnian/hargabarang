import type { JSX } from "preact";
import { useThemeColors } from "../../lib/theme";

export function Card({
  className = "",
  children,
  ...rest
}: JSX.IntrinsicElements["section"]) {
  const { card } = useThemeColors();
  return (
    <section className={`rounded-[1.75rem] p-5 shadow-[0_5px_20px_rgba(30,70,45,0.055)] ${card} ${className}`} {...rest}>
      {children}
    </section>
  );
}
