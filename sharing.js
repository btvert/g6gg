import { reserved } from "./routes.js";
import { resolveTxt } from "node:dns/promises";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { z } from "zod";
import { rateLimit } from "express-rate-limit";

const origins = (process.env.SHARE_DOMAINS || "")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);
const site = process.env.SITE_URL && new URL(process.env.SITE_URL).hostname;
const domain = z
  .string()
  .max(253)
  .regex(/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/);
const invalid = (res, error, status = 400) =>
  res.status(status).json({ error });
const filePath = (owner, id) => owner + "/shares/" + id + ".webp";
export async function host(db, owner) {
  return (
    await db
      .from("g6_hosts")
      .select("domain,challenge,checkout_id")
      .eq("owner", owner)
      .maybeSingle()
      .throwOnError()
  ).data;
}
export function shareRoutes(app, db, storage) {
  const limit = rateLimit({ windowMs: 60000, limit: 120 });
  app.get("/s/:id", limit, async (req, res) => {
    const id = req.params.id;
    if (!db || !z.uuid().safeParse(id).success) return res.sendStatus(404);
    const { data: item } = await db
      .from("g6_shares")
      .select("owner,paste")
      .eq("id", id)
      .maybeSingle()
      .throwOnError();
    if (!item) return res.sendStatus(404);
    if (
      site &&
      req.hostname !== site &&
      !origins.includes(req.hostname) &&
      (await host(db, item.owner))?.domain !== req.hostname
    )
      return res.sendStatus(404);
    res.set({
      "Cache-Control": "no-store",
      "Content-Security-Policy": "default-src 'none'; sandbox",
      "Cross-Origin-Resource-Policy": "cross-origin",
    });
    let data;
    if (!item.paste) {
      const result = await storage.download(filePath(item.owner, id));
      if (result.error) return res.sendStatus(404);
      data = Buffer.from(await result.data.arrayBuffer());
    }
    if (req.method === "GET")
      await db.rpc("g6_visit", { share_id: id }).throwOnError();
    return item.paste
      ? res.type("text/plain").send(item.paste)
      : res.type("image/webp").send(data);
  });
  // Never serve the account application on user-controlled share origins.
  app.use((req, res, next) => {
    if (["privacy.g6.gg", "terms.g6.gg"].includes(req.hostname)) {
      if (req.method !== "GET" && req.method !== "HEAD")
        return res.sendStatus(404);
      if (req.path === "/" || req.path === "/privacy" || req.path === "/terms")
        return res.sendFile("index.html", { root: "dist" });
      if (req.path === "/logo.png" || req.path.startsWith("/assets/"))
        return next();
      return res.sendStatus(404);
    }
    if (
      site &&
      req.hostname !== site &&
      !["localhost", "127.0.0.1"].includes(req.hostname) &&
      !req.hostname.endsWith(".azurewebsites.net")
    )
      return res.sendStatus(404);
    next();
  });
  app.get(
    ["/social-card/:handle", "/profile-icon/:handle"],
    limit,
    async (req, res) => {
      if (!db) return res.sendStatus(404);
      const { data } = await db
        .from("g6_pages")
        .select("owner,published")
        .eq("handle", req.params.handle)
        .maybeSingle()
        .throwOnError();
      const id = req.path.startsWith("/profile-icon/")
        ? data?.published?.favicon
        : data?.published?.shareImage;
      if (!id?.startsWith("media:")) return res.sendStatus(404);
      const image = await storage.download(
        data.owner + "/" + id.slice(6) + ".webp",
      );
      if (image.error) return res.sendStatus(404);
      res.set("Cache-Control", "no-cache");
      res.type("image/webp").send(Buffer.from(await image.data.arrayBuffer()));
    },
  );
}
export function gallery(app, db, storage, freeBeta = false) {
  app.use("/api/host", async (req, res, next) => {
    req.hostAccount = await host(db, req.owner);
    if (freeBeta && !req.hostAccount) {
      await db
        .from("g6_hosts")
        .upsert(
          { owner: req.owner },
          { onConflict: "owner", ignoreDuplicates: true },
        )
        .throwOnError();
      req.hostAccount = await host(db, req.owner);
    }
    if (!req.hostAccount || (!freeBeta && !req.hostAccount.checkout_id))
      return invalid(res, "Image Host membership required.", 403);
    next();
  });
  app.get("/api/host", async ({ owner, hostAccount }, res) => {
    const { data } = await db
      .from("g6_shares")
      .select("id,title,bytes,views,created_at,paste")
      .eq("owner", owner)
      .order("created_at", { ascending: false })
      .limit(200)
      .throwOnError();
    res.json({
      domain: hostAccount.domain,
      challenge: hostAccount.challenge,
      domains: origins,
      items: await Promise.all(
        data.map(async ({ paste, ...item }) => ({
          ...item,
          isText: !!paste,
          preview: paste
            ? paste.slice(0, 100)
            : (await storage.createSignedUrl(filePath(owner, item.id), 3600))
                .data?.signedUrl,
        })),
      ),
    });
  });
  app.post(
    "/api/host/domain",
    rateLimit({ windowMs: 60000, limit: 8 }),
    async ({ owner, body, hostAccount }, res) => {
      const name = body.domain?.trim().toLowerCase();
      if (name) {
        if (
          !domain.safeParse(name).success ||
          origins.includes(name) ||
          name === site
        )
          return invalid(res, "Choose a dedicated hostname.");
        const records = await resolveTxt("_g6." + name).catch(() => []);
        if (!records.some((r) => r.join("") === "g6=" + hostAccount.challenge))
          return invalid(
            res,
            "Verification TXT record missing. Check DNS and retry.",
          );
      }
      const { error } = await db
        .from("g6_hosts")
        .update({ domain: name || null })
        .eq("owner", owner);
      if (error) return invalid(res, "Domain unavailable.");
      res.json({ ok: true });
    },
  );
  app.post("/api/host/paste", async ({ owner, body }, res) => {
    const parsed = z
      .object({
        title: z.string().trim().min(1).max(100),
        paste: z.string().min(1).max(50000),
      })
      .safeParse(body);
    if (!parsed.success)
      return invalid(res, "Enter a title and up to 50,000 characters.");
    if (!(await room(db, owner)))
      return invalid(res, "Remove a share first (200 maximum).");
    await db
      .from("g6_shares")
      .insert({
        ...parsed.data,
        owner,
        bytes: Buffer.byteLength(parsed.data.paste),
      })
      .throwOnError();
    res.json({ ok: true });
  });
  app.post("/api/host/remove", async ({ owner, body }, res) => {
    if (!z.uuid().safeParse(body.id).success)
      return invalid(res, "Invalid share.");
    const { data } = await db
      .from("g6_shares")
      .delete()
      .eq("owner", owner)
      .eq("id", body.id)
      .select("id,paste")
      .throwOnError();
    if (data[0] && !data[0].paste)
      await storage.remove([filePath(owner, body.id)]);
    res.json({ ok: true });
  });
}
async function room(db, owner) {
  const { count } = await db
    .from("g6_shares")
    .select("id", { head: true, count: "exact" })
    .eq("owner", owner)
    .throwOnError();
  return count < 200;
}
export async function addImage(db, storage, owner, bytes, title, res) {
  if (!(await room(db, owner)))
    return invalid(res, "Remove a share first (200 maximum).");
  const id = randomUUID(),
    key = filePath(owner, id);
  const { error } = await storage.upload(key, bytes, {
    contentType: "image/webp",
  });
  if (error) throw error;
  const result = await db.from("g6_shares").insert({
    owner,
    id,
    title: String(title || "Image").slice(0, 100),
    bytes: bytes.length,
  });
  if (result.error) {
    await storage.remove([key]);
    throw result.error;
  }
  res.json({ id });
}
const escape = (s) =>
  s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
export async function metadata(db, req, res) {
  const html = await readFile("dist/index.html", "utf8");
  const handle = req.params.handle.toLowerCase();
  if (!db || reserved.includes(handle) || !/^[a-z0-9_]{3,24}$/.test(handle))
    return res.send(html);
  const { data } = await db
    .from("g6_pages")
    .select("published")
    .eq("handle", handle)
    .maybeSingle()
    .throwOnError();
  const p = data?.published;
  if (!p) return res.status(404).send(html);
  const title = escape(p.seoTitle || (p.name || handle) + " · G6"),
    desc = escape(p.description || p.bio);
  const origin = process.env.SITE_URL;
  const tags = [
    "<title>" + title + "</title>",
    '<meta name="description" content="' + desc + '">',
    '<meta property="og:title" content="' + title + '">',
    '<meta property="og:description" content="' + desc + '">',
  ];
  if (origin)
    tags.push('<link rel="canonical" href="' + origin + "/" + handle + '">');
  if (origin && p.shareImage)
    tags.push(
      '<meta property="og:image" content="' +
        origin +
        "/social-card/" +
        handle +
        '">',
      '<meta name="twitter:card" content="summary_large_image">',
    );
  res.send(
    html
      .replace(/<meta name="description"[^>]*>/, "")
      .replace(
        /<link rel="icon"[^>]*>/,
        p.favicon?.startsWith("media:")
          ? '<link rel="icon" href="/profile-icon/' + handle + '">'
          : '<link rel="icon" href="/logo.png">',
      )
      .replace(/<title>.*?<\/title>/, () => tags.join("\n")),
  );
}
