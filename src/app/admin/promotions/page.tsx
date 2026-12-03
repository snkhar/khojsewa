import { redirect } from "next/navigation";
import { getI18n } from "@/server/current-user";
import { listPosts } from "@/server/posts";
import { StatusBadge } from "@/components/cards";
import { ReviewActions } from "@/components/review-actions";
import { BulkCheck, BulkScope } from "@/components/bulk-actions";
import { DeleteListingButton } from "@/components/listing-actions";

export default async function AdminPromotions() {
  const { user, t } = await getI18n();
  if (!user?.permissions.includes("posts.review")) redirect("/admin");
  const result = await listPosts({ publicOnly: false, pageSize: 50 });
  return (
    <div>
      <h1 className="text-3xl font-semibold">{t("admin.promotions")}</h1>
      <BulkScope
        kind="post"
        ids={result.items.map((item) => item.id)}
        actions={[
          { id: "approve", label: t("admin.approve") },
          { id: "reject", label: t("admin.reject"), reason: true },
          { id: "request_info", label: t("admin.requestInfo"), reason: true },
          { id: "suspend", label: t("admin.suspend") },
          { id: "restore", label: t("admin.restore") },
          { id: "expire", label: t("admin.expire") },
        ]}
      >
      <div className="mt-4 grid gap-3">
        {result.items.map((item) => (
          <article key={item.id} className="rounded-3xl border border-line bg-surface p-4">
            <div className="flex items-center justify-between gap-3"><BulkCheck id={item.id} /><h2 className="min-w-0 flex-1 font-semibold">{item.title}</h2><StatusBadge status={item.status} label={t(`status.${item.status}`)} /></div>
            <p className="text-sm text-muted">{item.businessName}</p>
            <div className="mt-3 flex flex-wrap items-center gap-3"><ReviewActions endpoint={`/api/posts/${item.id}/review`} /><DeleteListingButton endpoint={`/api/posts/${item.id}`} /></div>
          </article>
        ))}
      </div>
      </BulkScope>
    </div>
  );
}
