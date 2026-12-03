import Link from "next/link";
import { redirect } from "next/navigation";
import { getI18n } from "@/server/current-user";
import { listPosts } from "@/server/posts";
import { EmptyNote, StatusBadge } from "@/components/cards";
import { DeleteListingButton } from "@/components/listing-actions";

export default async function MyPromotions({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const params = await searchParams;
  const { user, t } = await getI18n();
  if (!user) redirect("/login");
  const result = await listPosts({ authorId: user.id, publicOnly: false, pageSize: 50 });
  return (
    <div>
      <div className="flex items-center justify-between"><h1 className="text-3xl font-semibold">{t("dash.promotions")}</h1><Link className="rounded-full bg-brand px-4 py-2 text-sm text-on-brand" href="/dashboard/promotions/new">{t("dash.newPromotion")}</Link></div>
      {params.submitted && <p className="mt-4 rounded-2xl bg-chip px-4 py-3 text-sm">{t("submitted.post")}</p>}
      <div className="mt-4 grid gap-3">
        {result.items.map((item) => (
          <article key={item.id} className="rounded-3xl p-4">
            <div className="flex items-center justify-between"><h2 className="font-semibold">{item.title}</h2><StatusBadge status={item.status} label={t(`status.${item.status}`)} /></div>
            <p className="text-sm text-muted">{t(`type.${item.type}`)} · {item.businessName}</p>
            {item.rejectionReason && <p className="mt-2 text-sm text-danger">{item.rejectionReason}</p>}
            <div className="mt-2"><DeleteListingButton endpoint={`/api/posts/${item.id}`} /></div>
          </article>
        ))}
        {!result.items.length && <EmptyNote text={t("dash.emptyBucket")} href="/dashboard/promotions/new" action={t("dash.newPromotion")} />}
      </div>
    </div>
  );
}
