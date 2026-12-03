import Link from "next/link";
import { redirect } from "next/navigation";
import { getI18n } from "@/server/current-user";
import { listProperties } from "@/server/properties";
import { prisma } from "@/lib/prisma";
import { listPropertyCategories } from "@/server/catalog";
import { StatusBadge, Pager } from "@/components/cards";
import { ReviewActions } from "@/components/review-actions";
import { BulkCheck, BulkScope } from "@/components/bulk-actions";
import { DeleteListingButton } from "@/components/listing-actions";
import { formatDate, formatMoney } from "@/lib/format";
import type { ListingStatus, ListingType } from "@prisma/client";

const statuses: ListingStatus[] = ["PENDING", "APPROVED", "REJECTED", "SUSPENDED", "DRAFT", "EXPIRED"];

export default async function AdminProperties({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const params = await searchParams;
  const { user, t, locale, settings } = await getI18n();
  if (!user?.permissions.includes("properties.review")) redirect("/admin");
  const status = statuses.includes(params.status as ListingStatus) ? (params.status as ListingStatus) : undefined;
  const listingType = params.type === "RENT" || params.type === "SALE" ? params.type as ListingType : undefined;
  const [result, categories] = await Promise.all([
    listProperties({ publicOnly: false, status, listingType, category: params.category, q: params.q, page: params.page ? Number(params.page) : 1, pageSize: 20 }),
    listPropertyCategories(),
  ]);
  const owners = await prisma.property.findMany({
    where: { id: { in: result.items.map((item) => item.id) } },
    select: { id: true, owner: { select: { name: true, email: true } } },
  });
  const ownerOf = new Map(owners.map((row) => [row.id, row.owner]));
  return (
    <div>
      <h1 className="text-3xl font-semibold">{t("admin.properties")}</h1>
      <form className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        <input name="q" defaultValue={params.q} placeholder={t("admin.searchProperties")} className="rounded-2xl border border-line bg-surface px-3 py-2 text-sm" />
        <select name="type" defaultValue={params.type || ""} className="rounded-2xl border border-line bg-surface px-3 py-2 text-sm">
          <option value="">{t("common.all")}</option>
          <option value="RENT">{t("nav.rent")}</option>
          <option value="SALE">{t("card.sale")}</option>
        </select>
        <select name="category" defaultValue={params.category || ""} className="rounded-2xl border border-line bg-surface px-3 py-2 text-sm">
          <option value="">{t("common.all")}</option>
          {categories.map((category) => <option key={category.id} value={category.slug}>{locale === "en" ? category.nameEn : category.nameNe}</option>)}
        </select>
        {status && <input type="hidden" name="status" value={status} />}
        <button className="rounded-full bg-brand px-4 py-2 text-sm text-on-brand" type="submit">{t("common.search")}</button>
      </form>
      <div className="mt-3 flex flex-wrap gap-2 text-sm">
        <Link className="rounded-full bg-chip px-3 py-1" href="/admin/properties">{t("common.all")}</Link>
        {statuses.map((item) => <Link key={item} className={`rounded-full px-3 py-1 ${status === item ? "bg-brand text-on-brand" : "bg-chip"}`} href={`/admin/properties?status=${item}`}>{t(`status.${item}`)}</Link>)}
      </div>
      <BulkScope
        kind="property"
        ids={result.items.map((item) => item.id)}
        actions={[
          { id: "approve", label: t("admin.approve") },
          { id: "reject", label: t("admin.reject"), reason: true },
          { id: "request_info", label: t("admin.requestInfo"), reason: true },
          { id: "suspend", label: t("admin.suspend"), reason: true },
          { id: "restore", label: t("admin.restore") },
          { id: "expire", label: t("admin.expire") },
          { id: "feature", label: t("admin.feature") },
          { id: "unfeature", label: t("admin.unfeature") },
        ]}
      >
      <div className="mt-4 grid gap-3">
        {result.items.map((item) => {
          const owner = ownerOf.get(item.id);
          return (
            <article key={item.id} className="rounded-3xl border border-line bg-surface p-4">
              <div className="flex gap-3">
                <BulkCheck id={item.id} />
                {item.coverUrl ? <img src={item.coverUrl} alt="" className="h-16 w-20 shrink-0 rounded-xl object-cover" /> : <span className="grid h-16 w-20 shrink-0 place-items-center rounded-xl bg-chip text-xs text-muted">—</span>}
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="font-semibold">{item.title}</h2><StatusBadge status={item.status} label={t(`status.${item.status}`)} /></div>
                  <p className="truncate text-xs text-muted">{item.id}</p>
                  <p className="text-sm text-muted">{item.listingType} · {locale === "en" ? item.category.nameEn : item.category.nameNe} · {formatMoney(item.price, item.currency, locale)}</p>
                  <p className="text-sm">{t("admin.owner")}: {owner?.name} · {owner?.email}</p>
                  <p className="text-xs text-muted">{t("admin.submitted")} {formatDate(item.createdAt, locale, settings.timezone)}{item.expiresAt ? ` · ${formatDate(item.expiresAt, locale, settings.timezone)}` : ""}</p>
                </div>
              </div>
              <div className="mt-3"><ReviewActions endpoint={`/api/properties/${item.id}/review`} featured /></div>
              <div className="mt-2 flex flex-wrap gap-3 text-sm">
                <Link className="text-brand" href={`/admin/properties/${item.id}`}>{t("common.view")}</Link>
                <Link className="text-brand" href={`/property/${item.slug}`}>{t("card.viewDetails")}</Link>
                <Link className="text-brand" href={`/dashboard/properties/${item.id}/edit`}>{t("common.edit")}</Link>
                <DeleteListingButton endpoint={`/api/properties/${item.id}`} />
              </div>
            </article>
          );
        })}
        {!result.items.length && <p className="text-sm text-muted">{t("empty.results")}</p>}
      </div>
      </BulkScope>
      <Pager page={result.page} pageCount={result.pageCount} path="/admin/properties" params={params} />
    </div>
  );
}
