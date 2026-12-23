import { useEffect, useState } from "preact/hooks";
import type { Member } from "../../shared/types";
import { memberLabel } from "./settings/StatGrid";
import { useLocale } from "../lib/locale";
import { useStore, useStoreActions } from "../lib/store";
import { useThemeColors } from "../lib/theme";
import { Drawer } from "./ui/Drawer";
import { Button } from "./ui/Button";
import { Switch } from "./ui/Switch";

type MemberDrawerProps = {
  member: Member | null;
  open: boolean;
  onClose: () => void;
  storeId: string;
};

export function MemberDrawer({ member, open, onClose, storeId }: MemberDrawerProps) {
  const store = useStore(storeId);
  const { updateMember, removeMember } = useStoreActions();
  const { card, muted, heading, input } = useThemeColors();
  const { t } = useLocale();
  const [nickname, setNickname] = useState("");
  const [canEdit, setCanEdit] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!member) return;
    setNickname(member.nickname ?? "");
    const legacyDefault = store?.employeeCanEdit === "true";
    setCanEdit(
      member.canEditItems === "true" ||
        (member.canEditItems !== "false" && legacyDefault),
    );
  }, [member, store?.employeeCanEdit]);

  const subtitle = member?.email || member?.displayName || undefined;

  async function handleSave() {
    if (!member) return;
    setBusy(true);
    try {
      await updateMember(storeId, member.userId, nickname, canEdit);
      onClose();
    } finally {
      setBusy(false);
    }
  }

  async function handleRemove() {
    if (!member) return;
    if (!confirm(t("member.removeConfirm"))) return;
    setBusy(true);
    try {
      await removeMember(storeId, member.userId);
      onClose();
    } finally {
      setBusy(false);
    }
  }

  return (
    <Drawer
      open={open && member !== null}
      onClose={onClose}
      title={member ? memberLabel(member, t("role.owner")) : t("member.employee")}
      subtitle={subtitle}
      size="fit"
      ariaLabel={t("member.settings")}
    >
      {member ? (
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label className={`text-xs font-medium ${muted}`}>{t("member.nickname")}</label>
            <input
              value={nickname}
              onInput={(e) => setNickname((e.target as HTMLInputElement).value)}
              placeholder={t("member.nicknamePlaceholder")}
              className={`rounded-xl border px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[#478260] ${input}`}
            />
            <p className={`text-xs ${muted}`}>{t("member.nicknameHint")}</p>
          </div>

          <div className={`flex items-center justify-between rounded-xl px-3 py-3 ${card}`}>
            <div>
              <p className={`text-sm font-medium ${heading}`}>{t("member.canEdit")}</p>
              <p className={`text-xs ${muted}`}>{t("member.canEditHint")}</p>
            </div>
            <Switch
              checked={canEdit}
              onChange={() => setCanEdit((v) => !v)}
              label={t("member.canEdit")}
            />
          </div>

          <Button className="w-full" onClick={() => void handleSave()} disabled={busy}>
            {busy ? t("common.saving") : t("member.saveChanges")}
          </Button>

          <Button
            variant="dangerOutline"
            className="w-full"
            onClick={() => void handleRemove()}
            disabled={busy}
          >
            {t("member.remove")}
          </Button>
        </div>
      ) : null}
    </Drawer>
  );
}
