import { useThemeColors } from "../../lib/theme";

export function StatGrid({
  items,
}: {
  items: { label: string; value: string }[];
}) {
  const { subtle, muted, heading } = useThemeColors();
  return (
    <div className="grid grid-cols-2 gap-3">
      {items.map((item) => (
        <div key={item.label} className={`rounded-2xl px-3 py-3 ${subtle}`}>
          <p className={`mb-2 text-xs ${muted}`}>{item.label}</p>
          <p className={`text-2xl font-semibold tabular-nums ${heading}`}>{item.value}</p>
        </div>
      ))}
    </div>
  );
}

export function memberLabel(
  m: {
    nickname?: string;
    displayName?: string;
    email?: string;
    userId: string;
    role: string;
  },
  ownerFallback = "Owner",
) {
  if (m.nickname?.trim()) return m.nickname.trim();
  if (m.displayName?.trim()) return m.displayName.trim();
  if (m.email?.trim()) return m.email.trim();
  return m.role === "owner" ? ownerFallback : m.userId.slice(0, 8);
}
