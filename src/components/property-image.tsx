"use client";

import { useEffect, useRef, useState } from "react";

export type ImageOrientation = "portrait" | "landscape" | "square";
export type ImageDisplayMode = "smart" | "blur" | "cover" | "contain" | "center";

export function imageOrientation(width: number, height: number): ImageOrientation {
  if (!width || !height) return "landscape";
  const ratio = width / height;
  if (ratio < 0.92) return "portrait";
  if (ratio > 1.08) return "landscape";
  return "square";
}

export function PropertyImage({
  src,
  alt,
  ratio = "16/10",
  radius,
  mode = "smart",
  heightDesktop = 0,
  heightMobile = 0,
  blur = 18,
  dim = 38,
  fit = "contain",
  position = "center",
  loading = "lazy",
  fill = false,
}: {
  src: string | null;
  alt: string;
  ratio?: string;
  radius?: string;
  mode?: ImageDisplayMode;
  heightDesktop?: number;
  heightMobile?: number;
  blur?: number;
  dim?: number;
  fit?: "cover" | "contain";
  position?: string;
  loading?: "lazy" | "eager";
  fill?: boolean;
}) {
  const [kind, setKind] = useState<ImageOrientation | null>(null);
  const [mobile, setMobile] = useState(false);
  const foreground = useRef<HTMLImageElement>(null);
  const hydrated = useRef(false);
  useEffect(() => {
    hydrated.current = true;
    const image = foreground.current;
    if (image?.complete && image.naturalWidth) setKind(imageOrientation(image.naturalWidth, image.naturalHeight));
  }, [src]);
  useEffect(() => {
    const query = window.matchMedia("(max-width: 767px)");
    const apply = () => setMobile(query.matches);
    apply();
    query.addEventListener("change", apply);
    return () => query.removeEventListener("change", apply);
  }, []);
  const height = mobile ? heightMobile : heightDesktop;
  const treatment = mode === "smart" ? (kind === "portrait" || kind === "square" ? "blur" : "cover") : mode;
  const foregroundFit = treatment === "cover" ? "cover" : treatment === "blur" ? fit : "contain";
  return (
    <div
      className="relative overflow-hidden bg-[#10211f]"
      style={{
        aspectRatio: fill || height > 0 ? undefined : ratio.replace("/", " / "),
        height: fill ? "100%" : height > 0 ? height : undefined,
        borderRadius: radius && radius !== "0" ? radius : undefined,
      }}
    >
      {src ? (
        <>
          <img
            src={src}
            alt={alt}
            loading={loading}
            decoding="async"
            data-orientation={kind || "loading"}
            data-fit={foregroundFit}
            ref={foreground}
            className="absolute inset-0 z-10 h-full w-full"
            style={{ objectFit: foregroundFit, objectPosition: position }}
            onLoad={(event) => {
              if (!hydrated.current) return;
              const image = event.currentTarget;
              setKind(imageOrientation(image.naturalWidth, image.naturalHeight));
            }}
          />
          {treatment === "blur" && (
            <>
              <img src={src} alt="" aria-hidden="true" className="absolute inset-0 z-0 h-full w-full scale-110 object-cover" style={{ filter: `blur(${blur}px)` }} />
              <div className="absolute inset-0 z-0" style={{ background: `rgba(7, 17, 31, ${dim / 100})` }} />
            </>
          )}
        </>
      ) : (
        <div className="grid h-full min-h-24 place-items-center text-[#8ee0d2]" role="img" aria-label={alt}>
          <svg viewBox="0 0 48 48" className="h-10 w-10" aria-hidden="true">
            <path fill="currentColor" d="M8 20 24 8l16 12v18a2 2 0 0 1-2 2H10a2 2 0 0 1-2-2V20z" opacity=".25" />
            <path fill="none" stroke="currentColor" strokeWidth="2" d="M8 20 24 8l16 12M10 40V22m28 18V22M20 40V28h8v12" />
          </svg>
        </div>
      )}
    </div>
  );
}
