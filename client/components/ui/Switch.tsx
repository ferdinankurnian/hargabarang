import { useTheme } from "../../lib/theme";

type SwitchProps = {
  checked: boolean;
  onChange: () => void;
  label?: string;
};

export function Switch({ checked, onChange, label }: SwitchProps) {
  const { theme } = useTheme();
  const dark = theme === "dark";
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={onChange}
      className={`relative inline-flex h-7 w-12 shrink-0 appearance-none items-center rounded-full border-0 p-0 outline-none transition-colors ${
        checked ? (dark ? "bg-[#a5d8b8]" : "bg-[#286b50]") : dark ? "bg-[#59665b]" : "bg-[#cbd8ce]"
      }`}
    >
      <span
        className={`pointer-events-none absolute left-0.5 h-6 w-6 rounded-full bg-white shadow transition-transform ${
          checked ? "translate-x-5" : "translate-x-0"
        }`}
      />
    </button>
  );
}
