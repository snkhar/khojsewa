import { redirect } from "next/navigation";
import { getI18n } from "@/server/current-user";
import { listFavorites } from "@/server/properties";
import { EmptyNote, Pager, PropertyCard } from "@/components/cards";

export default async function SavedPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const params = await searchParams;
  const { user, t, locale } = await getI18n();
  if (!user) redirect("/login");
  const page = Math.max(1, Number(params.page) || 1);
  const result = await listFavorites(user, page, 12);
  return (
    <div>
      <h1 className="text-3xl font-semibold">{t("dash.saved")}</h1>
      <p className="mt-1 text-sm text-muted">{t("dash.savedSub")}</p>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        {result.items.map((item) => {
          const past = item.expiresAt != null && new Date(item.expiresAt).getTime() <= Date.now();
          const expired = item.status === "EXPIRED" || (item.status === "APPROVED" && past);
          const closed = !expired && item.status !== "APPROVED";
          const statusLabel = expired ? t("status.EXPIRED") : closed ? t("fav.unavailable") : undefined;
          return (
            <PropertyCard
              key={item.id}
              item={item}
              locale={locale}
              month={t("price.perMonth")}
              beds={t("card.beds")}
              baths={t("card.baths")}
              parking={t("card.parking")}
              rentLabel={t("card.rent")}
              saleLabel={t("card.sale")}
              viewLabel={t("card.viewDetails")}
              verifiedLabel={t("card.verified")}
              saved
              signedIn
              statusLabel={statusLabel}
              closed={closed}
            />
          );
        })}
      </div>
      {!result.items.length && <div className="mt-4"><EmptyNote text={t("fav.empty")} href="/properties" action={t("fav.browse")} /></div>}
      <Pager page={result.page} pageCount={result.pageCount} path="/dashboard/saved" params={params} />
    </div>
  );
}
