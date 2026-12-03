import Link from "next/link";
import { redirect } from "next/navigation";
import { getI18n } from "@/server/current-user";
import { formatPlatformDate, listingExpirationBoard } from "@/server/listing-term";
import { ExpirationSettingsForm, ExtendListingForm, UnlockQueue } from "@/components/expiration-admin";
import { listUnlockRequests } from "@/server/listing-unlock";

export default async function ListingExpirationPage() {
  const { user, t, locale } = await getI18n();
  if (!user?.permissions.includes("properties.review")) redirect("/admin");
  const [board, requests] = await Promise.all([listingExpirationBoard(), listUnlockRequests()]);
  const canSave = user.permissions.includes("settings.manage");
  const date = (value: Date | null) => formatPlatformDate(value, locale, board.terms.timezone);
  return (
    <div className="grid gap-6">
      <div>
        <p className="text-sm text-muted">{t("admin.properties")}</p>
        <h1 className="text-3xl font-semibold">{t("admin.expiration")}</h1>
      </div>
      <ExpirationSettingsForm {...board.terms} canSave={canSave} />
      <UnlockQueue rows={requests.map((row) => ({ id: row.id, days: row.days, amount: Number(row.amount), currency: row.currency, status: row.status, name: row.user.name, email: row.user.email }))} />
      <section className="grid gap-4 lg:grid-cols-3">
        <ListingColumn title={t("admin.activeListings")} rows={board.active} date={date} extend />
        <ListingColumn title={t("admin.expiringSoon")} rows={board.expiring} date={date} extend />
        <ListingColumn title={t("admin.expiredListings")} rows={board.expired} date={date} extend />
      </section>
      <section className="rounded-3xl border border-line bg-surface p-5">
        <h2 className="text-xl font-semibold">{t("admin.renewalHistory")}</h2>
        <div className="mt-3 grid gap-2 text-sm">
          {board.history.length === 0 && <p className="text-muted">{t("dash.emptyBucket")}</p>}
          {board.history.map((row) => (
            <p key={row.id}>
              <Link className="text-brand" href={`/admin/properties/${row.property.id}`}>{row.property.title}</Link>
              {" · "}{row.outcome}{" · "}{row.durationDays}{" · "}{date(row.expiresAt)}{" · "}{date(row.createdAt)}
            </p>
          ))}
        </div>
      </section>
    </div>
  );
}

function ListingColumn({
  title,
  rows,
  date,
  extend,
}: {
  title: string;
  rows: { id: string; title: string; expiresAt: Date | null; durationDays: number | null }[];
  date: (value: Date | null) => string;
  extend?: boolean;
}) {
  return (
    <section className="rounded-3xl border border-line bg-surface p-4">
      <h2 className="font-semibold">{title}</h2>
      <div className="mt-3 grid gap-3">
        {rows.length === 0 && <p className="text-sm text-muted">—</p>}
        {rows.map((row) => (
          <article key={row.id} className="text-sm">
            <Link className="font-medium text-brand" href={`/admin/properties/${row.id}`}>{row.title}</Link>
            <p className="text-muted">{row.durationDays ?? "—"} · {date(row.expiresAt) || "—"}</p>
            {extend && <ExtendListingForm id={row.id} />}
          </article>
        ))}
      </div>
    </section>
  );
}
