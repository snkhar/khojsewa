import { prisma } from "@/lib/prisma";
import { translate } from "@/i18n/translate";
import { getPublicSettings } from "@/server/settings";
import { sendPush } from "@/server/push";
import { channelPrefs } from "@/server/notify-store";
import { eventForType, templateVarsFromNotice, type ChannelPrefs } from "@/server/notify-catalog";
import { readEmailConfig, readSmsConfig } from "@/server/notify-store";
import { enqueueOutbound } from "@/server/notify-jobs";

type Notice = {
  type: string;
  titleKey: string;
  bodyKey: string;
  vars?: Record<string, string | number>;
  link?: string;
  templateVars?: Record<string, string>;
};

type NotifyOptions = { channels?: Partial<ChannelPrefs> };

export async function notify(userId: string, notice: Notice, options?: NotifyOptions) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { locale: true, email: true, phone: true, profile: { select: { marketingEmail: true } } },
  });
  if (!user) return;
  const locale = user.locale === "en" ? "en" : "ne";
  const title = translate(locale, notice.titleKey, notice.vars);
  const body = translate(locale, notice.bodyKey, notice.vars);
  const event = eventForType(notice.type);
  const prefs: ChannelPrefs = options?.channels
    ? { inApp: options.channels.inApp !== false, email: options.channels.email === true, sms: options.channels.sms === true }
    : event
      ? await channelPrefs(event)
      : { inApp: true, email: true, sms: false };
  if (notice.type === "marketing" && !user.profile?.marketingEmail) {
    prefs.email = false;
    prefs.sms = false;
  }
  const row = prefs.inApp
    ? await prisma.notification.create({ data: { userId, type: notice.type, title, body, link: notice.link ?? null, channel: "in_app" } })
    : null;
  const vars = { ...templateVarsFromNotice(notice.vars, notice.link), ...(notice.templateVars || {}) };
  const settings = await getPublicSettings(locale);
  const keyBase = row?.id || `${userId}:${notice.type}:${notice.link || title}`;
  if (prefs.email && user.email) {
    const email = await readEmailConfig();
    if (email.enabled) {
      await enqueueOutbound({
        userId,
        event: event || notice.type,
        channel: "email",
        recipient: user.email,
        locale,
        noticeTitle: title,
        noticeBody: body,
        vars,
        idempotencyKey: `${keyBase}:email`,
      }).catch((error) => console.error(error));
    } else if (settings.emailProvider === "log") {
      console.info(`[email:${settings.emailProvider}] to=${user.email} subject=${title}`);
    }
  }
  if (prefs.sms && user.phone) {
    const sms = await readSmsConfig();
    if (sms.enabled) {
      await enqueueOutbound({
        userId,
        event: event || notice.type,
        channel: "sms",
        recipient: user.phone,
        locale,
        noticeTitle: title,
        noticeBody: body,
        vars,
        idempotencyKey: `${keyBase}:sms`,
      }).catch((error) => console.error(error));
    } else if (settings.smsProvider === "log") {
      console.info(`[sms:${settings.smsProvider}] to=${user.phone} chars=${body.length}`);
    }
  }
  await sendPush(userId, title, body).catch((error) => console.error(error));
}

export async function notifyAdmins(notice: Notice, options?: NotifyOptions) {
  const admins = await prisma.user.findMany({
    where: { deletedAt: null, status: "ACTIVE", role: { permissions: { some: { permission: { key: "analytics.view" } } } } },
    select: { id: true },
  });
  await Promise.all(admins.map((admin) => notify(admin.id, notice, options)));
}
