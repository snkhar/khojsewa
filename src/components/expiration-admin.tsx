"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useI18n } from "@/components/providers";
import { apiSend } from "@/components/api";

const input = "w-full rounded-2xl border border-line bg-bg px-3 py-2.5";

export function ExpirationSettingsForm({
  enabled,
  durations,
  defaultDays,
  maxDays,
  renewalApproval,
  warningDays,
  canSave,
}: {
  enabled: boolean;
  durations: number[];
  defaultDays: number;
  maxDays: number;
  renewalApproval: boolean;
  warningDays: number[];
  canSave: boolean;
}) {
  const { t } = useI18n();
  const router = useRouter();
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canSave) return;
    setPending(true);
    setError("");
    setSaved(false);
    const form = new FormData(event.currentTarget);
    const days = String(form.get("durations") ?? "")
      .split(",")
      .map((item) => Number(item.trim()))
      .filter((item) => Number.isInteger(item) && item > 0);
    const warnings = String(form.get("warningDays") ?? "")
      .split(",")
      .map((item) => Number(item.trim()))
      .filter((item) => Number.isInteger(item) && item > 0);
    try {
      await apiSend("/api/admin/listing-expiration", "POST", {
        action: "settings",
        enabled: form.get("enabled") === "on",
        durations: days,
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
      <label className="grid gap-1 text-sm">{t("admin.durationOptions")}<input name="durations" className={input} defaultValue={durations.join(", ")} required disabled={!canSave} /></label>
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
