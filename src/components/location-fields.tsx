"use client";

import { useEffect, useState } from "react";
import { useI18n } from "@/components/providers";
import { placeName } from "@/lib/format";

type Location = { id: string; name: string; nameNe: string };

export function LocationFields({
  value,
  onChange,
}: {
  value: { provinceId: string; districtId: string; cityId: string };
  onChange: (next: { provinceId: string; districtId: string; cityId: string }) => void;
}) {
  const { t, locale } = useI18n();
  const [provinces, setProvinces] = useState<Location[]>([]);
  const [districts, setDistricts] = useState<Location[]>([]);
  const [cities, setCities] = useState<Location[]>([]);

  const keep = [value.provinceId, value.districtId, value.cityId].filter(Boolean).join(",");
  useEffect(() => {
    fetch(`/api/locations${keep ? `?keep=${encodeURIComponent(keep)}` : ""}`).then((response) => response.json()).then((data) => setProvinces(data.locations ?? []));
  }, [keep]);
  useEffect(() => {
    if (!value.provinceId) return setDistricts([]);
    fetch(`/api/locations?parentId=${value.provinceId}${keep ? `&keep=${encodeURIComponent(keep)}` : ""}`).then((response) => response.json()).then((data) => setDistricts(data.locations ?? []));
  }, [value.provinceId, keep]);
  useEffect(() => {
    if (!value.districtId) return setCities([]);
    fetch(`/api/locations?parentId=${value.districtId}${keep ? `&keep=${encodeURIComponent(keep)}` : ""}`).then((response) => response.json()).then((data) => setCities(data.locations ?? []));
  }, [value.districtId, keep]);

  const selectClass = "w-full rounded-2xl border border-line bg-bg px-3 py-2.5";
  return (
    <div className="grid gap-3 md:grid-cols-3">
      <label className="grid gap-1 text-sm">
        {t("form.province")}
        <select className={selectClass} value={value.provinceId} onChange={(event) => onChange({ provinceId: event.target.value, districtId: "", cityId: "" })}>
          <option value="">{t("common.none")}</option>
          {provinces.map((item) => <option key={item.id} value={item.id}>{placeName(locale, item)}</option>)}
        </select>
      </label>
      <label className="grid gap-1 text-sm">
        {t("form.district")}
        <select className={selectClass} value={value.districtId} onChange={(event) => onChange({ ...value, districtId: event.target.value, cityId: "" })}>
          <option value="">{t("common.none")}</option>
          {districts.map((item) => <option key={item.id} value={item.id}>{placeName(locale, item)}</option>)}
        </select>
      </label>
      <label className="grid gap-1 text-sm">
        {t("form.city")}
        <select className={selectClass} value={value.cityId} onChange={(event) => onChange({ ...value, cityId: event.target.value })}>
          <option value="">{t("common.none")}</option>
          {cities.map((item) => <option key={item.id} value={item.id}>{placeName(locale, item)}</option>)}
        </select>
      </label>
    </div>
  );
}
