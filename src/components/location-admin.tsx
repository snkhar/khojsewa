"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useI18n } from "@/components/providers";
import { apiSend } from "@/components/api";

type Place = { id: string; parentId: string | null; name: string; type: string };

export function LocationChoices({ locations, selected }: { locations: Place[]; selected: string[] | null }) {
  const { t } = useI18n();
  const router = useRouter();
  const [picked, setPicked] = useState<string[]>(selected ?? locations.map((item) => item.id));
  const [query, setQuery] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const names = useMemo(() => new Map(locations.map((item) => [item.id, item.name])), [locations]);
  const shown = locations.filter((item) => {
    const text = `${item.name} ${names.get(item.parentId || "") || ""}`.toLocaleLowerCase();
    return text.includes(query.trim().toLocaleLowerCase());
  });

  function toggle(id: string) {
    setPicked((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);
    setNote("");
  }

  async function save() {
    setPending(true);
    setError("");
    setNote("");
    try {
      await apiSend("/api/locations", "PATCH", { ids: picked }, t);
      setNote(t("admin.locationSaved"));
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : t("common.error"));
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="mt-6 rounded-3xl border border-line bg-surface p-4">
      <p className="text-sm text-muted">{t("admin.locationHint")}</p>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t("admin.locationSearch")} className="rounded-full border border-line bg-bg px-4 py-2 text-sm" />
        <button type="button" className="rounded-full border border-line px-3 py-1.5 text-sm" onClick={() => setPicked(locations.map((item) => item.id))}>{t("admin.locationAll")}</button>
        <button type="button" className="rounded-full border border-line px-3 py-1.5 text-sm" onClick={() => setPicked([])}>{t("admin.locationNone")}</button>
        <button type="button" disabled={pending} className="rounded-full bg-brand px-4 py-1.5 text-sm text-on-brand disabled:opacity-50" onClick={() => void save()}>{t("admin.locationSave")}</button>
        <span className="text-sm text-muted">{picked.length}</span>
      </div>
      {note && <p className="mt-2 text-sm text-muted" role="status">{note}</p>}
      {error && <p className="mt-2 text-sm text-danger">{error}</p>}
      <ul className="mt-3 grid max-h-[32rem] gap-1 overflow-y-auto text-sm">
        {shown.map((item) => (
          <li key={item.id}>
            <label className={`flex items-center gap-2 rounded-xl px-2 py-1 ${item.type === "city" ? "pl-8" : item.type === "district" ? "pl-5" : ""}`}>
              <input type="checkbox" checked={picked.includes(item.id)} onChange={() => toggle(item.id)} />
              <span>{item.name}</span>
              <span className="text-xs text-muted">{t(item.type === "province" ? "form.province" : item.type === "district" ? "form.district" : "form.city")}{item.parentId && names.get(item.parentId) ? ` · ${names.get(item.parentId)}` : ""}</span>
            </label>
          </li>
        ))}
      </ul>
    </section>
  );
}
