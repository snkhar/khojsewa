"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { PasswordField } from "@/components/field-hints";
import { useI18n } from "@/components/providers";
import { apiSend } from "@/components/api";

const field = "w-full rounded-2xl border border-line bg-bg px-3 py-2 text-sm";

function useNote() {
  const { t } = useI18n();
  const router = useRouter();
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const [pending, setPending] = useState(false);
  async function run(work: () => Promise<unknown>, success: string) {
    setPending(true);
    setError("");
    setNote("");
    try {
      const result = await work();
      setNote(success);
      router.refresh();
      return result;
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : t("common.error"));
      return null;
    } finally {
      setPending(false);
    }
  }
  return { t, error, note, pending, run };
}

export function EmailSettingsForm({ config }: { config: { enabled: boolean; host: string; port: number; username: string; encryption: string; fromEmail: string; fromName: string; replyTo: string; timeoutMs: number; passwordSet: boolean } }) {
  const { t, error, note, pending, run } = useNote();
  return (
    <form className="grid gap-3" onSubmit={(event) => {
      event.preventDefault();
      const form = new FormData(event.currentTarget);
      void run(() => apiSend("/api/admin/notify", "POST", {
        action: "save-email",
        enabled: form.get("enabled") === "on",
        host: String(form.get("host") || ""),
        port: Number(form.get("port")),
        username: String(form.get("username") || ""),
        password: String(form.get("password") || ""),
        clearPassword: form.get("clearPassword") === "on",
        encryption: String(form.get("encryption")),
        fromEmail: String(form.get("fromEmail") || ""),
        fromName: String(form.get("fromName") || ""),
        replyTo: String(form.get("replyTo") || ""),
        timeoutMs: Number(form.get("timeoutMs")),
      }, t), t("common.saved"));
    }}>
      <label className="flex items-center gap-2 text-sm"><input name="enabled" type="checkbox" defaultChecked={config.enabled} />{t("admin.notifyEnabled")}</label>
      <label className="grid gap-1 text-sm">{t("admin.notifyHost")}<input name="host" defaultValue={config.host} className={field} /></label>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="grid gap-1 text-sm">{t("admin.notifyPort")}<input name="port" type="number" defaultValue={config.port} className={field} /></label>
        <label className="grid gap-1 text-sm">{t("admin.notifyEncryption")}
          <select name="encryption" defaultValue={config.encryption} className={field}><option value="starttls">TLS / STARTTLS</option><option value="ssl">SSL</option><option value="none">None</option></select>
        </label>
      </div>
      <label className="grid gap-1 text-sm">{t("admin.notifyUser")}<input name="username" defaultValue={config.username} autoComplete="off" className={field} /></label>
      <label className="grid gap-1 text-sm">{t("admin.notifyPassword")}<PasswordField name="password" autoComplete="new-password" placeholder={config.passwordSet ? "••••••••" : ""} className={field} /></label>
      {config.passwordSet && <p className="text-xs text-muted">{t("admin.notifyPasswordSet")}</p>}
      <label className="flex items-center gap-2 text-sm"><input name="clearPassword" type="checkbox" />{t("admin.notifyClear")}</label>
      <label className="grid gap-1 text-sm">{t("admin.notifyFrom")}<input name="fromEmail" defaultValue={config.fromEmail} className={field} /></label>
      <label className="grid gap-1 text-sm">{t("admin.notifyFromName")}<input name="fromName" defaultValue={config.fromName} className={field} /></label>
      <label className="grid gap-1 text-sm">{t("admin.notifyReply")}<input name="replyTo" defaultValue={config.replyTo} className={field} /></label>
      <label className="grid gap-1 text-sm">{t("admin.notifyTimeout")}<input name="timeoutMs" type="number" defaultValue={config.timeoutMs} className={field} /></label>
      <button disabled={pending} className="justify-self-start rounded-full bg-button px-4 py-2 text-sm font-semibold text-button-text" type="submit">{t("common.save")}</button>
      {note && <p className="text-sm text-ok">{note}</p>}
      {error && <p className="text-sm text-danger">{error}</p>}
      <TestSender action="test-email" />
    </form>
  );
}

export function SmsSettingsForm({ config }: { config: { enabled: boolean; provider: string; accountSid: string; apiKey: string; senderId: string; fromNumber: string; baseUrl: string; countryCode: string; timeoutMs: number; authStyle: string; secretSet: boolean } }) {
  const { t, error, note, pending, run } = useNote();
  return (
    <form className="grid gap-3" onSubmit={(event) => {
      event.preventDefault();
      const form = new FormData(event.currentTarget);
      void run(() => apiSend("/api/admin/notify", "POST", {
        action: "save-sms",
        enabled: form.get("enabled") === "on",
        provider: String(form.get("provider")),
        accountSid: String(form.get("accountSid") || ""),
        apiKey: String(form.get("apiKey") || ""),
        secret: String(form.get("secret") || ""),
        clearSecret: form.get("clearSecret") === "on",
        senderId: String(form.get("senderId") || ""),
        fromNumber: String(form.get("fromNumber") || ""),
        baseUrl: String(form.get("baseUrl") || ""),
        countryCode: String(form.get("countryCode") || ""),
        timeoutMs: Number(form.get("timeoutMs")),
        authStyle: String(form.get("authStyle")),
      }, t), t("common.saved"));
    }}>
      <label className="flex items-center gap-2 text-sm"><input name="enabled" type="checkbox" defaultChecked={config.enabled} />{t("admin.notifyEnabled")}</label>
      <label className="grid gap-1 text-sm">{t("admin.notifyProvider")}
        <select name="provider" defaultValue={config.provider} className={field}><option value="twilio">Twilio</option><option value="http">HTTPS API</option></select>
      </label>
      <label className="grid gap-1 text-sm">{t("admin.notifySid")}<input name="accountSid" defaultValue={config.accountSid} className={field} /></label>
      <label className="grid gap-1 text-sm">{t("admin.notifyApiKey")}<input name="apiKey" defaultValue={config.apiKey} autoComplete="off" className={field} /></label>
      <label className="grid gap-1 text-sm">{t("admin.notifySecret")}<PasswordField name="secret" autoComplete="new-password" placeholder={config.secretSet ? "••••••••" : ""} className={field} /></label>
      {config.secretSet && <p className="text-xs text-muted">{t("admin.notifySecretSet")}</p>}
      <label className="flex items-center gap-2 text-sm"><input name="clearSecret" type="checkbox" />{t("admin.notifyClear")}</label>
      <label className="grid gap-1 text-sm">{t("admin.notifySender")}<input name="senderId" defaultValue={config.senderId} className={field} /></label>
      <label className="grid gap-1 text-sm">{t("admin.notifyFromNumber")}<input name="fromNumber" defaultValue={config.fromNumber} className={field} /></label>
      <label className="grid gap-1 text-sm">{t("admin.notifyBaseUrl")}<input name="baseUrl" defaultValue={config.baseUrl} placeholder="https://" className={field} /></label>
      <label className="grid gap-1 text-sm">{t("admin.notifyCountry")}<input name="countryCode" defaultValue={config.countryCode} className={field} /></label>
      <label className="grid gap-1 text-sm">Auth
        <select name="authStyle" defaultValue={config.authStyle} className={field}><option value="basic">Basic</option><option value="bearer">Bearer</option></select>
      </label>
      <label className="grid gap-1 text-sm">{t("admin.notifyTimeout")}<input name="timeoutMs" type="number" defaultValue={config.timeoutMs} className={field} /></label>
      <button disabled={pending} className="justify-self-start rounded-full bg-button px-4 py-2 text-sm font-semibold text-button-text" type="submit">{t("common.save")}</button>
      {note && <p className="text-sm text-ok">{note}</p>}
      {error && <p className="text-sm text-danger">{error}</p>}
      <TestSender action="test-sms" />
    </form>
  );
}

function TestSender({ action }: { action: string }) {
  const { t, error, note, pending, run } = useNote();
  const [to, setTo] = useState("");
  return (
    <div className="grid gap-2">
      <input value={to} onChange={(event) => setTo(event.target.value)} className={field} placeholder={action === "test-email" ? "name@example.com" : "98XXXXXXXX"} />
      <button type="button" disabled={pending} className="justify-self-start rounded-full border border-line px-4 py-2 text-sm" onClick={() => void run(() => apiSend("/api/admin/notify", "POST", { action, to }, t), t("admin.notifyAccepted"))}>{t("admin.notifySendTest")}</button>
      {note && <p className="text-sm text-ok">{note}</p>}
      {error && <p className="text-sm text-danger">{error}</p>}
    </div>
  );
}

export function PrefsForm({ rows }: { rows: { event: string; group: string; inApp: boolean; email: boolean; sms: boolean }[] }) {
  const { t, error, note, pending, run } = useNote();
  const [items, setItems] = useState(rows);
  function toggle(event: string, key: "inApp" | "email" | "sms") {
    setItems((current) => current.map((row) => row.event === event ? { ...row, [key]: !row[key] } : row));
  }
  return (
    <form className="grid gap-3" onSubmit={(event) => {
      event.preventDefault();
      void run(() => apiSend("/api/admin/notify", "POST", { action: "save-prefs", rows: items }, t), t("common.saved"));
    }}>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[36rem] text-left text-sm">
          <thead><tr className="text-muted"><th className="py-2">{t("admin.notifyPrefs")}</th><th>{t("admin.notifyInApp")}</th><th>{t("admin.notifyChannelEmail")}</th><th>{t("admin.notifyChannelSms")}</th></tr></thead>
          <tbody>
            {items.map((row) => (
              <tr key={row.event} className="border-t border-line">
                <td className="py-2">{row.event}</td>
                <td><input type="checkbox" checked={row.inApp} onChange={() => toggle(row.event, "inApp")} aria-label={`${row.event} in-app`} /></td>
                <td><input type="checkbox" checked={row.email} onChange={() => toggle(row.event, "email")} aria-label={`${row.event} email`} /></td>
                <td><input type="checkbox" checked={row.sms} onChange={() => toggle(row.event, "sms")} aria-label={`${row.event} sms`} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <button disabled={pending} className="justify-self-start rounded-full bg-button px-4 py-2 text-sm font-semibold text-button-text" type="submit">{t("common.save")}</button>
      {note && <p className="text-sm text-ok">{note}</p>}
      {error && <p className="text-sm text-danger">{error}</p>}
    </form>
  );
}

export function TemplateEditor({ template }: { template: { event: string; channel: string; locale: string; subject: string; body: string; enabled: boolean } }) {
  const { t, error, note, pending, run } = useNote();
  const [preview, setPreview] = useState("");
  return (
    <form className="grid gap-3 rounded-3xl border border-line bg-card p-4" onSubmit={(event) => {
      event.preventDefault();
      const form = new FormData(event.currentTarget);
      void run(() => apiSend("/api/admin/notify", "POST", {
        action: "save-template",
        event: template.event,
        channel: template.channel,
        locale: template.locale,
        subject: String(form.get("subject") || ""),
        body: String(form.get("body") || ""),
        enabled: form.get("enabled") === "on",
      }, t), t("common.saved"));
    }}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-medium">{template.event} · {template.channel} · {template.locale}</p>
        <label className="flex items-center gap-2 text-sm"><input name="enabled" type="checkbox" defaultChecked={template.enabled} />{t("admin.notifyEnabled")}</label>
      </div>
      {template.channel === "email" && <label className="grid gap-1 text-sm">{t("admin.notifySubject")}<input name="subject" defaultValue={template.subject} className={field} /></label>}
      <label className="grid gap-1 text-sm">{t("admin.notifyBody")}<textarea name="body" defaultValue={template.body} rows={4} className={field} /></label>
      <div className="flex flex-wrap gap-2">
        <button disabled={pending} className="rounded-full bg-button px-4 py-2 text-sm font-semibold text-button-text" type="submit">{t("common.save")}</button>
        <button type="button" className="rounded-full border border-line px-4 py-2 text-sm" onClick={async (event) => {
          const form = new FormData((event.currentTarget.form as HTMLFormElement));
          const result = await run(() => apiSend("/api/admin/notify", "POST", {
            action: "preview-template",
            event: template.event,
            channel: template.channel,
            locale: template.locale,
            subject: String(form.get("subject") || ""),
            body: String(form.get("body") || ""),
            enabled: true,
          }, t), t("admin.notifyPreview"));
          if (result && typeof result === "object" && "body" in result) setPreview(String((result as { body: string }).body));
        }}>{t("admin.notifyPreview")}</button>
        <button type="button" className="rounded-full border border-line px-4 py-2 text-sm" onClick={() => void run(() => apiSend("/api/admin/notify", "POST", { action: "restore-template", event: template.event, channel: template.channel, locale: template.locale }, t), t("admin.notifyRestore"))}>{t("admin.notifyRestore")}</button>
      </div>
      {preview && <pre className="whitespace-pre-wrap rounded-2xl bg-bg p-3 text-sm">{preview}</pre>}
      {note && <p className="text-sm text-ok">{note}</p>}
      {error && <p className="text-sm text-danger">{error}</p>}
    </form>
  );
}

export function ClearOldLogs({ count }: { count: number }) {
  const { t, error, note, pending, run } = useNote();
  return (
    <div className="flex flex-wrap items-center gap-3 text-sm">
      <p className="text-muted">{t("admin.notifyOldCount", { count })}</p>
      <button type="button" disabled={pending || count === 0} className="rounded-full border border-line px-3 py-1.5 disabled:opacity-50" onClick={() => void run(() => apiSend("/api/admin/notify", "POST", { action: "purge-logs" }, t), t("admin.notifyClearOld"))}>{t("admin.notifyClearOld")}</button>
      {note && <span className="text-ok">{note}</span>}
      {error && <span className="text-danger">{error}</span>}
    </div>
  );
}

export function RetryButton({ id }: { id: string }) {
  const { t, error, pending, run } = useNote();
  return (
    <span>
      <button type="button" disabled={pending} className="text-sm text-link" onClick={() => void run(() => apiSend("/api/admin/notify", "POST", { action: "retry", id }, t), t("admin.notifyRetry"))}>{t("admin.notifyRetry")}</button>
      {error && <span className="ml-2 text-xs text-danger">{error}</span>}
    </span>
  );
}
