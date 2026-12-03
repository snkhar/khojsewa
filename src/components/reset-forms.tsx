"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { CharHint, PasswordField, PasswordRule } from "@/components/field-hints";
import { useI18n } from "@/components/providers";
import { apiSend } from "@/components/api";

const input = "w-full rounded-2xl border border-line bg-bg px-3 py-2.5";

export function ForgotForm() {
  const { t } = useI18n();
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const [devLink, setDevLink] = useState("");
  const [pending, setPending] = useState(false);
  return (
    <form className="mx-auto grid w-full max-w-md gap-3 rounded-3xl border border-line bg-surface p-6" onSubmit={async (event) => {
      event.preventDefault();
      setPending(true);
      setError("");
      setNote("");
      setDevLink("");
      const form = new FormData(event.currentTarget);
      try {
        const result = await apiSend("/api/auth/forgot", "POST", { email: String(form.get("email") || "") }, t) as { devLink?: string };
        setNote(t("auth.resetSent"));
        if (result.devLink) setDevLink(result.devLink);
      } catch (caught) {
        setError(caught instanceof Error ? caught.message : t("common.error"));
      } finally {
        setPending(false);
      }
    }}>
      <h1 className="text-2xl font-semibold">{t("auth.forgotTitle")}</h1>
      <p className="text-sm text-muted">{t("auth.forgotLead")}</p>
      <label className="grid gap-1 text-sm">{t("auth.email")}<input name="email" type="email" required className={input} /></label>
      {note && <p className="text-sm text-ok">{note}</p>}
      {devLink && <Link className="text-sm text-link" href={devLink}>{t("auth.resetDev")}</Link>}
      {error && <p className="text-sm text-danger">{error}</p>}
      <button disabled={pending} className="rounded-full bg-brand px-4 py-2.5 text-on-brand" type="submit">{t("auth.forgotSubmit")}</button>
      <Link className="text-sm text-link" href="/login">{t("nav.login")}</Link>
    </form>
  );
}

export function ResetForm() {
  const { t } = useI18n();
  const router = useRouter();
  const params = useSearchParams();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const token = params.get("token") || "";
  return (
    <form className="mx-auto grid w-full max-w-md gap-3 rounded-3xl border border-line bg-surface p-6" onSubmit={async (event) => {
      event.preventDefault();
      setPending(true);
      setError("");
      const form = new FormData(event.currentTarget);
      try {
        await apiSend("/api/auth/reset", "POST", { token, password: String(form.get("password") || ""), confirmPassword: String(form.get("confirmPassword") || "") }, t);
        router.push("/login");
      } catch (caught) {
        setError(caught instanceof Error ? caught.message : t("common.error"));
        setPending(false);
      }
    }}>
      <h1 className="text-2xl font-semibold">{t("auth.resetTitle")}</h1>
      <label className="grid gap-1 text-sm">{t("auth.password")}<PasswordField name="password" required minLength={8} maxLength={72} autoComplete="new-password" className={input} /><PasswordRule /></label>
      <label className="grid gap-1 text-sm">{t("auth.confirm")}<PasswordField name="confirmPassword" required minLength={8} maxLength={72} autoComplete="new-password" className={input} /><CharHint min={8} max={72} /></label>
      {error && <p className="text-sm text-danger">{error}</p>}
      <button disabled={pending} className="rounded-full bg-brand px-4 py-2.5 text-on-brand" type="submit">{t("auth.resetSubmit")}</button>
    </form>
  );
}
