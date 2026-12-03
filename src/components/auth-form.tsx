"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useI18n } from "@/components/providers";
import { apiSend } from "@/components/api";
import { safeNextPath } from "@/lib/sanitize";

const input = "w-full rounded-2xl border border-line bg-bg px-3 py-2.5";

function authPath(path: "/login" | "/register", params: { get(name: string): string | null }) {
  const search = new URLSearchParams();
  const next = params.get("next");
  const propertyId = params.get("propertyId");
  if (next) search.set("next", next);
  if (propertyId) search.set("propertyId", propertyId);
  const query = search.toString();
  return query ? `${path}?${query}` : path;
}

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const { t } = useI18n();
  const router = useRouter();
  const params = useSearchParams();
  const [error, setError] = useState(params.get("error") === "google_config" ? t("auth.googleMissing") : params.get("error") === "google" ? t("auth.googleFailed") : "");
  const [pending, setPending] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError("");
    const form = new FormData(event.currentTarget);
    const payload = mode === "login"
      ? { email: String(form.get("email") ?? ""), password: String(form.get("password") ?? "") }
      : {
          name: String(form.get("name") ?? ""),
          email: String(form.get("email") ?? ""),
          phone: String(form.get("phone") ?? ""),
          password: String(form.get("password") ?? ""),
          confirmPassword: String(form.get("confirmPassword") ?? ""),
        };
    try {
      await apiSend(mode === "login" ? "/api/auth/login" : "/api/auth/register", "POST", payload, t);
      router.push(safeNextPath(params.get("next")));
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : t("common.error"));
      setPending(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="mx-auto grid w-full max-w-md gap-3 rounded-3xl border border-line bg-surface p-6">
      <h1 className="text-2xl font-semibold">{mode === "login" ? t("auth.loginTitle") : t("auth.registerTitle")}</h1>
      {mode === "register" && <label className="grid gap-1 text-sm">{t("auth.name")}<input name="name" required className={input} /></label>}
      <label className="grid gap-1 text-sm">{t("auth.email")}<input name="email" type="email" required autoComplete="email" className={input} /></label>
      {mode === "register" && <label className="grid gap-1 text-sm">{t("auth.phone")}<input name="phone" required className={input} /></label>}
      <label className="grid gap-1 text-sm">{t("auth.password")}<input name="password" type="password" required autoComplete={mode === "login" ? "current-password" : "new-password"} className={input} /></label>
      {mode === "register" && <label className="grid gap-1 text-sm">{t("auth.confirm")}<input name="confirmPassword" type="password" required className={input} /></label>}
      {error && <p className="text-sm text-danger">{error}</p>}
      <button disabled={pending} className="rounded-full bg-brand px-4 py-2.5 text-on-brand" type="submit">{pending ? t("common.loading") : mode === "login" ? t("auth.submitLogin") : t("auth.submitRegister")}</button>
      <a className="rounded-full border border-line px-4 py-2.5 text-center text-sm" href={`/api/auth/google?next=${encodeURIComponent(params.get("next") || "/dashboard")}`}>{t("auth.google")}</a>
      {mode === "login" && <Link className="text-sm text-link" href="/forgot">{t("auth.forgot")}</Link>}
      {mode === "login" ? <p className="text-sm text-muted">{t("auth.noAccount")} <Link className="text-brand" href={authPath("/register", params)}>{t("nav.register")}</Link></p> : <p className="text-sm text-muted">{t("auth.hasAccount")} <Link className="text-brand" href={authPath("/login", params)}>{t("nav.login")}</Link></p>}
    </form>
  );
}
