"use client";

import { useEffect, useState } from "react";
import { PropertyCard } from "@/components/cards";
import type { CardLayout } from "@/lib/builder-config";
import type { CardProperty } from "@/lib/types";

type Band = "desktop" | "tablet" | "mobile";

export function PropertyGrid({
  items,
  cards,
  locale,
  month,
  beds,
  baths,
  parking,
  rentLabel,
  saleLabel,
  viewLabel,
  verifiedLabel,
  savedIds = [],
  signedIn = false,
  previewBand,
}: {
  items: CardProperty[];
  cards: CardLayout;
  locale: string;
  month: string;
  beds: string;
  baths?: string;
  parking: string;
  rentLabel: string;
  saleLabel: string;
  viewLabel: string;
  verifiedLabel?: string;
  savedIds?: string[];
  signedIn?: boolean;
  previewBand?: Band;
}) {
  const [band, setBand] = useState<Band>(previewBand || "desktop");
  useEffect(() => {
    if (previewBand) {
      setBand(previewBand);
      return;
    }
    const mobile = window.matchMedia("(max-width: 767px)");
    const tablet = window.matchMedia("(max-width: 1099px)");
    const apply = () => setBand(mobile.matches ? "mobile" : tablet.matches ? "tablet" : "desktop");
    apply();
    mobile.addEventListener("change", apply);
    tablet.addEventListener("change", apply);
    return () => {
      mobile.removeEventListener("change", apply);
      tablet.removeEventListener("change", apply);
    };
  }, [previewBand]);
  const columns = band === "mobile" ? cards.columnsMobile : band === "tablet" ? cards.columnsTablet : cards.columnsDesktop;
  const saved = new Set(savedIds);
  return (
    <div className="grid items-stretch" style={{ gap: band === "mobile" ? "0.65rem" : cards.gap, gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
      {items.map((item) => (
        <PropertyCard key={item.id} item={item} locale={locale} month={month} beds={beds} baths={baths} parking={parking} rentLabel={rentLabel} saleLabel={saleLabel} viewLabel={viewLabel} verifiedLabel={verifiedLabel} saved={saved.has(item.id)} signedIn={signedIn} cards={cards} />
      ))}
    </div>
  );
}
