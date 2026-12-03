import { redirect } from "next/navigation";
import { getI18n } from "@/server/current-user";
import { getAccount } from "@/server/account";
import { AccountForm } from "@/components/admin-widgets";

export default async function SettingsPage() {
  const { user, t } = await getI18n();
  if (!user) redirect("/login");
  const account = await getAccount(user);
  return <div><h1 className="mb-4 text-3xl font-semibold">{t("dash.settings")}</h1><AccountForm account={account} /></div>;
}
