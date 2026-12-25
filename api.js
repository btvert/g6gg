import { createClient } from "@supabase/supabase-js";
const legal =
  ["privacy.g6.gg", "terms.g6.gg"].includes(location.hostname) ||
  ["/privacy", "/terms"].includes(location.pathname.replace(/\/$/, ""));
export const config = legal
  ? {}
  : await fetch("/api/config").then((r) => r.json());
export const auth = config.url
  ? createClient(config.url, config.key, {
      auth: {
        flowType: "pkce",
        detectSessionInUrl: ["/auth", "/reset"].includes(
          location.pathname.replace(/\/$/, ""),
        ),
      },
    }).auth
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
  if (!r.ok || v.error)
    throw Object.assign(Error(v.error), {
      code: v.code,
      status: r.status,
      path: v.path,
    });
  return v;
}
