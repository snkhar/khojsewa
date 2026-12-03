"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";

function beacon(type: "ad_impression" | "ad_click", sponsoredId: string) {
  const blob = new Blob([JSON.stringify({ type, sponsoredId })], { type: "application/json" });
  if (navigator.sendBeacon) navigator.sendBeacon("/api/track", blob);
  else void fetch("/api/track", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ type, sponsoredId }) });
}

export function Impression({ id }: { id?: string | null }) {
  const sent = useRef(false);
  useEffect(() => {
    if (!id || sent.current) return;
    sent.current = true;
    beacon("ad_impression", id);
  }, [id]);
  return null;
}

export function TrackLink({ href, sponsoredId, className, children }: { href: string; sponsoredId?: string | null; className?: string; children: React.ReactNode }) {
  return (
    <Link
      href={sponsoredId ? `${href}${href.includes("?") ? "&" : "?"}sid=${sponsoredId}` : href}
      className={className}
      onClick={() => {
        if (sponsoredId) beacon("ad_click", sponsoredId);
      }}
    >
      {children}
    </Link>
  );
}
