import Link from "next/link";
import { redirect } from "next/navigation";
import { getI18n } from "@/server/current-user";
import { adminInquiry } from "@/server/inquiries";
import { formatDate } from "@/lib/format";
import { AdminInquiryActions } from "./actions";

export default async function AdminInquiryPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { user, t, locale, settings } = await getI18n();
  if (!user) redirect("/login");
  if (!user.permissions.includes("properties.review") && !user.permissions.includes("reports.manage")) redirect("/admin");
  const row = await adminInquiry(user, id);
  return (
    <div>
      <Link href="/admin/inquiries" className="text-sm text-link">{t("inquiry.back")}</Link>
      <h1 className="mt-2 text-2xl font-semibold">{row.reference}</h1>
      <p className="text-sm text-muted">{row.user.name} → {row.property.owner.name}</p>
      <p className="text-sm"><Link className="text-link" href={`/property/${row.property.slug}`}>{row.property.title}</Link></p>
      <p className="text-xs text-muted">{t(`inquiry.status.${row.status}`)} · {formatDate(row.createdAt, locale, settings.timezone)} · {formatDate(row.updatedAt, locale, settings.timezone)}</p>
      <AdminInquiryActions id={row.id} />
      <div className="mt-4 grid gap-2">
        {row.messages.map((message) => (
          <article key={message.id} className="rounded-2xl border border-line bg-surface p-3 text-sm">
            <p className="text-xs text-muted">{message.sender.name} · {formatDate(message.createdAt, locale, settings.timezone)}</p>
            <p className="mt-1 whitespace-pre-wrap">{message.body}</p>
          </article>
        ))}
      </div>
    </div>
  );
}
