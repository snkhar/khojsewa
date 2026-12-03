import Link from "next/link";
import { redirect } from "next/navigation";
import { getI18n } from "@/server/current-user";
import { listBusinesses } from "@/server/businesses";
import { EmptyNote, StatusBadge } from "@/components/cards";
import { DeleteListingButton } from "@/components/listing-actions";

export default async function MyBusinesses({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const params = await searchParams;
  const { user, t } = await getI18n();
  if (!user) redirect("/login");
  const result = await listBusinesses({ ownerId: user.id, publicOnly: false, pageSize: 50 });
  return (
    <div>
      <div className="flex items-center justify-between"><h1 className="text-3xl font-semibold">{t("dash.businesses")}</h1><Link className="rounded-full bg-brand px-4 py-2 text-sm text-on-brand" href="/dashboard/businesses/new">{t("dash.newBusiness")}</Link></div>
      {params.submitted && <p className="mt-4 rounded-2xl bg-chip px-4 py-3 text-sm">{t("submitted.business")}</p>}
      <div className="mt-4 grid gap-3">
        {result.items.map((item) => (
          <article key={item.id} className="rounded-3xl p-4">
            <div className="flex items-center justify-between"><h2 className="font-semibold">{item.name}</h2><StatusBadge status={item.status} label={t(`status.${item.status}`)} /></div>
            {item.rejectionReason && <p className="mt-2 text-sm text-danger">{item.rejectionReason}</p>}
            <div className="mt-2 flex gap-3 text-sm"><Link className="text-brand" href={`/dashboard/businesses/${item.id}/edit`}>{t("common.edit")}</Link><DeleteListingButton endpoint={`/api/businesses/${item.id}`} /></div>
          </article>
        ))}
        {!result.items.length && <EmptyNote text={t("dash.emptyBucket")} href="/dashboard/businesses/new" action={t("dash.newBusiness")} />}
      </div>
    </div>
  );
}
