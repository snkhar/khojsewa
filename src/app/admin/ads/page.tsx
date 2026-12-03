import { redirect } from "next/navigation";
import { getI18n } from "@/server/current-user";
import { approvedOptions } from "@/server/sponsored";
import { SponsorForm } from "@/components/admin-widgets";

export default async function AdsPage() {
  const { user, t } = await getI18n();
  if (!user?.permissions.includes("ads.manage")) redirect("/admin");
  const options = await approvedOptions();
  return <div><h1 className="mb-4 text-3xl font-semibold">{t("admin.ads")}</h1><SponsorForm options={options} /></div>;
}
