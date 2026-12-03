"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

export function CountUp({ value }: { value: number }) {
  const [shown, setShown] = useState(0);
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      setShown(value);
      return;
    }
    const start = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / 700);
      setShown(Math.round(value * (1 - (1 - progress) ** 3)));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value]);
  return <span className="tabular-nums">{shown.toLocaleString()}</span>;
}

export function StatLink({ href, label, value, delta, hint, points, tone, delay = 0 }: { href: string; label: string; value: number; delta?: number | null; hint?: string; points?: number[]; tone: string; delay?: number }) {
  return (
    <Link href={href} className="ks-card ks-rise group relative block min-h-32 overflow-hidden p-4 transition duration-200 hover:-translate-y-0.5" style={{ background: tone, animationDelay: `${delay}ms` }}>
      <p className="text-sm text-white/80">{label}</p>
      <p className="mt-2 text-3xl font-semibold text-white"><CountUp value={value} /></p>
      {(delta != null || hint) && <p className="mt-1 text-xs text-white/80">{delta != null ? `${delta > 0 ? "+" : ""}${delta}% ` : ""}{hint}</p>}
      {points && points.length > 1 && <Spark points={points} />}
    </Link>
  );
}

function Spark({ points }: { points: number[] }) {
  const max = Math.max(...points, 1);
  const step = points.length === 1 ? 0 : 100 / (points.length - 1);
  const d = points.map((point, index) => `${index === 0 ? "M" : "L"} ${index * step} ${28 - (point / max) * 24}`).join(" ");
  return (
    <svg viewBox="0 0 100 32" className="mt-3 h-8 w-full text-white/80" aria-hidden="true">
      <path d={d} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export function LineChart({ title, rows, empty }: { title: string; rows: { label: string; count: number }[]; empty: string }) {
  const visible = rows.filter((row) => row.count > 0 || rows.length > 1);
  const max = Math.max(...rows.map((row) => row.count), 1);
  const width = 320;
  const height = 140;
  const step = rows.length > 1 ? width / (rows.length - 1) : width;
  const coords = rows.map((row, index) => [index * step, height - 16 - (row.count / max) * (height - 28)] as const);
  const line = coords.map((point, index) => `${index === 0 ? "M" : "L"}${point[0]},${point[1]}`).join(" ");
  const area = coords.length ? `${line} L${width},${height} L0,${height} Z` : "";
  return (
    <section className="ks-card p-4">
      <h2 className="font-semibold">{title}</h2>
      {visible.length === 0 ? <p className="py-6 text-sm text-muted">{empty}</p> : (
        <svg viewBox={`0 0 ${width} ${height}`} className="mt-3 h-40 w-full" role="img">
          <path d={area} fill="rgba(20,184,166,0.18)" />
          <path d={line} fill="none" stroke="#2dd4bf" strokeWidth="2.5" strokeLinejoin="round" />
          {coords.map((point, index) => <circle key={rows[index].label} cx={point[0]} cy={point[1]} r="3" fill="#e7f0ff"><title>{`${rows[index].label}: ${rows[index].count}`}</title></circle>)}
        </svg>
      )}
    </section>
  );
}

const DONUT = ["#2dd4bf", "#38bdf8", "#fb7185", "#fbbf24", "#a78bfa", "#34d399"];

export function DonutChart({ title, rows, empty }: { title: string; rows: { label: string; count: number }[]; empty: string }) {
  const visible = rows.filter((row) => row.count > 0);
  const total = visible.reduce((sum, row) => sum + row.count, 0);
  let cursor = 0;
  const radius = 42;
  const circ = 2 * Math.PI * radius;
  return (
    <section className="ks-card p-4">
      <h2 className="font-semibold">{title}</h2>
      {total === 0 ? <p className="py-6 text-sm text-muted">{empty}</p> : (
        <div className="mt-3 flex flex-wrap items-center gap-4">
          <svg viewBox="0 0 120 120" className="h-32 w-32 -rotate-90" role="img">
            {visible.map((row, index) => {
              const length = (row.count / total) * circ;
              const dash = `${length} ${circ - length}`;
              const offset = circ - cursor;
              cursor += length;
              return <circle key={row.label} cx="60" cy="60" r={radius} fill="none" stroke={DONUT[index % DONUT.length]} strokeWidth="14" strokeDasharray={dash} strokeDashoffset={offset}><title>{`${row.label}: ${row.count}`}</title></circle>;
            })}
          </svg>
          <ul className="grid gap-1 text-sm">
            {visible.map((row, index) => (
              <li key={row.label} className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: DONUT[index % DONUT.length] }} />
                <span>{row.label}</span>
                <span className="tabular-nums text-muted">{row.count} · {Math.round((row.count / total) * 100)}%</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

export function BarChart({ title, rows, empty }: { title: string; rows: { label: string; count: number }[]; empty: string }) {
  const visible = rows.filter((row) => row.count > 0);
  const max = Math.max(...visible.map((row) => row.count), 1);
  return (
    <section className="ks-card p-4">
      <h2 className="font-semibold">{title}</h2>
      {visible.length === 0 ? <p className="py-6 text-sm text-muted">{empty}</p> : (
        <div className="mt-3 grid gap-2">
          {visible.map((row) => (
            <div key={row.label} className="grid grid-cols-[7rem_1fr_2.5rem] items-center gap-2 text-xs">
              <span className="truncate text-muted">{row.label}</span>
              <span className="h-2 overflow-hidden rounded-full bg-chip"><span className="block h-full rounded-full bg-brand" style={{ width: `${Math.max(6, Math.round((row.count / max) * 100))}%` }} /></span>
              <span className="text-right tabular-nums">{row.count}</span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
