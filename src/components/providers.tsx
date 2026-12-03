"use client";

import { createContext, useContext } from "react";
import { formatMessage } from "@/lib/format";

type AppContextValue = {
  locale: string;
  platformName: string;
  currency: string;
  timezone: string;
  enabledLocales: string[];
  t: (key: string, vars?: Record<string, string | number>) => string;
};

const AppContext = createContext<AppContextValue | null>(null);

export function AppProviders({
  locale,
  messages,
  fallback,
  platformName,
  currency,
  timezone,
  enabledLocales,
  children,
}: {
  locale: string;
  messages: Record<string, string>;
  fallback: Record<string, string>;
  platformName: string;
  currency: string;
  timezone: string;
  enabledLocales: string[];
  children: React.ReactNode;
}) {
  const t = (key: string, vars?: Record<string, string | number>) => formatMessage(messages[key] ?? fallback[key] ?? key, vars);
  return <AppContext.Provider value={{ locale, platformName, currency, timezone, enabledLocales, t }}>{children}</AppContext.Provider>;
}

export function useI18n() {
  const value = useContext(AppContext);
  if (!value) throw new Error("App provider is missing");
  return value;
}
