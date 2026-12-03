export async function apiSend(url: string, method: string, body?: unknown, t?: (key: string) => string) {
  const response = await fetch(url, {
    method,
    headers: body instanceof FormData ? undefined : { "Content-Type": "application/json" },
    body: body instanceof FormData ? body : body == null ? undefined : JSON.stringify(body),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const key = `error.${data.code || "SERVER"}`;
    const translated = t ? t(key) : key;
    throw new Error(translated !== key ? translated : data.error || "Request failed");
  }
  return data;
}
