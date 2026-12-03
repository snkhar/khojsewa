import { redirect } from "next/navigation";
import { getI18n } from "@/server/current-user";
import { listSponsorships } from "@/server/sponsored";
import { SponsorshipToggle } from "@/components/admin-widgets";

export default async function SponsoredPage() {
  const { user, t } = await getI18n();
  if (!user?.permissions.includes("ads.manage")) redirect("/admin");
  const items = await listSponsorships();
  return (
    <div>
      <h1 className="text-3xl font-semibold">{t("admin.sponsored")}</h1>
      <div className="mt-4 grid gap-3">
        {items.map((item) => (
          <article key={item.id} className="rounded-3xl border border-line bg-surface p-4 text-sm">
            <p className="font-medium">{t(`placement.${item.placement}`)} · {t(`priority.${item.priority}`)}</p>
            <p className="text-muted">{item.targetType} · {item.isActive ? t("admin.active") : t("status.SUSPENDED")}</p>
            <p>{t("admin.impressions")} {item.impressions} · {t("admin.clicks")} {item.clicks}</p>
            <div className="mt-2"><SponsorshipToggle item={{ id: item.id, targetType: item.targetType, targetId: item.targetId, placement: item.placement, priority: item.priority, startDate: item.startDate.toISOString(), endDate: item.endDate.toISOString(), isActive: item.isActive }} /></div>
          </article>
        ))}
      </div>
    </div>
  );
}
