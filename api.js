import { createClient } from "@supabase/supabase-js";
export const config = await fetch("/api/config").then((r) => r.json());
export const auth = config.url
  ? createClient(config.url, config.key).auth
  : null;
export async function api(path, data) {
  const session = (await auth?.getSession())?.data.session;
  const file = data instanceof Blob;
  const r = await fetch("/api/" + path, {
    method: data ? "POST" : "GET",
    headers: {
      Authorization: "Bearer " + (session?.access_token || ""),
      "Content-Type": file ? data.type : "application/json",
    },
    body: file ? data : JSON.stringify(data),
  });
  const v = await r
    .json()
    .catch(() => ({ error: "Server unavailable. Try again shortly." }));
  if (!r.ok || v.error) throw Error(v.error);
  return v;
}
