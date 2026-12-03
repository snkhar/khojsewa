import { redirect } from "next/navigation";
import { getI18n } from "@/server/current-user";
import { getAllSettings } from "@/server/settings";
import { BannerForm, SettingsForm } from "@/components/admin-widgets";
import { PwaSettingsForm } from "@/components/pwa-admin";
import { readPwa } from "@/server/pwa";

export default async function WebsiteSettingsPage() {
  const { user, t } = await getI18n();
  if (!user?.permissions.includes("settings.manage")) redirect("/admin");
  const settings = await getAllSettings();
  return (
    <div className="space-y-8">
      <h1 className="text-3xl font-semibold">{t("admin.settings")}</h1>
      <PwaSettingsForm initial={readPwa(settings.pwa_config)} />
      <SettingsForm initial={settings} />
      <section>
        <h2 className="mb-3 text-xl font-semibold">{t("section.banners")}</h2>
        <BannerForm />
      </section>
    </div>
  );
}
