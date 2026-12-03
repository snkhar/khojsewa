"use client";

import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { apiSend } from "@/components/api";
import { useI18n } from "@/components/providers";

type Action = { id: string; label: string; reason?: boolean };

type BulkState = {
  picked: string[];
  toggle: (id: string) => void;
  label: string;
};

const BulkContext = createContext<BulkState | null>(null);

export function BulkScope({ kind, ids, actions, children }: { kind: string; ids: string[]; actions: Action[]; children: ReactNode }) {
  const { t } = useI18n();
  const router = useRouter();
  const [picked, setPicked] = useState<string[]>([]);
  const [action, setAction] = useState("");
  const [reason, setReason] = useState("");
  const [note, setNote] = useState("");
  const [pending, setPending] = useState(false);
  const visible = ids.filter((id, index) => ids.indexOf(id) === index);
  const selected = picked.filter((id) => visible.includes(id));
  const current = actions.find((item) => item.id === action);
  const allOn = visible.length > 0 && selected.length === visible.length;
  const state = useMemo<BulkState>(() => ({
    picked: selected,
    toggle(id: string) {
      setPicked((currentIds) => currentIds.includes(id) ? currentIds.filter((item) => item !== id) : [...currentIds, id]);
      setNote("");
    },
    label: t("bulk.select"),
  }), [selected, t]);

  if (!visible.length) return children;

  async function apply() {
    if (!selected.length || !action) return;
    if (current?.reason && reason.trim().length < 3) {
      setNote(t("bulk.needReason"));
      return;
    }
    setPending(true);
    setNote("");
    try {
      const data = await apiSend("/api/bulk", "POST", { kind, ids: selected, action, reason }, t) as { done: number; failed: { id: string; message: string }[] };
      const failedIds = new Set(data.failed.map((item) => item.id));
      setPicked(selected.filter((id) => failedIds.has(id)));
      setNote(data.done === 0
        ? (data.failed[0]?.message || t("common.error"))
        : data.failed.length
          ? `${t("bulk.partial", { done: data.done, failed: data.failed.length })} ${data.failed[0]?.message || ""}`.trim()
          : t("bulk.done", { count: data.done }));
      if (data.done > 0) router.refresh();
    } catch (error) {
      setNote(error instanceof Error ? error.message : t("common.error"));
    } finally {
      setPending(false);
    }
  }

  return (
    <BulkContext.Provider value={state}>
      <div className="mt-4 flex flex-wrap items-center gap-2 rounded-2xl border border-line bg-surface px-3 py-2 text-sm">
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={allOn}
            onChange={() => {
              setPicked(allOn ? [] : visible);
              setNote("");
            }}
            aria-label={t("bulk.all")}
          />
          {t("bulk.all")}
        </label>
        <span className="text-muted">{t("bulk.selected", { count: selected.length })}</span>
        <select value={action} onChange={(event) => { setAction(event.target.value); setNote(""); }} className="rounded-full border border-line bg-bg px-3 py-1.5" aria-label={t("bulk.choose")}>
          <option value="">{t("bulk.choose")}</option>
          {actions.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
        </select>
        {current?.reason && (
          <input value={reason} onChange={(event) => setReason(event.target.value)} placeholder={t("admin.reasonPh")} className="min-w-48 flex-1 rounded-full border border-line bg-bg px-3 py-1.5" />
        )}
        <button type="button" disabled={pending || !selected.length || !action} className="rounded-full bg-brand px-4 py-1.5 text-on-brand disabled:opacity-50" onClick={() => void apply()}>{t("bulk.apply")}</button>
        {note && <p className="basis-full text-xs text-muted" role="status">{note}</p>}
      </div>
      {children}
    </BulkContext.Provider>
  );
}

export function BulkCheck({ id }: { id: string }) {
  const bulk = useContext(BulkContext);
  if (!bulk) return null;
  return (
    <input
      type="checkbox"
      className="mt-1 h-4 w-4 shrink-0"
      checked={bulk.picked.includes(id)}
      aria-label={bulk.label}
      onChange={() => bulk.toggle(id)}
      onClick={(event) => event.stopPropagation()}
    />
  );
}
