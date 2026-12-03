"use client";

import { useState } from "react";
import { useI18n } from "@/components/providers";

export function CharHint({ min, max }: { min?: number; max?: number }) {
  const { t } = useI18n();
  if (min && max) return <span className="text-xs text-muted">{t("hint.charsRange", { min, max })}</span>;
  if (max) return <span className="text-xs text-muted">{t("hint.charsMax", { max })}</span>;
  if (min) return <span className="text-xs text-muted">{t("hint.charsMin", { min })}</span>;
  return null;
}

export function ImageSizeHint({ size }: { size: string }) {
  const { t } = useI18n();
  return <span className="text-xs text-muted">{t("hint.imageSize", { size })}</span>;
}

export function PasswordRule() {
  const { t } = useI18n();
  return <span className="text-xs text-muted">{t("hint.passwordRule")}</span>;
}

export function imageSizeForSetting(key: string) {
  if (/favicon/.test(key)) return "64×64";
  if (/icon|logo/.test(key)) return "512×512";
  if (/hero|banner|cover|background/.test(key)) return "1600×700";
  if (/share|og/.test(key)) return "1200×630";
  return "1200×800";
}

export function PasswordField({
  name,
  required,
  minLength,
  maxLength,
  autoComplete,
  placeholder,
  className = "",
  defaultValue,
}: {
  name: string;
  required?: boolean;
  minLength?: number;
  maxLength?: number;
  autoComplete?: string;
  placeholder?: string;
  className?: string;
  defaultValue?: string;
}) {
  const { t } = useI18n();
  const [shown, setShown] = useState(false);
  return (
    <span className="relative block">
      <input
        name={name}
        required={required}
        minLength={minLength}
        maxLength={maxLength}
        autoComplete={autoComplete}
        placeholder={placeholder}
        defaultValue={defaultValue}
        type={shown ? "text" : "password"}
        className={`${className} pr-11`}
      />
      <button
        type="button"
        className="absolute right-1.5 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full text-muted"
        aria-label={shown ? t("hint.hidePassword") : t("hint.showPassword")}
        aria-pressed={shown}
        onMouseDown={(event) => event.preventDefault()}
        onClick={(event) => {
          event.preventDefault();
          event.stopPropagation();
          setShown((current) => !current);
        }}
      >
        {shown ? <EyeOff /> : <Eye />}
      </button>
    </span>
  );
}

function Eye() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
      <path fill="none" stroke="currentColor" strokeWidth="1.8" d="M2.5 12S6 6.5 12 6.5 21.5 12 21.5 12 18 17.5 12 17.5 2.5 12 2.5 12Z" />
      <circle cx="12" cy="12" r="2.4" fill="none" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  );
}

function EyeOff() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
      <path fill="none" stroke="currentColor" strokeWidth="1.8" d="M3 4.5 20 19" />
      <path fill="none" stroke="currentColor" strokeWidth="1.8" d="M9.2 6.8A10 10 0 0 1 12 6.5c6 0 9.5 5.5 9.5 5.5a16 16 0 0 1-3.2 3.6M6.1 8.2A16 16 0 0 0 2.5 12S6 17.5 12 17.5a9 9 0 0 0 3.2-.6" />
      <path fill="none" stroke="currentColor" strokeWidth="1.8" d="M10 10.2a2.4 2.4 0 0 0 3.3 3.3" />
    </svg>
  );
}
