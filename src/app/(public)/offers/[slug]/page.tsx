import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getI18n } from "@/server/current-user";
import { getPost } from "@/server/posts";
import { formatDate, placeName } from "@/lib/format";
import { Gallery } from "@/components/gallery";
import { ReportBox, ShareButton } from "@/components/listing-actions";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const { user } = await getI18n();
  const post = await getPost(slug, user);
  if (!post) return {};
  return { title: post.title, description: post.excerpt };
}

export default async function OfferPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { t, locale, user, settings } = await getI18n();
  const post = await getPost(slug, user, true);
  if (!post) notFound();
  return (
    <article className="mx-auto max-w-3xl px-4 py-8">
      <p className="text-sm text-muted">{t(`type.${post.type}`)}</p>
      <h1 className="mt-1 text-3xl font-semibold">{post.title}</h1>
      <p className="mt-2 text-sm text-muted">
        <Link className="text-brand" href={`/business/${post.businessSlug}`}>{post.businessName}</Link>
        {post.city ? ` · ${placeName(locale, post.city)}` : ""}
        {post.endDate ? ` · ${formatDate(post.endDate, locale, settings.timezone)}` : ""}
      </p>
      {post.isSponsored && <p className="mt-3 inline-flex rounded-full bg-sponsored px-3 py-1 text-xs text-sponsored-ink">{t("card.sponsored")}</p>}
      <div className="mt-5"><Gallery images={post.images.map((image) => ({ ...image, isVideo: false }))} title={post.title} /></div>
      <p className="mt-5 whitespace-pre-wrap leading-7">{post.description}</p>
      {post.videoUrl && <video src={post.videoUrl} controls className="mt-4 w-full rounded-3xl" />}
      <div className="mt-4 flex flex-wrap gap-3">
        {post.ctaUrl && post.ctaLabel && <a className="rounded-full bg-brand px-4 py-2 text-sm text-on-brand" href={post.ctaUrl}>{post.ctaLabel}</a>}
        {post.contactPhone && <a className="rounded-full border border-line px-4 py-2 text-sm" href={`tel:${post.contactPhone}`}>{post.contactPhone}</a>}
        <ShareButton path={`/offers/${post.slug}`} />
      </div>
      {user && <div className="mt-4"><ReportBox targetType="BUSINESS_POST" targetId={post.id} /></div>}
    </article>
  );
}
