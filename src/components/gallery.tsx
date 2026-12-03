"use client";

import { useEffect, useState } from "react";
import { PropertyImage } from "@/components/property-image";

type Media = { id: string; url: string; isVideo?: boolean; isCover?: boolean };

export function Gallery({ images, title, layout = "simple", viewAll = "View photos", closeLabel = "Close", emptyLabel = "No photos yet", badge, badgeClass = "bg-brand text-on-brand" }: { images: Media[]; title: string; layout?: "simple" | "property"; viewAll?: string; closeLabel?: string; emptyLabel?: string; badge?: string; badgeClass?: string }) {
  if (layout === "property") return <PropertyGallery images={images} title={title} viewAll={viewAll} closeLabel={closeLabel} emptyLabel={emptyLabel} badge={badge} badgeClass={badgeClass} />;
  return <SimpleGallery images={images} title={title} />;
}

function SimpleGallery({ images, title }: { images: Media[]; title: string }) {
  const [active, setActive] = useState(0);
  if (!images.length) return <div className="aspect-[4/3] rounded-3xl bg-chip" />;
  const current = images[active] ?? images[0];
  return (
    <div>
      {current.isVideo ? <video src={current.url} controls className="aspect-video w-full rounded-3xl bg-black" /> : <img src={current.url} alt={title} className="aspect-[4/3] w-full rounded-3xl object-cover" />}
      {images.length > 1 && (
        <div className="mt-3 flex gap-2 overflow-auto">
          {images.map((image, index) => (
            <button type="button" key={image.id} onClick={() => setActive(index)} className={`h-16 w-20 overflow-hidden rounded-xl border ${index === active ? "border-brand" : "border-line"}`}>
              {image.isVideo ? <span className="grid h-full place-items-center text-xs">▶</span> : <img src={image.url} alt="" className="h-full w-full object-cover" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function ordered(images: Media[]) {
  return [...images].sort((a, b) => Number(Boolean(b.isCover && !b.isVideo)) - Number(Boolean(a.isCover && !a.isVideo)));
}

function PropertyGallery({ images, title, viewAll, closeLabel, emptyLabel, badge, badgeClass }: { images: Media[]; title: string; viewAll: string; closeLabel: string; emptyLabel: string; badge?: string; badgeClass: string }) {
  const media = ordered(images);
  const [active, setActive] = useState(0);
  const [open, setOpen] = useState(false);
  const [touch, setTouch] = useState<number | null>(null);
  const current = media[active] ?? media[0];

  function move(step: number) {
    if (!media.length) return;
    setActive((value) => (value + step + media.length) % media.length);
  }

  function swipe(start: number | null, end: number) {
    if (start == null) return;
    if (end - start > 40) move(-1);
    if (start - end > 40) move(1);
    setTouch(null);
  }

  if (!media.length) {
    return (
      <div className="grid aspect-[16/10] place-items-center rounded-3xl border border-line bg-surface px-6 text-center">
        <div>
          <p className="text-sm font-medium text-muted">{emptyLabel}</p>
          <p className="mt-1 text-lg font-semibold">{title}</p>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div
        className="relative md:hidden"
        onTouchStart={(event) => setTouch(event.changedTouches[0]?.clientX ?? null)}
        onTouchEnd={(event) => swipe(touch, event.changedTouches[0]?.clientX ?? 0)}
      >
        <Frame item={current} title={title} priority />
        {badge && <span className={`absolute left-3 top-3 z-20 rounded-full px-3 py-1 text-xs font-semibold ${badgeClass}`}>{badge}</span>}
        <p className="absolute bottom-3 left-3 z-20 rounded-full bg-black/70 px-3 py-1 text-xs text-white">{active + 1} / {media.length}</p>
        {media.length > 1 && <button type="button" className="absolute bottom-3 right-3 z-20 rounded-full bg-black/70 px-3 py-1 text-xs text-white" onClick={() => setOpen(true)}>{viewAll}</button>}
        {media.length > 1 && (
          <div className="absolute inset-x-3 top-1/2 flex -translate-y-1/2 justify-between">
            <NavButton label="Previous" onClick={() => move(-1)} />
            <NavButton label="Next" onClick={() => move(1)} />
          </div>
        )}
      </div>
      <DesktopMosaic media={media} title={title} active={active} badge={badge} badgeClass={badgeClass} viewAll={viewAll} onOpen={(index) => { setActive(index); setOpen(true); }} onMove={move} />
      {open && (
        <Lightbox
          media={media}
          title={title}
          active={active}
          closeLabel={closeLabel}
          onClose={() => setOpen(false)}
          onMove={move}
        />
      )}
    </div>
  );
}

function Frame({ item, title, priority = false, fill = false }: { item: Media; title: string; priority?: boolean; fill?: boolean }) {
  if (item.isVideo) return <video src={item.url} controls className={`${fill ? "h-full" : "aspect-[16/10]"} w-full bg-black object-contain`} />;
  return <PropertyImage src={item.url} alt={title || ""} ratio="16/10" mode="smart" loading={priority ? "eager" : "lazy"} fill={fill} />;
}

function DesktopMosaic({ media, title, active, badge, badgeClass, viewAll, onOpen, onMove }: { media: Media[]; title: string; active: number; badge?: string; badgeClass: string; viewAll: string; onOpen: (index: number) => void; onMove: (step: number) => void }) {
  const total = media.length;
  const current = media[active] ?? media[0];
  const side = media.map((item, index) => ({ item, index })).filter((entry) => entry.index !== active).slice(0, 4);
  const frame = total <= 1 ? "h-[420px] grid-cols-1" : total === 2 ? "h-[390px] grid-cols-2" : "h-[390px] grid-cols-[minmax(0,1.45fr)_minmax(180px,0.9fr)]";
  const stack = total === 3 ? "grid-rows-2" : total === 4 ? "grid-rows-3" : "grid-cols-2 grid-rows-2";
  return (
    <div className={`relative hidden gap-2.5 md:grid ${frame}`}>
      <div className="relative h-full overflow-hidden rounded-2xl">
        <button type="button" aria-label={title} className="h-full w-full text-left" onClick={() => onOpen(active)}>
          <Frame item={current} title={title} priority fill />
        </button>
        {badge && <span className={`pointer-events-none absolute left-3 top-3 z-20 rounded-full px-3 py-1 text-xs font-semibold ${badgeClass}`}>{badge}</span>}
        <span className="pointer-events-none absolute bottom-3 left-3 z-20 rounded-full bg-black/70 px-2.5 py-1 text-xs text-white">{active + 1} / {total}</span>
        {total > 1 && <NavButton label="Previous" className="absolute left-3 top-1/2 z-20 -translate-y-1/2" onClick={() => onMove(-1)} />}
      </div>
      {total === 2 && side[0] && (
        <button type="button" aria-label={`${title} ${side[0].index + 1}`} className="relative h-full overflow-hidden rounded-2xl" onClick={() => onOpen(side[0].index)}>
          <Frame item={side[0].item} title="" fill />
        </button>
      )}
      {total > 2 && (
        <div className={`grid h-full gap-2.5 ${stack}`}>
          {side.map((entry) => (
            <button type="button" key={entry.item.id} aria-label={`${title} ${entry.index + 1}`} className="relative overflow-hidden rounded-2xl" onClick={() => onOpen(entry.index)}>
              <Frame item={entry.item} title="" fill />
            </button>
          ))}
        </div>
      )}
      {total > 1 && <NavButton label="Next" className="absolute right-3 top-1/2 z-20 -translate-y-1/2" onClick={() => onMove(1)} />}
      {total > 1 && <button type="button" className="absolute bottom-3 right-3 z-20 rounded-full bg-black/70 px-3 py-1 text-xs text-white" onClick={() => onOpen(active)}>{viewAll}</button>}
    </div>
  );
}

function NavButton({ label, onClick, className = "" }: { label: string; onClick: () => void; className?: string }) {
  return <button type="button" aria-label={label} className={`grid h-9 w-9 place-items-center rounded-full border border-white/40 bg-black/65 text-lg text-white ${className}`} onClick={onClick}>{label === "Previous" ? "‹" : "›"}</button>;
}

function Lightbox({ media, title, active, closeLabel, onClose, onMove }: { media: Media[]; title: string; active: number; closeLabel: string; onClose: () => void; onMove: (step: number) => void }) {
  const [touch, setTouch] = useState<number | null>(null);
  const current = media[active] ?? media[0];
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
      if (event.key === "ArrowRight") onMove(1);
      if (event.key === "ArrowLeft") onMove(-1);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, onMove]);
  return (
    <div className="fixed inset-0 z-[70] flex flex-col bg-black/95 p-4 text-white" role="dialog" aria-modal="true" aria-label={title}>
      <div className="flex items-center justify-between">
        <p className="text-sm">{active + 1} / {media.length}</p>
        <button type="button" className="rounded-full border border-white/30 px-4 py-2 text-sm" onClick={onClose}>{closeLabel}</button>
      </div>
      <div
        className="relative grid flex-1 place-items-center"
        onTouchStart={(event) => setTouch(event.changedTouches[0]?.clientX ?? null)}
        onTouchEnd={(event) => {
          const end = event.changedTouches[0]?.clientX ?? 0;
          if (touch != null && end - touch > 40) onMove(-1);
          if (touch != null && touch - end > 40) onMove(1);
          setTouch(null);
        }}
      >
        {current?.isVideo ? <video src={current.url} controls className="max-h-[78vh] w-full" /> : current && <img src={current.url} alt={title} className="max-h-[78vh] w-full object-contain" />}
        {media.length > 1 && (
          <>
            <button type="button" aria-label="Previous" className="absolute left-2 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-white/15 text-2xl" onClick={() => onMove(-1)}>‹</button>
            <button type="button" aria-label="Next" className="absolute right-2 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-white/15 text-2xl" onClick={() => onMove(1)}>›</button>
          </>
        )}
      </div>
    </div>
  );
}
