import type { Metadata } from "next";
import { getI18n } from "@/server/current-user";
import { listBusinessCategories } from "@/server/catalog";
import { VideoForm } from "@/components/video-form";

export async function generateMetadata(): Promise<Metadata> {
  const { settings } = await getI18n();
  return { title: settings.videoHeadline, description: settings.videoDescription };
}

export default async function RequestVideoPage() {
  const { settings } = await getI18n();
  const categories = await listBusinessCategories();
  return (
    <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 lg:grid-cols-[.8fr_1.1fr]">
      <div>
        <h1 className="text-4xl font-semibold tracking-tight">{settings.videoHeadline}</h1>
        <p className="mt-4 text-lg text-muted">{settings.videoDescription}</p>
      </div>
      <VideoForm price={settings.videoPrice} currency={settings.currency} categories={categories} />
    </div>
  );
}
