import Link from "next/link";
import { redirect } from "next/navigation";
import { getI18n } from "@/server/current-user";
import { getInquiry, listInquiries } from "@/server/inquiries";
import { formatMoney } from "@/lib/format";
import { UserAvatar } from "@/components/user-avatar";
import { InquiryComposer, InquiryLive, InquiryStatusButton } from "@/components/inquiry-desk";
import { BulkCheck, BulkScope } from "@/components/bulk-actions";

function when(date: Date, t: (key: string, vars?: Record<string, string | number>) => string) {
  const minutes = Math.max(0, Math.round((Date.now() - date.getTime()) / 60000));
  if (minutes < 1) return t("inquiry.justNow");
  if (minutes < 60) return t("inquiry.minutesAgo", { count: minutes });
  if (minutes < 60 * 24) return t("inquiry.hoursAgo", { count: Math.round(minutes / 60) });
  const days = Math.round(minutes / 1440);
  return t("inquiry.daysAgo", { count: days });
}

function place(area: string | null, city: string, cityNe: string, locale: string) {
  const cityName = locale === "en" ? city : cityNe || city;
  return [area, cityName].filter(Boolean).join(", ");
}

function dayKey(date: Date) {
  return date.toISOString().slice(0, 10);
}

export default async function InquiriesPage({ searchParams }: { searchParams: Promise<{ box?: string; filter?: string; q?: string; page?: string; id?: string }> }) {
  const params = await searchParams;
  const { user, t, locale } = await getI18n();
  if (!user) redirect("/login");
  const box = params.box === "received" ? "received" : "sent";
  const list = await listInquiries(user, params);
  const selected = params.id ? await getInquiry(user, params.id).catch(() => null) : null;
  const filters = box === "received"
    ? [["all", "inquiry.filter.all"], ["unread", "inquiry.filter.unread"], ["active", "inquiry.filter.active"], ["responded", "inquiry.filter.responded"], ["closed", "inquiry.filter.closed"]]
    : [["all", "inquiry.filter.all"], ["replies", "inquiry.filter.replies"], ["active", "inquiry.filter.active"], ["closed", "inquiry.filter.closed"]];
  const query = (extra: Record<string, string | undefined>) => {
    const search = new URLSearchParams();
    const next = { box, filter: params.filter, q: params.q, page: params.page, id: params.id, ...extra };
    for (const [key, value] of Object.entries(next)) {
      if (value && !(key === "box" && value === "sent") && !(key === "filter" && value === "all") && !(key === "page" && value === "1")) search.set(key, value);
    }
    const text = search.toString();
    return text ? `/dashboard/inquiries?${text}` : "/dashboard/inquiries";
  };
  return (
    <div>
      <div className={`flex flex-wrap items-end justify-between gap-3 ${selected ? "hidden lg:flex" : ""}`}>
        <div>
          <h1 className="text-2xl font-semibold">{box === "received" ? t("inquiry.receivedTitle") : t("inquiry.sentTitle")}</h1>
          <p className="text-sm text-muted">{box === "received" ? t("inquiry.receivedSub") : t("inquiry.sentSub")}</p>
        </div>
        <form action="/dashboard/inquiries" className="flex gap-2">
          {box === "received" && <input type="hidden" name="box" value="received" />}
          <input name="q" defaultValue={params.q || ""} placeholder={t("inquiry.search")} className="w-48 rounded-full border border-line bg-bg px-4 py-2 text-sm" />
        </form>
      </div>
      <div className={`mt-4 flex gap-2 overflow-x-auto ${selected ? "hidden lg:flex" : ""}`}>
        {filters.map(([value, key]) => (
          <Link key={value} href={query({ filter: value, page: undefined, id: undefined })} className={`whitespace-nowrap rounded-full px-3 py-1.5 text-sm ${(params.filter || "all") === value ? "bg-button font-semibold text-button-text" : "border border-line text-muted"}`}>{t(key)}</Link>
        ))}
      </div>
      {!list.items.length && (
        <div className="mt-6 rounded-3xl border border-line bg-card p-8 text-center">
          <p className="text-lg font-semibold">{t("inquiry.emptyTitle")}</p>
          <p className="mt-2 text-sm text-muted">{box === "received" ? t("inquiry.emptyReceived") : t("inquiry.emptySent")}</p>
          <Link href="/properties" className="mt-4 inline-block rounded-full bg-button px-4 py-2 text-sm font-semibold text-button-text">{t("inquiry.browse")}</Link>
        </div>
      )}
      {list.items.length > 0 && (
        <div className="mt-4 grid items-start gap-4 lg:grid-cols-[minmax(280px,0.85fr)_minmax(0,1.25fr)]">
          <div className={`grid max-h-[72vh] gap-2 overflow-y-auto ${selected ? "hidden lg:grid" : ""}`}>
            <BulkScope
              kind="thread"
              ids={list.items.map((item) => item.id)}
              actions={[{ id: "close", label: t("inquiry.close") }, { id: "reopen", label: t("inquiry.reopen") }]}
            >
            {list.items.map((item) => {
              const active = item.id === selected?.id;
              const located = place(item.property.areaName, item.property.cityName, item.property.cityNameNe, locale);
              return (
                <div key={item.id} className={`flex items-start gap-2 rounded-2xl border p-3 ${active ? "border-brand bg-card" : "border-line bg-surface"}`}>
                <BulkCheck id={item.id} />
                <Link href={query({ id: item.id })} className="grid min-w-0 flex-1 grid-cols-[72px_minmax(0,1fr)] gap-3">
                  <div className="h-[72px] overflow-hidden rounded-xl bg-bg">{item.property.image ? <img src={item.property.image} alt="" className="h-full w-full object-cover" /> : null}</div>
                  <div className="min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <p className="truncate font-semibold">{item.property.title}</p>
                      <span className="shrink-0 rounded-full bg-brand/15 px-2 py-0.5 text-[11px] text-brand">{t(`inquiry.status.${item.status}`)}</span>
                    </div>
                    {located && <p className="truncate text-xs text-muted">{located}</p>}
                    <p className="text-sm font-medium text-brand">{formatMoney(item.property.price, item.property.currency, locale)}{item.property.listingType === "RENT" ? ` ${t("price.perMonth")}` : ""}</p>
                    <div className="mt-1 flex items-center gap-2 text-xs text-muted">
                      <UserAvatar name={item.person.name} url={item.person.avatarUrl} size={20} />
                      <span className="truncate">{item.person.name}</span>
                      <span className="ml-auto shrink-0">{when(item.updatedAt, t)}</span>
                      {item.unread > 0 && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-button px-1 text-[11px] text-button-text">{item.unread}</span>}
                    </div>
                    <p className="mt-1 truncate text-xs text-muted">{item.preview}</p>
                    <p className="text-[11px] text-muted">{item.reference}</p>
                  </div>
                </Link>
                </div>
              );
            })}
            </BulkScope>
          </div>
          <section className={`flex h-[calc(100dvh-8rem)] flex-col overflow-hidden rounded-3xl border border-line bg-card lg:h-auto lg:min-h-[68vh] ${selected ? "" : "hidden lg:flex"}`}>
            {!selected && <div className="grid min-h-80 place-items-center p-8 text-center text-sm text-muted">{t("inquiry.pick")}</div>}
            {selected && (
              <>
                <InquiryLive id={selected.id} />
                <header className="border-b border-line p-3 sm:p-4">
                  <div className="flex items-center gap-3">
                    <Link href={query({ id: undefined })} className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-line text-sm lg:hidden" aria-label={t("inquiry.back")}>‹</Link>
                    <div className="h-14 w-16 shrink-0 overflow-hidden rounded-xl bg-bg">{selected.property.image ? <img src={selected.property.image} alt="" className="h-full w-full object-cover" /> : null}</div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold">{selected.property.title}</p>
                      <p className="truncate text-xs text-muted">{place(selected.property.areaName, selected.property.cityName, selected.property.cityNameNe, locale)}</p>
                      <p className="truncate text-sm font-medium text-brand">{formatMoney(selected.property.price, selected.property.currency, locale)}{selected.property.listingType === "RENT" ? ` ${t("price.perMonth")}` : ""}</p>
                    </div>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2">
                    <div className="flex min-w-0 items-center gap-2">
                      <UserAvatar name={selected.person.name} url={selected.person.avatarUrl} size={32} />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">{selected.person.name}</p>
                        <p className="text-xs text-muted">{selected.reference}</p>
                      </div>
                    </div>
                    <span className="rounded-full bg-brand/15 px-2 py-0.5 text-xs text-brand">{t(`inquiry.status.${selected.status}`)}</span>
                    <Link className="text-sm text-link" href={`/property/${selected.property.slug}`}>{t("card.viewDetails")}</Link>
                    <InquiryStatusButton id={selected.id} status={selected.status} />
                  </div>
                </header>
                <div className="grid flex-1 content-start gap-3 overflow-y-auto p-4">
                  {selected.messages.map((message, index) => {
                    const showDay = index === 0 || dayKey(message.createdAt) !== dayKey(selected.messages[index - 1].createdAt);
                    return (
                      <div key={message.id}>
                        {showDay && <p className="mb-2 text-center text-xs text-muted">{message.createdAt.toLocaleDateString(locale === "en" ? "en" : "ne")}</p>}
                        <div className={`flex ${message.mine ? "justify-end" : "justify-start"}`}>
                          <div className={`max-w-[80%] rounded-2xl px-3 py-2 text-sm ${message.mine ? "bg-button text-button-text" : "border border-line bg-surface"}`}>
                            <p className="whitespace-pre-wrap">{message.body}</p>
                            <p className={`mt-1 text-[11px] ${message.mine ? "text-button-text/80" : "text-muted"}`}>{message.createdAt.toLocaleTimeString(locale === "en" ? "en" : "ne", { hour: "2-digit", minute: "2-digit" })}{message.mine ? ` · ${message.read ? t("inquiry.read") : t("inquiry.sentMark")}` : ""}</p>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                  {!selected.messages.length && <p className="text-sm text-muted">{t("inquiry.noMessages")}</p>}
                </div>
                <InquiryComposer id={selected.id} closed={selected.status === "CLOSED"} />
              </>
            )}
          </section>
        </div>
      )}
      {list.pageCount > 1 && (
        <div className="mt-4 flex gap-2 text-sm">
          {list.page > 1 && <Link className="text-link" href={query({ page: String(list.page - 1) })}>{t("inquiry.prev")}</Link>}
          <span className="text-muted">{list.page} / {list.pageCount}</span>
          {list.page < list.pageCount && <Link className="text-link" href={query({ page: String(list.page + 1) })}>{t("inquiry.next")}</Link>}
        </div>
      )}
    </div>
  );
}
