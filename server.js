import express from "express";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
import { createClient } from "@supabase/supabase-js";
import Stripe from "stripe";
import sharp from "sharp";
import { profile, media, publishable } from "./schema.js";
import { gates } from "./model.js";
import { lookup } from "./providers.js";
import { randomUUID } from "node:crypto";
import { resolve } from "node:path";
const e = process.env;
const url = e.SUPABASE_URL,
  key = e.SUPABASE_PUBLISHABLE_KEY;
const db =
  url && key && e.SUPABASE_SECRET_KEY
    ? createClient(url, e.SUPABASE_SECRET_KEY, {
        auth: { persistSession: false, autoRefreshToken: false },
      })
    : null;
const stripe =
  db &&
  e.STRIPE_SECRET_KEY &&
  e.STRIPE_WEBHOOK_SECRET &&
  e.STRIPE_PRICE_ID &&
  e.SITE_URL
    ? new Stripe(e.STRIPE_SECRET_KEY)
    : null;
const paid = (e.PREMIUM_FEATURES ?? "fire,water,electricity")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);
const app = express();
if (e.WEBSITE_SITE_NAME) app.set("trust proxy", 1);
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        "img-src": [
          "'self'",
          "data:",
          "blob:",
          "https://*.supabase.co",
          "https://*.scdn.co",
          "https://*.spotifycdn.com",
          "https://*.sndcdn.com",
          "https://shared.fastly.steamstatic.com",
        ],
        "style-src": ["'self'", "'unsafe-inline'", "https://api.fontshare.com"],
        "font-src": ["'self'", "https://cdn.fontshare.com"],
        "connect-src": [
          "'self'",
          "https://*.supabase.co",
          "https://accounts.spotify.com",
          "https://api.spotify.com",
        ],
        "upgrade-insecure-requests": e.NODE_ENV === "production" ? [] : null,
      },
    },
  }),
);
function fail(res, error, status = 400) {
  return res.status(status).json({ error });
}
app.post(
  "/api/webhook",
  express.raw({ type: "application/json" }),
  async (req, res) => {
    if (!stripe) return fail(res, "Disabled", 503);
    let event;
    try {
      event = stripe.webhooks.constructEvent(
        req.body,
        req.headers["stripe-signature"],
        e.STRIPE_WEBHOOK_SECRET,
      );
    } catch {
      return fail(res, "Invalid signature");
    }
    if (
      [
        "checkout.session.completed",
        "checkout.session.async_payment_succeeded",
      ].includes(event.type)
    ) {
      const s = event.data.object;
      if (
        s.mode === "payment" &&
        s.payment_status === "paid" &&
        s.metadata?.g6 === s.client_reference_id &&
        s.client_reference_id
      ) {
        const lines = await stripe.checkout.sessions.listLineItems(s.id);
        if (
          lines.data.length === 1 &&
          lines.data[0].price?.id === e.STRIPE_PRICE_ID
        ) {
          await db
            .from("g6_lifetime")
            .upsert(
              { owner: s.client_reference_id, checkout_id: s.id },
              { onConflict: "owner", ignoreDuplicates: true },
            )
            .throwOnError();
        }
      }
    }
    res.sendStatus(200);
  },
);
app.use(
  "/api",
  rateLimit({ windowMs: 60000, limit: 150 }),
  express.json({ limit: "512kb" }),
  (req, res, next) => {
    res.set("Cache-Control", "no-store");
    next();
  },
);
app.get("/api/config", (req, res) =>
  res.json({
    url: db ? url : null,
    key: db ? key : null,
    paid,
    checkout: !!stripe,
    spotify: e.SPOTIFY_CLIENT_ID,
    Steam: !!e.STEAM_API_KEY,
    SoundCloud: !!(e.SOUNDCLOUD_CLIENT_ID && e.SOUNDCLOUD_CLIENT_SECRET),
    "Last.fm": !!e.LASTFM_API_KEY,
  }),
);
const storage = db?.storage.from("g6-media");
const path = (owner, id) => owner + "/" + id.slice(6) + ".webp";
async function images(owner, p) {
  const ids = media(p);
  if (!ids.length) return {};
  const { data, error } = await storage.createSignedUrls(
    ids.map((id) => path(owner, id)),
    7200,
  );
  if (error) throw error;
  return Object.fromEntries(ids.map((id, i) => [id, data[i].signedUrl]));
}
app.get("/api/page/:handle", async (req, res) => {
  if (!db) return fail(res, "Publishing is not configured.", 503);
  const { data } = await db
    .from("g6_pages")
    .select("owner,published")
    .eq("handle", req.params.handle)
    .maybeSingle()
    .throwOnError();
  if (!data?.published) return fail(res, "Profile not found", 404);
  res.json({
    page: data.published,
    images: await images(data.owner, data.published),
  });
});
app.use("/api", async (req, res, next) => {
  if (!db) return fail(res, "Accounts are not configured on this server.", 503);
  const token = req.headers.authorization?.match(/^Bearer (.+)$/)?.[1];
  if (!token) return fail(res, "Sign in first.", 401);
  const { data, error } = await db.auth.getUser(token);
  if (error || !data.user) return fail(res, "Please sign in again.", 401);
  req.owner = data.user.id;
  next();
});
async function premium(owner) {
  return !!(
    await db
      .from("g6_lifetime")
      .select("owner")
      .eq("owner", owner)
      .maybeSingle()
      .throwOnError()
  ).data;
}
app.get("/api/me", async ({ owner }, res) => {
  const { data } = await db
    .from("g6_pages")
    .select("draft,handle")
    .eq("owner", owner)
    .maybeSingle()
    .throwOnError();
  res.json({
    page: data?.draft,
    handle: data?.handle,
    images: data ? await images(owner, data.draft) : {},
    premium: await premium(owner),
  });
});
app.post("/api/save", async ({ owner, body }, res) => {
  const p = profile.safeParse(body?.page);
  if (!p.success)
    return fail(
      res,
      "Check your links (HTTPS only), artwork and field lengths.",
    );
  const row = { owner, draft: p.data, updated_at: new Date() };
  if (body.publish) {
    if (!publishable(p.data))
      return fail(
        res,
        "Choose a non-reserved handle of 3–24 characters and complete all social links.",
      );
    const locked = gates(p.data, paid);
    if (locked.length && !(await premium(owner)))
      return fail(res, "Premium required for " + locked.join(", "), 403);
    row.published = p.data;
    row.handle = p.data.handle;
  }
  const { error } = await db
    .from("g6_pages")
    .upsert(row, { onConflict: "owner", defaultToNull: false });
  if (error?.code === "23505") return fail(res, "That handle is taken.", 409);
  if (error) throw error;
  res.json({ ok: true });
});
app.post("/api/unpublish", async ({ owner }, res) => {
  await db
    .from("g6_pages")
    .update({ published: null, handle: null })
    .eq("owner", owner)
    .throwOnError();
  res.json({ ok: true });
});
app.post(
  "/api/upload",
  rateLimit({ windowMs: 60000, limit: 30 }),
  express.raw({
    type: ["image/png", "image/webp", "image/jpeg"],
    limit: "8mb",
  }),
  async ({ owner, body }, res) => {
    if (!Buffer.isBuffer(body)) return fail(res, "Choose a PNG, JPEG or WebP.");
    let bytes;
    try {
      const img = sharp(body, { limitInputPixels: 32000000 });
      if (!["png", "jpeg", "webp"].includes((await img.metadata()).format))
        throw Error();
      bytes = await img
        .rotate()
        .resize(1920, 1920, { fit: "inside", withoutEnlargement: true })
        .webp({ quality: 88 })
        .toBuffer();
    } catch {
      return fail(res, "Invalid or oversized image.");
    }
    const id = "media:" + randomUUID();
    const { error } = await storage.upload(path(owner, id), bytes, {
      contentType: "image/webp",
    });
    if (error) throw error;
    const { data } = await storage.createSignedUrl(path(owner, id), 7200);
    res.json({ id, src: data.signedUrl });
  },
);
app.post(
  "/api/import",
  rateLimit({ windowMs: 60000, limit: 15 }),
  async ({ body }, res) => {
    try {
      const result = await lookup(body.source, body.username, body.kind);
      if (!result.items.length) throw Error();
      res.json(result);
    } catch {
      fail(
        res,
        "No public data returned. Check the username, privacy settings or provider access.",
      );
    }
  },
);
app.post("/api/checkout", async ({ owner }, res) => {
  if (!stripe) return fail(res, "Checkout is disabled.", 503);
  if (await premium(owner)) return fail(res, "Already Premium.");
  const session = await stripe.checkout.sessions.create(
    {
      mode: "payment",
      line_items: [{ price: e.STRIPE_PRICE_ID, quantity: 1 }],
      client_reference_id: owner,
      metadata: { g6: owner },
      success_url: e.SITE_URL + "/?payment=complete",
      cancel_url: e.SITE_URL + "/",
    },
    { idempotencyKey: "g6-" + owner + "-" + Math.floor(Date.now() / 1800000) },
  );
  res.json({ url: session.url });
});
app.use("/api", (req, res) => fail(res, "Not found", 404));
app.use(express.static("dist"));
app.get("/:handle", (req, res) => res.sendFile(resolve("dist/index.html")));
app.use((err, req, res, next) => {
  console.error("Request failed", err.code || err.name);
  fail(
    res,
    err.status === 413
      ? "File too large."
      : "Request failed. Please try again.",
    err.status || 500,
  );
});
app.listen(e.PORT || 3000);
