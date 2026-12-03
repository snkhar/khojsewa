"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useI18n } from "@/components/providers";
import { apiSend } from "@/components/api";
import { formatMoney } from "@/lib/format";

const input = "w-full min-w-0 rounded-2xl border border-line bg-bg px-3 py-2.5";

type PlanRow = { days: string; tier: "free" | "premium"; amount: string };

export function ExpirationSettingsForm({
  enabled,
  plans,
  defaultDays,
  maxDays,
  renewalApproval,
  warningDays,
  canSave,
}: {
  enabled: boolean;
  plans: { days: number; tier: "free" | "premium"; amount: number }[];
  defaultDays: number;
  maxDays: number;
  renewalApproval: boolean;
  warningDays: number[];
  canSave: boolean;
}) {
  const { t } = useI18n();
  const router = useRouter();
  const planKey = plans.map((plan) => `${plan.days}:${plan.tier}:${plan.amount}`).join(",");
  const [rows, setRows] = useState<PlanRow[]>(plans.map((plan) => ({ days: String(plan.days), tier: plan.tier, amount: plan.amount ? String(plan.amount) : "" })));
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    setRows(plans.map((plan) => ({ days: String(plan.days), tier: plan.tier, amount: plan.amount ? String(plan.amount) : "" })));
  }, [planKey, plans]);

  function updateRow(index: number, patch: Partial<PlanRow>) {
    setRows((current) => current.map((row, item) => item === index ? { ...row, ...patch } : row));
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canSave) return;
    setPending(true);
    setError("");
    setSaved(false);
    const form = new FormData(event.currentTarget);
    const plansToSave = rows.map((row) => ({
      days: Number(row.days),
      tier: row.tier,
      amount: row.tier === "premium" ? Number(row.amount || 0) : 0,
    }));
    if (plansToSave.some((plan) => !Number.isInteger(plan.days) || plan.days < 1)) {
      setError(t("admin.planInvalid"));
      setPending(false);
      return;
    }
    const warnings = String(form.get("warningDays") ?? "")
      .split(",")
      .map((item) => Number(item.trim()))
      .filter((item) => Number.isInteger(item) && item > 0);
    try {
      await apiSend("/api/admin/listing-expiration", "POST", {
        action: "settings",
        enabled: form.get("enabled") === "on",
        durations: plansToSave.map((plan) => plan.days),
        plans: plansToSave,
        defaultDays: Number(form.get("defaultDays")),
        maxDays: Number(form.get("maxDays")),
        renewalApproval: form.get("renewalApproval") === "on",
        warningDays: warnings,
      }, t);
      setSaved(true);
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : t("common.error"));
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-3 rounded-3xl border border-line bg-surface p-5">
      <h2 className="text-xl font-semibold">{t("admin.expirationSettings")}</h2>
      <label className="flex items-center gap-2 text-sm"><input name="enabled" type="checkbox" defaultChecked={enabled} disabled={!canSave} />{t("admin.expirationEnabled")}</label>
      <div className="grid min-w-0 gap-2">
        <p className="text-sm leading-relaxed text-muted">{t("admin.planHint")}</p>
        {rows.map((row, index) => (
          <div key={index} className="grid min-w-0 gap-2 rounded-2xl border border-line p-3 md:grid-cols-[7rem_10rem_minmax(0,1fr)_auto] md:items-end">
            <label className="grid min-w-0 gap-1 text-sm">{t("admin.planDays")}
              <input type="number" min="1" max="365" className={input} value={row.days} disabled={!canSave} onChange={(event) => updateRow(index, { days: event.target.value })} />
            </label>
            <label className="grid min-w-0 gap-1 text-sm">{t("admin.planTier")}
              <select className={input} value={row.tier} disabled={!canSave} onChange={(event) => updateRow(index, { tier: event.target.value === "premium" ? "premium" : "free" })}>
                <option value="free">{t("admin.planFree")}</option>
                <option value="premium">{t("admin.planPremium")}</option>
              </select>
            </label>
            {row.tier === "premium" ? (
              <label className="grid min-w-0 gap-1 text-sm">{t("admin.planAmount")}
                <input type="number" min="0" step="0.01" className={input} value={row.amount} disabled={!canSave} onChange={(event) => updateRow(index, { amount: event.target.value })} />
              </label>
            ) : <p className="pb-2 text-sm text-muted">{t("admin.planFree")}</p>}
            <button type="button" className="rounded-full border border-line px-3 py-2 text-sm disabled:opacity-50" disabled={!canSave || rows.length === 1} onClick={() => setRows((current) => current.filter((_, item) => item !== index))}>{t("admin.planRemove")}</button>
          </div>
        ))}
        {canSave && <button type="button" className="justify-self-start rounded-full border border-line px-4 py-2 text-sm" onClick={() => setRows((current) => [...current, { days: "", tier: "free", amount: "" }])}>{t("admin.planAdd")}</button>}
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="grid gap-1 text-sm">{t("admin.defaultDuration")}<input name="defaultDays" type="number" min="1" max="365" className={input} defaultValue={defaultDays} required disabled={!canSave} /></label>
        <label className="grid gap-1 text-sm">{t("admin.maxDuration")}<input name="maxDays" type="number" min="1" max="365" className={input} defaultValue={maxDays} required disabled={!canSave} /></label>
      </div>
      <label className="grid gap-1 text-sm">{t("admin.warningDays")}<input name="warningDays" className={input} defaultValue={warningDays.join(", ")} required disabled={!canSave} /></label>
      <label className="flex items-center gap-2 text-sm"><input name="renewalApproval" type="checkbox" defaultChecked={renewalApproval} disabled={!canSave} />{t("admin.renewalApproval")}</label>
      {error && <p className="text-sm text-danger" role="alert">{error}</p>}
      {saved && <p className="text-sm text-ok">{t("common.saved")}</p>}
      {canSave && <button type="submit" disabled={pending} className="justify-self-start rounded-full bg-brand px-4 py-2 text-sm text-on-brand">{pending ? t("common.loading") : t("admin.saveExpiration")}</button>}
    </form>
  );
}

export function ExtendListingForm({ id }: { id: string }) {
  const { t } = useI18n();
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError("");
    const form = new FormData(event.currentTarget);
    try {
      await apiSend("/api/admin/listing-expiration", "POST", { action: "extend", propertyId: id, expiresAt: String(form.get("expiresAt") ?? "") }, t);
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : t("common.error"));
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="mt-2 flex flex-wrap items-end gap-2">
      <label className="grid gap-1 text-xs">{t("admin.extendUntil")}<input name="expiresAt" type="date" required className="rounded-xl border border-line bg-bg px-2 py-1" /></label>
      <button type="submit" disabled={pending} className="rounded-full border border-line px-3 py-1 text-xs">{pending ? t("common.loading") : t("admin.extend")}</button>
      {error && <p className="text-xs text-danger">{error}</p>}
    </form>
  );
}

export function UnlockQueue({ rows }: { rows: { id: string; days: number; amount: number; currency: string; status: string; name: string; email: string }[] }) {
  const { t, locale } = useI18n();
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, setPending] = useState("");

  async function send(event: React.MouseEvent<HTMLButtonElement>, id: string, action: "approve" | "reject" | "amount") {
    event.preventDefault();
    const amount = Number(new FormData(event.currentTarget.form ?? undefined).get("amount") ?? 0);
    setPending(id);
    setError("");
    try {
      await apiSend("/api/admin/listing-unlocks", "POST", { id, action, amount }, t);
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : t("common.error"));
    } finally {
      setPending("");
    }
  }

  return (
    <section className="grid min-w-0 gap-3 rounded-3xl border border-line bg-surface p-5">
      <h2 className="text-xl font-semibold">{t("admin.unlockQueue")}</h2>
      {rows.length === 0 && <p className="text-sm text-muted">{t("dash.emptyBucket")}</p>}
      {rows.map((row) => (
        <form key={row.id} onSubmit={(event) => event.preventDefault()} className="grid min-w-0 gap-2 rounded-2xl border border-line p-3 md:grid-cols-[minmax(0,1fr)_9rem_auto] md:items-end">
          <div className="min-w-0">
            <p className="truncate font-medium">{row.name}</p>
            <p className="truncate text-sm text-muted">{row.email} · {t("form.durationDays").replace("{days}", String(row.days))} · {row.status}</p>
          </div>
          <label className="grid gap-1 text-xs">{t("admin.unlockSave")}
            <input name="amount" type="number" min="1" step="0.01" defaultValue={row.amount} className="rounded-xl border border-line bg-bg px-3 py-2" />
          </label>
          <div className="flex flex-wrap gap-2">
            <button type="button" disabled={pending === row.id} className="rounded-full border border-line px-3 py-1.5 text-sm" onClick={(event) => void send(event, row.id, "amount")}>{t("admin.unlockSave")}</button>
            {row.status === "PENDING" && <button type="button" disabled={pending === row.id} className="rounded-full bg-brand px-3 py-1.5 text-sm text-on-brand" onClick={(event) => void send(event, row.id, "approve")}>{t("admin.unlockApprove")}</button>}
            {row.status !== "REJECTED" && <button type="button" disabled={pending === row.id} className="rounded-full border border-line px-3 py-1.5 text-sm" onClick={(event) => void send(event, row.id, "reject")}>{t("admin.unlockReject")}</button>}
          </div>
          <p className="text-xs text-muted md:col-span-3">{formatMoney(row.amount, row.currency, locale)}</p>
        </form>
      ))}
      {error && <p className="text-sm text-danger" role="alert">{error}</p>}
    </section>
  );
}

