import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";
import { apiConfigMessage, resolveApiBase } from "./api-base";

const TOKEN = "ks_token";
const BASE = "ks_api_base";
let apiLocale: "ne" | "en" = "ne";

export function setApiLocale(locale: "ne" | "en") {
  apiLocale = locale;
}

export function defaultApiBase() {
  const result = resolveApiBase({ configured: process.env.EXPO_PUBLIC_API_URL, saved: null, dev: __DEV__, platform: Platform.OS });
  return result.ok ? result.base : "";
}

export async function apiBase() {
  const saved = __DEV__ ? await SecureStore.getItemAsync(BASE).catch(() => null) : null;
  const result = resolveApiBase({ configured: process.env.EXPO_PUBLIC_API_URL, saved, dev: __DEV__, platform: Platform.OS });
  if (!result.ok) throw new ApiError(apiConfigMessage(result.code, apiLocale), result.code);
  return result.base;
}

export async function setApiBase(value: string) {
  await SecureStore.setItemAsync(BASE, value.replace(/\/$/, ""));
}

export async function getToken() {
  return SecureStore.getItemAsync(TOKEN);
}

export async function setToken(token: string | null) {
  if (!token) await SecureStore.deleteItemAsync(TOKEN);
  else await SecureStore.setItemAsync(TOKEN, token);
}

export class ApiError extends Error {
  code: string;
  constructor(message: string, code = "SERVER") {
    super(message);
    this.code = code;
  }
}

export async function api<T>(path: string, options: { method?: string; body?: unknown; form?: FormData } = {}): Promise<T> {
  const [base, token] = await Promise.all([apiBase(), getToken()]);
  const headers: Record<string, string> = { "x-khojsewa-locale": apiLocale };
  if (token) headers.Authorization = `Bearer ${token}`;
  let body: BodyInit | undefined;
  if (options.form) body = options.form;
  else if (options.body !== undefined) {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify(options.body);
  }
  const response = await fetch(`${base}${path}`, { method: options.method || "GET", headers, body });
  const data = (await response.json().catch(() => ({}))) as { error?: string; code?: string };
  if (!response.ok) throw new ApiError(data.error || "अनुरोध पूरा भएन", data.code || "SERVER");
  return data as T;
}
