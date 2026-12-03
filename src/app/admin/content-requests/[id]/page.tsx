import { notFound, redirect } from "next/navigation";
import { getI18n } from "@/server/current-user";
import { getContentRequest } from "@/server/content-requests";
import { prisma } from "@/lib/prisma";
import { RequestEditor } from "@/components/admin-widgets";
import { formatMoney } from "@/lib/format";
import { videoLabelKey } from "@/lib/video-labels";

export default async function AdminRequestPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { user, t, locale } = await getI18n();
  if (!user?.permissions.includes("content.manage")) redirect("/admin");
  const request = await getContentRequest(user, id).catch(() => null);
  if (!request) notFound();
  const members = await prisma.user.findMany({ where: { status: "ACTIVE", deletedAt: null, role: { key: "admin" } }, select: { id: true, name: true } });
  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_.9fr]">
      <article className="rounded-3xl border border-line bg-surface p-5 text-sm leading-6">
        <h1 className="text-2xl font-semibold">{request.businessName}</h1>
        <p>{request.requestCode}</p>
        <p>{request.contactName} · <a className="text-brand" href={`tel:${request.phone}`}>{request.phone}</a> {request.whatsapp ? `· ${request.whatsapp}` : ""}</p>
        {request.contactEmail && <p><a className="text-brand" href={`mailto:${request.contactEmail}`}>{request.contactEmail}</a></p>}
        <p>{(videoLabelKey("promo", request.category) ? t(videoLabelKey("promo", request.category)) : request.category)} · {request.location}</p>
        {request.videoStyle && <p>{videoLabelKey("style", request.videoStyle) ? t(videoLabelKey("style", request.videoStyle)) : request.videoStyle}</p>}
        {request.preferredTime && <p>{videoLabelKey("contact", request.preferredTime) ? t(videoLabelKey("contact", request.preferredTime)) : request.preferredTime}</p>}
        <p className="mt-2 whitespace-pre-wrap">{request.offering}</p>
        {request.message && <p className="mt-2">{request.message}</p>}
        <p className="mt-2">{formatMoney(request.listedPrice, request.currency, locale)}</p>
        <div className="mt-3 flex flex-wrap gap-2">{request.imageUrls.map((url) => <img key={url} src={url} alt="" className="h-20 w-20 rounded-xl object-cover" />)}</div>
      </article>
      <RequestEditor request={request} members={members} />
      <p className="sr-only">{t("admin.requests")}</p>
    </div>
  );
}
