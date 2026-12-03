"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useI18n } from "@/components/providers";
import { AvatarEditor } from "@/components/user-avatar";
import { CharHint, PasswordField, PasswordRule, imageSizeForSetting } from "@/components/field-hints";
import { ImageUrlField, isImageSettingKey } from "@/components/image-url-field";
import { apiSend } from "@/components/api";

const input = "w-full rounded-2xl border border-line bg-bg px-3 py-2 text-sm";

function useSaver() {
  const { t } = useI18n();
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  async function run(work: () => Promise<unknown>) {
    setPending(true);
    setError("");
    try {
      await work();
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : t("common.error"));
    } finally {
      setPending(false);
    }
  }
  return { t, error, pending, run };
}

export function SettingsForm({ initial }: { initial: Record<string, string> }) {
  const { t, error, pending, run } = useSaver();
  const keys = Object.keys(initial).filter((key) => key !== "pwa_config");
  const [images, setImages] = useState<Record<string, string>>(() => {
    const next: Record<string, string> = {};
    for (const key of keys) if (isImageSettingKey(key)) next[key] = initial[key] || "";
    return next;
  });
  return (
    <form className="grid gap-3" onSubmit={(event) => {
      event.preventDefault();
      const data = new FormData(event.currentTarget);
      const payload: Record<string, string> = {};
      for (const key of keys) payload[key] = String(data.get(key) ?? "");
      void run(() => apiSend("/api/settings", "PATCH", payload, t));
    }}>
      {keys.map((key) => isImageSettingKey(key) ? (
        <ImageUrlField key={key} name={key} label={key} size={imageSizeForSetting(key)} value={images[key] ?? ""} onChange={(url) => setImages((current) => ({ ...current, [key]: url }))} />
      ) : (
        <label key={key} className="grid gap-1 text-sm">
          {key}
          {key === "why_points" || key.includes("description") ? <textarea name={key} rows={4} className={input} defaultValue={initial[key]} /> : <input name={key} className={input} defaultValue={initial[key]} />}
        </label>
      ))}
      {error && <p className="text-sm text-danger">{error}</p>}
      <button disabled={pending} className="justify-self-start rounded-full bg-brand px-4 py-2 text-sm text-on-brand" type="submit">{pending ? t("common.loading") : t("admin.saveSettings")}</button>
    </form>
  );
}

export function SponsorForm({ options }: { options: { properties: { id: string; label: string }[]; businesses: { id: string; label: string }[]; posts: { id: string; label: string }[] } }) {
  const { t, error, pending, run } = useSaver();
  const [type, setType] = useState<"PROPERTY" | "BUSINESS" | "BUSINESS_POST">("PROPERTY");
  const list = type === "PROPERTY" ? options.properties : type === "BUSINESS" ? options.businesses : options.posts;
  const placements = ["HOMEPAGE_LISTINGS", "SPONSORED_PROPERTIES", "SPONSORED_BUSINESSES", "SPONSORED_OFFERS", "FEATURED_PROMOTIONS", "SPONSORED_CONTENT"];
  return (
    <form className="grid gap-3 rounded-3xl border border-line bg-surface p-4" onSubmit={(event) => {
      event.preventDefault();
      const form = new FormData(event.currentTarget);
      void run(() => apiSend("/api/sponsored", "POST", {
        targetType: type,
        targetId: String(form.get("targetId")),
        placement: String(form.get("placement")),
        priority: Number(form.get("priority")),
        startDate: String(form.get("startDate")),
        endDate: String(form.get("endDate")),
        isActive: form.get("isActive") === "on",
      }, t));
    }}>
      <select className={input} value={type} onChange={(event) => setType(event.target.value as typeof type)}>
        <option value="PROPERTY">{t("admin.properties")}</option>
        <option value="BUSINESS">{t("admin.businesses")}</option>
        <option value="BUSINESS_POST">{t("admin.promotions")}</option>
      </select>
      <select name="targetId" required className={input}>{list.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}</select>
      <select name="placement" className={input}>{placements.map((item) => <option key={item} value={item}>{t(`placement.${item}`)}</option>)}</select>
      <select name="priority" className={input} defaultValue="2">{[1, 2, 3].map((item) => <option key={item} value={item}>{t(`priority.${item}`)}</option>)}</select>
      <input name="startDate" type="datetime-local" required className={input} />
      <input name="endDate" type="datetime-local" required className={input} />
      <label className="flex items-center gap-2 text-sm"><input name="isActive" type="checkbox" defaultChecked />{t("admin.active")}</label>
      {error && <p className="text-sm text-danger">{error}</p>}
      <button disabled={pending || list.length === 0} className="rounded-full bg-brand px-4 py-2 text-sm text-on-brand" type="submit">{t("admin.createAd")}</button>
    </form>
  );
}

export function SponsorshipToggle({ item }: { item: { id: string; targetType: string; targetId: string; placement: string; priority: number; startDate: string; endDate: string; isActive: boolean } }) {
  const { t, pending, run } = useSaver();
  return (
    <button type="button" disabled={pending} className="rounded-full border border-line px-3 py-1 text-xs" onClick={() => run(() => apiSend(`/api/sponsored/${item.id}`, "PATCH", { ...item, isActive: !item.isActive, startDate: item.startDate, endDate: item.endDate }, t))}>
      {item.isActive ? t("admin.suspend") : t("admin.active")}
    </button>
  );
}

export function RequestEditor({ request, members }: { request: Record<string, unknown>; members: { id: string; name: string }[] }) {
  const { t, error, pending, run } = useSaver();
  const statuses = ["NEW", "CONTACT_PENDING", "CONTACTED", "DISCUSSION", "CONFIRMED", "PRODUCTION", "VIDEO_READY", "PUBLISHED", "COMPLETED", "CANCELLED"];
  return (
    <form className="grid gap-3" onSubmit={(event) => {
      event.preventDefault();
      const form = new FormData(event.currentTarget);
      void run(() => apiSend(`/api/content-requests/${request.id}`, "PATCH", Object.fromEntries(form.entries()), t));
    }}>
      <select name="status" defaultValue={String(request.status)} className={input}>{statuses.map((status) => <option key={status} value={status}>{t(`status.${status}`)}</option>)}</select>
      <select name="assignedToId" defaultValue={String(request.assignedToId ?? "")} className={input}>
        <option value="">{t("common.none")}</option>
        {members.map((member) => <option key={member.id} value={member.id}>{member.name}</option>)}
      </select>
      <input name="agreedPrice" type="number" placeholder={t("admin.agreedPrice")} defaultValue={request.agreedPrice == null ? "" : String(request.agreedPrice)} className={input} />
      <input name="scheduledAt" type="date" defaultValue={String(request.scheduledAt ?? "")} className={input} />
      <input name="publishedVideoUrl" placeholder={t("admin.videoUrl")} defaultValue={String(request.publishedVideoUrl ?? "")} className={input} />
      <textarea name="internalNotes" placeholder={t("admin.notes")} defaultValue={String(request.internalNotes ?? "")} className={input} rows={4} />
      {error && <p className="text-sm text-danger">{error}</p>}
      <button disabled={pending} className="justify-self-start rounded-full bg-brand px-4 py-2 text-sm text-on-brand" type="submit">{t("common.save")}</button>
    </form>
  );
}

export function UserControls({ user, roles }: { user: { id: string; roleId: string; status: string }; roles: { id: string; nameEn: string; nameNe: string }[] }) {
  const { t, pending, run } = useSaver();
  const { locale } = useI18n();
  return (
    <div className="flex flex-wrap gap-2">
      <select disabled={pending} className={input} defaultValue={user.roleId} onChange={(event) => run(() => apiSend(`/api/admin/users/${user.id}`, "PATCH", { roleId: event.target.value }, t))}>
        {roles.map((role) => <option key={role.id} value={role.id}>{locale === "en" ? role.nameEn : role.nameNe}</option>)}
      </select>
      <button type="button" disabled={pending} className="rounded-full border border-line px-3 py-1 text-xs" onClick={() => run(() => apiSend(`/api/admin/users/${user.id}`, "PATCH", { status: user.status === "ACTIVE" ? "SUSPENDED" : "ACTIVE" }, t))}>
        {user.status === "ACTIVE" ? t("admin.suspendUser") : t("admin.activateUser")}
      </button>
    </div>
  );
}

export function CategoryCreator({ kind }: { kind: "property" | "business" }) {
  const { t, error, pending, run } = useSaver();
  return (
    <form className="grid gap-2 md:grid-cols-4" onSubmit={(event) => {
      event.preventDefault();
      const form = new FormData(event.currentTarget);
      void run(async () => {
        await apiSend("/api/categories", "POST", { kind, nameEn: String(form.get("nameEn")), nameNe: String(form.get("nameNe")), defaultType: String(form.get("defaultType") || "") || null }, t);
        event.currentTarget.reset();
      });
    }}>
      <input name="nameEn" required placeholder={t("common.nameEn")} className={input} />
      <input name="nameNe" required placeholder={t("common.nameNe")} className={input} />
      {kind === "property" && <select name="defaultType" className={input}><option value="">{t("common.all")}</option><option value="RENT">{t("nav.rent")}</option><option value="SALE">{t("card.sale")}</option></select>}
      <button disabled={pending} className="rounded-full bg-brand px-4 py-2 text-sm text-on-brand" type="submit">{t("admin.addCategory")}</button>
      {error && <p className="text-sm text-danger md:col-span-4">{error}</p>}
    </form>
  );
}

export function LocationCreator({ parents }: { parents: { id: string; name: string }[] }) {
  const { t, error, pending, run } = useSaver();
  return (
    <form className="grid gap-2 md:grid-cols-3" onSubmit={(event) => {
      event.preventDefault();
      const form = new FormData(event.currentTarget);
      void run(() => apiSend("/api/locations", "POST", {
        name: String(form.get("name")),
        nameNe: String(form.get("nameNe")),
        type: String(form.get("type")),
        parentId: String(form.get("parentId") || ""),
        latitude: form.get("latitude") ? Number(form.get("latitude")) : null,
        longitude: form.get("longitude") ? Number(form.get("longitude")) : null,
      }, t));
    }}>
      <input name="name" required placeholder={t("common.nameEn")} className={input} />
      <input name="nameNe" required placeholder={t("common.nameNe")} className={input} />
      <select name="type" className={input}><option value="province">province</option><option value="district">district</option><option value="city">city</option></select>
      <select name="parentId" className={input}><option value="">{t("common.none")}</option>{parents.map((parent) => <option key={parent.id} value={parent.id}>{parent.name}</option>)}</select>
      <input name="latitude" type="number" step="any" placeholder={t("form.lat")} className={input} />
      <input name="longitude" type="number" step="any" placeholder={t("form.lng")} className={input} />
      <button disabled={pending} className="rounded-full bg-brand px-4 py-2 text-sm text-on-brand" type="submit">{t("admin.addLocation")}</button>
      {error && <p className="text-sm text-danger md:col-span-3">{error}</p>}
    </form>
  );
}

export function ReportButtons({ id }: { id: string }) {
  const { t, pending, run } = useSaver();
  return (
    <div className="flex gap-2">
      {["REVIEWING", "RESOLVED", "DISMISSED"].map((status) => (
        <button key={status} type="button" disabled={pending} className="rounded-full border border-line px-3 py-1 text-xs" onClick={() => run(() => apiSend(`/api/reports/${id}`, "PATCH", { status }, t))}>{t(`status.${status}`)}</button>
      ))}
    </div>
  );
}

export function RoleMatrix({ roles, permissions }: { roles: { id: string; key: string; nameEn: string; permissionIds: string[] }[]; permissions: { id: string; key: string }[] }) {
  const { t, error, pending, run } = useSaver();
  return (
    <div className="space-y-6">
      {roles.map((role) => (
        <form key={role.id} className="rounded-3xl border border-line p-4" onSubmit={(event) => {
          event.preventDefault();
          const picked = [...new FormData(event.currentTarget).keys()];
          void run(() => apiSend("/api/admin/roles", "POST", { roleId: role.id, permissionIds: picked }, t));
        }}>
          <p className="font-medium">{role.nameEn} · {role.key}</p>
          <div className="mt-2 grid gap-1 md:grid-cols-2">
            {permissions.map((permission) => (
              <label key={permission.id} className="flex items-center gap-2 text-sm">
                <input type="checkbox" name={permission.id} defaultChecked={role.permissionIds.includes(permission.id)} />
                {permission.key}
              </label>
            ))}
          </div>
          <button disabled={pending} className="mt-3 rounded-full bg-brand px-3 py-1.5 text-sm text-on-brand" type="submit">{t("common.save")}</button>
        </form>
      ))}
      <form className="flex flex-wrap gap-2" onSubmit={(event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        void run(() => apiSend("/api/admin/roles", "POST", { nameEn: String(form.get("nameEn")), nameNe: String(form.get("nameNe")) }, t));
      }}>
        <input name="nameEn" required placeholder={t("common.nameEn")} className={input} />
        <input name="nameNe" required placeholder={t("common.nameNe")} className={input} />
        <button className="rounded-full border border-line px-4 py-2 text-sm" type="submit">{t("admin.addRole")}</button>
      </form>
      {error && <p className="text-sm text-danger">{error}</p>}
      <p className="text-sm text-muted">{t("admin.relogin")}</p>
    </div>
  );
}

export function LanguageEditor({ locale, keys, overrides, base }: { locale: string; keys: string[]; overrides: Record<string, string>; base: Record<string, string> }) {
  const { t } = useI18n();
  const [query, setQuery] = useState("");
  const [note, setNote] = useState("");
  const visible = keys.filter((key) => key.includes(query) || (base[key] || "").toLowerCase().includes(query.toLowerCase())).slice(0, 40);
  return (
    <div className="grid gap-3">
      <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t("common.search")} className={input} />
      {visible.map((key) => (
        <form key={key} className="grid gap-1" onSubmit={async (event) => {
          event.preventDefault();
          const value = String(new FormData(event.currentTarget).get("value") ?? "");
          await apiSend("/api/translations", "POST", { locale, key, value }, t);
          setNote(t("common.success"));
        }}>
          <span className="text-xs text-muted">{key}</span>
          <div className="flex gap-2">
            <input name="value" defaultValue={overrides[key] ?? ""} placeholder={base[key]} className={input} />
            <button className="rounded-full border border-line px-3 text-sm" type="submit">{t("common.save")}</button>
          </div>
        </form>
      ))}
      {note && <p className="text-sm text-ok">{note}</p>}
    </div>
  );
}

export function AccountForm({ account }: { account: { name: string; email: string; phone: string | null; locale: string; whatsapp: string; address: string; bio: string; contactPreference: string; marketingEmail?: boolean; avatarUrl?: string | null } }) {
  const { t, error, pending, run } = useSaver();
  const [message, setMessage] = useState("");
  return (
    <div className="grid gap-8">
      <section className="rounded-2xl border border-line bg-surface p-4">
        <h2 className="mb-3 text-sm font-semibold">{t("account.photo")}</h2>
        <AvatarEditor name={account.name} avatarUrl={account.avatarUrl} />
      </section>
      <form className="grid gap-3" onSubmit={(event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        void run(async () => {
          await apiSend("/api/account", "PATCH", {
            name: String(form.get("name")),
            phone: String(form.get("phone")),
            locale: String(form.get("locale")),
            whatsapp: String(form.get("whatsapp")),
            address: String(form.get("address")),
            bio: String(form.get("bio")),
            contactPreference: String(form.get("contactPreference")),
            marketingEmail: form.get("marketingEmail") === "on",
          }, t);
          setMessage(t("account.saved"));
        });
      }}>
        <label className="grid gap-1 text-sm">{t("auth.name")}<input name="name" required minLength={2} maxLength={80} defaultValue={account.name} className={input} /><CharHint min={2} max={80} /></label>
        <p className="text-sm text-muted">{account.email}</p>
        <label className="grid gap-1 text-sm">{t("auth.phone")}<input name="phone" required minLength={7} maxLength={20} defaultValue={account.phone ?? ""} className={input} /><CharHint min={7} max={20} /></label>
        <label className="grid gap-1 text-sm">{t("nav.language")}<select name="locale" defaultValue={account.locale} className={input}><option value="ne">नेपाली</option><option value="en">English</option></select></label>
        <label className="grid gap-1 text-sm">{t("form.whatsapp")}<input name="whatsapp" defaultValue={account.whatsapp} className={input} /></label>
        <label className="grid gap-1 text-sm">{t("form.address")}<input name="address" defaultValue={account.address} className={input} /></label>
        <label className="grid gap-1 text-sm">{t("form.description")}<textarea name="bio" defaultValue={account.bio} className={input} /></label>
        <input type="hidden" name="contactPreference" value={account.contactPreference} />
        <label className="flex items-start gap-2 text-sm"><input name="marketingEmail" type="checkbox" defaultChecked={account.marketingEmail} /><span>{t("account.marketing")}<span className="mt-1 block text-xs text-muted">{t("account.marketingHint")}</span></span></label>
        <button disabled={pending} className="justify-self-start rounded-full bg-brand px-4 py-2 text-sm text-on-brand" type="submit">{t("common.save")}</button>
      </form>
      <form className="grid gap-3" onSubmit={(event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        void run(async () => {
          await apiSend("/api/account", "POST", { currentPassword: String(form.get("currentPassword")), newPassword: String(form.get("newPassword")) }, t);
          setMessage(t("account.passwordSaved"));
        });
      }}>
        <h2 className="font-semibold">{t("account.password")}</h2>
        <PasswordField name="currentPassword" required maxLength={72} autoComplete="current-password" placeholder={t("account.currentPassword")} className={input} />
        <PasswordField name="newPassword" required minLength={8} maxLength={72} autoComplete="new-password" placeholder={t("account.newPassword")} className={input} />
        <PasswordRule />
        <button disabled={pending} className="justify-self-start rounded-full border border-line px-4 py-2 text-sm" type="submit">{t("common.save")}</button>
      </form>
      {message && <p className="text-sm text-ok">{message}</p>}
      {error && <p className="text-sm text-danger">{error}</p>}
    </div>
  );
}

export function BannerForm() {
  const { t, error, pending, run } = useSaver();
  return (
    <form className="grid gap-2 md:grid-cols-2" onSubmit={(event) => {
      event.preventDefault();
      const form = new FormData(event.currentTarget);
      void run(() => apiSend("/api/banners", "POST", { title: String(form.get("title")), subtitle: String(form.get("subtitle")), linkUrl: String(form.get("linkUrl")) }, t));
    }}>
      <input name="title" required minLength={2} placeholder={t("form.title")} className={input} />
      <input name="subtitle" placeholder={t("form.description")} className={input} />
      <input name="linkUrl" placeholder="https://" className={input} />
      <button disabled={pending} className="rounded-full bg-brand px-4 py-2 text-sm text-on-brand" type="submit">{t("common.save")}</button>
      {error && <p className="text-sm text-danger md:col-span-2">{error}</p>}
    </form>
  );
}
