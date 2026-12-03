import Link from "next/link";
import { redirect } from "next/navigation";
import type { DeliveryStatus } from "@prisma/client";
import { getI18n } from "@/server/current-user";
import { prisma } from "@/lib/prisma";
import { readEmailConfig, readSmsConfig, listPrefs } from "@/server/notify-store";
import { publicEmail, publicSms } from "@/server/notify-delivery";
import { ensureTemplates } from "@/server/notify-templates";
import { ClearOldLogs, EmailSettingsForm, PrefsForm, RetryButton, SmsSettingsForm, TemplateEditor } from "@/components/notify-admin";
import { Pager } from "@/components/cards";
import { formatDate } from "@/lib/format";

const tabs = [
  ["overview", "admin.notifyOverview"],
  ["email", "admin.notifyEmail"],
  ["sms", "admin.notifySms"],
  ["prefs", "admin.notifyPrefs"],
  ["templates", "admin.notifyTemplates"],
  ["logs", "admin.notifyLogs"],
] as const;

export default async function NotificationSettingsPage({ searchParams }: { searchParams: Promise<{ tab?: string; q?: string; channel?: string; status?: string; event?: string; from?: string; to?: string; page?: string }> }) {
  const params = await searchParams;
  const { user, t, locale, settings } = await getI18n();
  if (!user?.permissions.includes("settings.manage")) redirect("/admin");
  const tab = tabs.some(([key]) => key === params.tab) ? params.tab || "overview" : "overview";
  const [email, sms, prefs, total, unread, emailAccepted, emailFailed, smsAccepted, smsFailed] = await Promise.all([
    readEmailConfig(),
    readSmsConfig(),
    listPrefs(),
    prisma.notification.count(),
    prisma.notification.count({ where: { readAt: null, dismissedAt: null } }),
    prisma.notificationDeliveryLog.count({ where: { channel: "email", status: "ACCEPTED" } }),
    prisma.notificationDeliveryLog.count({ where: { channel: "email", status: "FAILED" } }),
    prisma.notificationDeliveryLog.count({ where: { channel: "sms", status: "ACCEPTED" } }),
    prisma.notificationDeliveryLog.count({ where: { channel: "sms", status: "FAILED" } }),
  ]);
  const statuses: DeliveryStatus[] = ["QUEUED", "PROCESSING", "ACCEPTED", "DELIVERED", "FAILED", "CANCELLED"];
  const status = statuses.find((item) => item === params.status);
  const logPage = Math.max(1, Number(params.page) || 1);
  const logTake = 25;
  const logWhere = {
    ...(params.channel ? { channel: params.channel } : {}),
    ...(status ? { status } : {}),
    ...(params.event ? { event: { contains: params.event } } : {}),
    ...(params.q ? { recipient: { contains: params.q } } : {}),
    ...(params.from || params.to ? { createdAt: { gte: params.from ? new Date(params.from) : undefined, lte: params.to ? new Date(`${params.to}T23:59:59`) : undefined } } : {}),
  };
  const oldCutoff = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000);
  const [logs, logTotal, oldLogs] = tab === "logs" ? await Promise.all([
    prisma.notificationDeliveryLog.findMany({ where: logWhere, orderBy: { createdAt: "desc" }, skip: (logPage - 1) * logTake, take: logTake }),
    prisma.notificationDeliveryLog.count({ where: logWhere }),
    prisma.notificationDeliveryLog.count({ where: { createdAt: { lt: oldCutoff }, status: { in: ["ACCEPTED", "DELIVERED", "FAILED", "CANCELLED"] } } }),
  ]) : [[], 0, 0];
  const templateEvent = params.event && prefs.some((row) => row.event === params.event) ? params.event : prefs[0]?.event || "account.welcome";
  const templates = tab === "templates" ? await loadTemplates(templateEvent) : [];
  const stats = [
    [t("admin.notifyTotal"), total],
    [t("admin.notifyUnread"), unread],
    [`${t("admin.notifyChannelEmail")} · ${t("admin.notifyAccepted")}`, emailAccepted],
    [`${t("admin.notifyChannelEmail")} · ${t("admin.notifyFailed")}`, emailFailed],
    [`${t("admin.notifyChannelSms")} · ${t("admin.notifyAccepted")}`, smsAccepted],
    [`${t("admin.notifyChannelSms")} · ${t("admin.notifyFailed")}`, smsFailed],
  ];
  return (
    <div>
      <h1 className="text-3xl font-semibold">{t("admin.notify")}</h1>
      <p className="mt-1 text-sm text-muted">{t("admin.notifyLead")}</p>
      <div className="mt-4 flex gap-2 overflow-x-auto">
        {tabs.map(([key, label]) => (
          <Link key={key} href={`/admin/settings/notifications?tab=${key}`} className={`whitespace-nowrap rounded-full px-3 py-1.5 text-sm ${tab === key ? "bg-button font-semibold text-button-text" : "border border-line text-muted"}`}>{t(label)}</Link>
        ))}
      </div>
      {tab === "overview" && (
        <div className="mt-4 grid gap-3">
          <p className="text-sm text-muted">{t("admin.notifyAcceptedNote")}</p>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {stats.map(([label, value]) => (
              <article key={label} className="rounded-3xl border border-line bg-card p-4">
                <p className="text-sm text-muted">{label}</p>
                <p className="mt-1 text-2xl font-semibold">{value}</p>
              </article>
            ))}
          </div>
        </div>
      )}
      {tab === "email" && <div className="mt-4 max-w-xl rounded-3xl border border-line bg-card p-4"><EmailSettingsForm config={publicEmail(email)} /></div>}
      {tab === "sms" && <div className="mt-4 max-w-xl rounded-3xl border border-line bg-card p-4"><SmsSettingsForm config={publicSms(sms)} /></div>}
      {tab === "prefs" && <div className="mt-4 rounded-3xl border border-line bg-card p-4"><PrefsForm rows={prefs} /></div>}
      {tab === "templates" && (
        <div className="mt-4 grid gap-3">
          <div className="flex gap-2 overflow-x-auto">
            {prefs.map((row) => (
              <Link key={row.event} href={`/admin/settings/notifications?tab=templates&event=${row.event}`} className={`whitespace-nowrap rounded-full px-3 py-1.5 text-sm ${templateEvent === row.event ? "bg-button font-semibold text-button-text" : "border border-line text-muted"}`}>{row.event}</Link>
            ))}
          </div>
          {templates.map((template) => <TemplateEditor key={template.id} template={template} />)}
        </div>
      )}
      {tab === "logs" && (
        <div className="mt-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted">{t("admin.recordCount", { count: logTotal })}</p>
            <ClearOldLogs count={oldLogs} />
          </div>
          <form className="flex flex-wrap gap-2" action="/admin/settings/notifications">
            <input type="hidden" name="tab" value="logs" />
            <input name="q" defaultValue={params.q || ""} placeholder={t("admin.notifySearch")} className="rounded-full border border-line bg-bg px-3 py-2 text-sm" />
            <input name="event" defaultValue={params.event || ""} placeholder="event" className="rounded-full border border-line bg-bg px-3 py-2 text-sm" />
            <select name="channel" defaultValue={params.channel || ""} className="rounded-full border border-line bg-bg px-3 py-2 text-sm"><option value="">Channel</option><option value="email">Email</option><option value="sms">SMS</option></select>
            <select name="status" defaultValue={params.status || ""} className="rounded-full border border-line bg-bg px-3 py-2 text-sm"><option value="">Status</option>{["QUEUED", "PROCESSING", "ACCEPTED", "DELIVERED", "FAILED", "CANCELLED"].map((status) => <option key={status}>{status}</option>)}</select>
            <input type="date" name="from" defaultValue={params.from || ""} className="rounded-full border border-line bg-bg px-3 py-2 text-sm" />
            <input type="date" name="to" defaultValue={params.to || ""} className="rounded-full border border-line bg-bg px-3 py-2 text-sm" />
            <button className="rounded-full bg-button px-4 py-2 text-sm text-button-text" type="submit">{t("common.search")}</button>
          </form>
          <div className="mt-3 grid gap-2">
            {logs.map((log) => (
              <article key={log.id} className="rounded-2xl border border-line bg-surface p-3 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-medium">{log.event} · {log.channel} · {log.status}</p>
                  {(log.status === "FAILED" || log.status === "CANCELLED") && log.jobId && <RetryButton id={log.jobId} />}
                </div>
                <p className="text-muted">{log.recipient} · {log.provider}{log.providerMessageId ? ` · ${log.providerMessageId}` : ""}</p>
                <p className="text-xs text-muted">{formatDate(log.createdAt, locale, settings.timezone)} · {t("admin.notifyRetry")} {log.attempt}</p>
                {log.error && <p className="text-danger">{log.error}</p>}
              </article>
            ))}
            {!logs.length && <p className="text-sm text-muted">{t("admin.notifyEmptyLogs")}</p>}
          </div>
          <Pager page={logPage} pageCount={Math.max(1, Math.ceil(logTotal / logTake))} path="/admin/settings/notifications" params={{ tab: "logs", q: params.q, channel: params.channel, status: params.status, event: params.event, from: params.from, to: params.to }} />
        </div>
      )}
    </div>
  );
}

async function loadTemplates(event: string) {
  await ensureTemplates();
  return prisma.notificationTemplate.findMany({ where: { event }, orderBy: [{ channel: "asc" }, { locale: "asc" }] });
}
