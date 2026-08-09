import { fetchStats } from "@/app/actions";
import { SettingsClient } from "@/components/SettingsClient";

export default async function SettingsPage() {
  const stats = await fetchStats();
  return <SettingsClient initialStats={stats} />;
}
