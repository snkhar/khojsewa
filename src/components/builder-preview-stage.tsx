"use client";

import { useEffect, useState, type ComponentProps } from "react";
import { HomeBlocks } from "@/components/home-blocks";
import { MobileDock, SiteFooter, SiteHeader } from "@/components/chrome";
import { layoutCss, type LayoutConfig } from "@/lib/builder-config";
import { useI18n } from "@/components/providers";

type StageProps = {
  initial: LayoutConfig;
  embed: boolean;
  locale: string;
  settings: ComponentProps<typeof HomeBlocks>["settings"];
  cities: ComponentProps<typeof HomeBlocks>["cities"];
  categories: ComponentProps<typeof HomeBlocks>["categories"];
  home: ComponentProps<typeof HomeBlocks>["home"];
  savedIds: string[];
  signedIn: boolean;
  staff: boolean;
  loggedIn: boolean;
};

export function BuilderPreviewStage(props: StageProps) {
  const { t } = useI18n();
  const [layout, setLayout] = useState(props.initial);

  useEffect(() => {
    const report = () => {
      if (window.parent === window) return;
      window.parent.postMessage({ type: "khojsewa-preview-height", height: document.documentElement.scrollHeight }, window.location.origin);
    };
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      if (event.data?.type === "khojsewa-layout" && event.data.layout) setLayout(event.data.layout as LayoutConfig);
    };
    const blockNavigation = (event: MouseEvent) => {
      if ((event.target as HTMLElement | null)?.closest("a")) event.preventDefault();
    };
    window.addEventListener("message", onMessage);
    document.addEventListener("click", blockNavigation);
    const observer = new ResizeObserver(report);
    observer.observe(document.documentElement);
    report();
    return () => {
      window.removeEventListener("message", onMessage);
      document.removeEventListener("click", blockNavigation);
      observer.disconnect();
    };
  }, []);

  useEffect(() => {
    if (window.parent === window) return;
    window.parent.postMessage({ type: "khojsewa-preview-height", height: document.documentElement.scrollHeight }, window.location.origin);
  }, [layout]);

  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: layoutCss(layout) }} />
      {!props.embed && <p className="bg-sponsored px-4 py-2 text-center text-sm text-sponsored-ink">Unpublished preview · सार्वजनिक साइटमा अझै लागू छैन</p>}
      <SiteHeader loggedIn={props.loggedIn} staff={props.staff} header={layout.header} />
      <HomeBlocks locale={props.locale} t={t} settings={props.settings} cities={props.cities} categories={props.categories} savedIds={new Set(props.savedIds)} signedIn={props.signedIn} layout={layout} home={props.home} />
      <SiteFooter footer={layout.footer} categories={props.categories || []} />
      <MobileDock loggedIn={props.loggedIn} header={layout.header} />
    </>
  );
}
