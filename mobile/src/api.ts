import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

const TOKEN = "ks_token";
const BASE = "ks_api_base";

export function defaultApiBase() {
  if (process.env.EXPO_PUBLIC_API_URL) return process.env.EXPO_PUBLIC_API_URL.replace(/\/$/, "");
  return Platform.OS === "android" ? "http://10.0.2.2:3000" : "http://localhost:3000";
}

export async function apiBase() {
  return (await SecureStore.getItemAsync(BASE)) || defaultApiBase();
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
  const headers: Record<string, string> = {};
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
