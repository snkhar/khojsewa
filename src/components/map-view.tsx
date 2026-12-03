"use client";

import { useEffect, useRef } from "react";

type Point = { lat: number; lng: number; label: string; href: string; price?: string; place?: string; image?: string | null };

export function MapView({ points, viewLabel = "View", className = "h-96" }: { points: Point[]; viewLabel?: string; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let map: { remove: () => void } | null = null;
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
    document.head.appendChild(link);
    const script = document.createElement("script");
    script.src = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";
    script.onload = () => {
      const L = (window as unknown as { L?: any }).L;
      if (!L || !ref.current) return;
      const center = points[0] ? [points[0].lat, points[0].lng] : [27.7172, 85.324];
      map = L.map(ref.current).setView(center, points.length ? 12 : 7);
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", { attribution: "&copy; OpenStreetMap" }).addTo(map);
      const esc = (value: string) => value.replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char] || char);
      for (const point of points) {
        const image = point.image && point.image.startsWith("/") ? `<img src="${esc(point.image)}" alt="" style="width:100%;height:88px;object-fit:cover;border-radius:10px" />` : "";
        L.marker([point.lat, point.lng]).addTo(map).bindPopup(`${image}<strong>${esc(point.label)}</strong><br>${esc(point.price || "")}<br>${esc(point.place || "")}<br><a href="${esc(point.href)}">${esc(viewLabel)}</a>`);
      }
    };
    document.body.appendChild(script);
    return () => map?.remove();
  }, [points, viewLabel]);
  return <div ref={ref} className={`${className} overflow-hidden rounded-3xl border border-line`} />;
}
