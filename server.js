import { installAccess, options } from "./access.js";
import express from "express";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
import { createClient } from "@supabase/supabase-js";
import Stripe from "stripe";
import sharp from "sharp";
import { profile, media, publishable, validationMessage } from "./schema.js";
import { gates } from "./model.js";
import { lookup } from "./providers.js";
import { randomUUID } from "node:crypto";
import { host, shareRoutes, gallery, metadata, addImage } from "./sharing.js";
const e = process.env;
const url = e.SUPABASE_URL,
  key = e.SUPABASE_PUBLISHABLE_KEY;
const db =
  url && key && e.SUPABASE_SECRET_KEY
    ? createClient(url, e.SUPABASE_SECRET_KEY, {
        auth: { persistSession: false, autoRefreshToken: false },
      })
    : null;
const monetization = e.MONETIZATION_ENABLED === "true";
const stripe =
  db &&
  e.STRIPE_SECRET_KEY &&
  e.STRIPE_WEBHOOK_SECRET &&
  (e.STRIPE_PRICE_ID || e.STRIPE_HOST_PRICE_ID) &&
  e.SITE_URL
    ? new Stripe(e.STRIPE_SECRET_KEY)
    : null;
const paid = !monetization
  ? []
  : (
      e.PREMIUM_FEATURES ??
      "fire,water,electricity,layouts,typewriter,seo,advanced,effects,pages"
    )
      .split(",")
      .map((s) => s.trim())
      .filter((x) => x && x !== "fonts");
const app = express();
if (e.WEBSITE_SITE_NAME || e.VERCEL) app.set("trust proxy", 1);
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        "script-src": ["'self'", "https://challenges.cloudflare.com"],
        "frame-src": ["https://challenges.cloudflare.com"],
        "media-src": ["'self'", "blob:", "https://*.supabase.co"],
        "img-src": [
          "https://cdn.discordapp.com",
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
          "https://challenges.cloudflare.com",
          "https://accounts.spotify.com",
          "https://api.spotify.com",
          "https://api.lanyard.rest",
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
        const isHost = s.metadata.product === "host";
        const expected = isHost ? e.STRIPE_HOST_PRICE_ID : e.STRIPE_PRICE_ID;
        if (
          expected &&
          lines.data.length === 1 &&
          lines.data[0].price?.id === expected
        ) {
          await db
            .from(isHost ? "g6_hosts" : "g6_lifetime")
            .upsert(
              { owner: s.client_reference_id, checkout_id: s.id },
              { onConflict: "owner", ignoreDuplicates: !isHost },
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
  express.json({ limit: "3500kb" }),
  (req, res, next) => {
    res.set("Cache-Control", "no-store");
    next();
  },
);
app.get("/api/config", (req, res) =>
  res.json({
    ...options(e, db),
    url: db ? url : null,
    key: db ? key : null,
    monetization,
    paid,
    checkout: monetization && !!stripe && !!e.STRIPE_PRICE_ID,
    hostCheckout: monetization && !!stripe && !!e.STRIPE_HOST_PRICE_ID,
    spotify: e.SPOTIFY_CLIENT_ID,
    Steam: !!e.STEAM_API_KEY,
    SoundCloud: !!(e.SOUNDCLOUD_CLIENT_ID && e.SOUNDCLOUD_CLIENT_SECRET),
    "Last.fm": !!e.LASTFM_API_KEY,
  }),
);
const storage = db?.storage.from("g6-media");
const path = (owner, id) => owner + "/" + id.slice(6) + ".webp";
const audio = db?.storage.from("g6-audio");
shareRoutes(app, db, storage);
async function images(owner, p) {
  const files = await pictures(owner, p);
  if (p.tracks?.length) {
    const { data, error } = await audio.createSignedUrls(
      p.tracks.map((t) => owner + "/" + t.file.slice(6) + ".mp3"),
      7200,
    );
    if (error) throw error;
    p.tracks.forEach((t, i) => (files[t.file] = data[i].signedUrl));
  }
  return files;
}
async function pictures(owner, p) {
  const ids = media(p);
  if (!ids.length) return {};
  const { data, error } = await storage.createSignedUrls(
    ids.map((id) => path(owner, id)),
    7200,
  );
  if (error) throw error;
  return Object.fromEntries(ids.map((id, i) => [id, data[i].signedUrl]));
}
app.get("/api/leaderboard", async (req, res) => {
  if (!db) return res.json({ profiles: [] });
  const { data } = await db.rpc("g6_leaderboard").throwOnError();
  res.json({ profiles: data });
});
app.get("/api/page/:handle", async (req, res) => {
  if (!db) return fail(res, "Publishing is not configured.", 503);
  const { data } = await db
    .from("g6_pages")
    .select("owner,published,uid,views")
    .eq("handle", req.params.handle)
    .maybeSingle()
    .throwOnError();
  if (!data?.published) return fail(res, "Profile not found", 404);
  res.json({
    page: data.published,
    uid: data.uid,
    views: data.uid
      ? (await db.rpc("g6_visit", { page_owner: data.owner }).throwOnError())
          .data
      : 0,
    premium: await premium(data.owner),
    hasHost: !!(await host(db, data.owner))?.checkout_id,
    images: await images(data.owner, data.published),
  });
});
app.get(
  "/api/invite/:code",
  rateLimit({ windowMs: 60000, limit: 20 }),
  async (req, res) => {
    const code = req.params.code;
    if (!/^[a-zA-Z0-9_-]{1,64}$/.test(code)) return fail(res, "Invalid invite");
    const r = await fetch(
      "https://discord.com/api/v10/invites/" + code + "?with_counts=true",
      { signal: AbortSignal.timeout(4000) },
    );
    if (!r.ok) return fail(res, "Invite unavailable");
    const v = await r.json();
    res.json({
      name: v.guild?.name,
      online: v.approximate_presence_count,
      members: v.approximate_member_count,
      icon: v.guild?.icon
        ? "https://cdn.discordapp.com/icons/" +
          v.guild.id +
          "/" +
          v.guild.icon +
          ".png"
        : null,
    });
  },
);
installAccess(app, db, e, fail);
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
    .select("draft,handle,uid,views")
    .eq("owner", owner)
    .maybeSingle()
    .throwOnError();
  res.json({
    page: data?.draft,
    uid: data?.uid,
    views: data?.views,
    hasHost: !monetization || !!(await host(db, owner))?.checkout_id,
    handle: data?.handle,
    images: data ? await images(owner, data.draft) : {},
    premium: await premium(owner),
  });
});
app.post("/api/save", async ({ owner, body }, res) => {
  const p = profile.safeParse(body?.page);
  if (!p.success) {
    const issue = p.error.issues[0];
    return res
      .status(400)
      .json({
        error: validationMessage(issue, body?.page),
        code: "invalid_profile",
        path: issue.path,
      });
  }
  const row = { owner, draft: p.data, updated_at: new Date() };
  if (body.publish) {
    if (!publishable(p.data))
      return fail(
        res,
        "Choose a non-reserved handle of 3–24 characters and complete all social links, track titles and required Discord IDs.",
      );
    const locked = gates(p.data, paid);
    if (locked.length && !(await premium(owner)))
      return fail(res, "Premium required for " + locked.join(", "), 403);
    row.published = p.data;
    row.handle = p.data.handle;
  }
  const { data, error } = await db
    .from("g6_pages")
    .upsert(row, { onConflict: "owner", defaultToNull: false })
    .select("uid,views");
  if (error?.code === "23505") return fail(res, "That handle is taken.", 409);
  if (error) throw error;
  res.json({ ok: true, uid: data?.[0]?.uid, views: data?.[0]?.views });
});
app.post("/api/unpublish", async ({ owner }, res) => {
  await db
    .from("g6_pages")
    .update({ published: null, handle: null })
    .eq("owner", owner)
    .throwOnError();
  res.json({ ok: true });
});
gallery(app, db, storage, !monetization);
app.post(
  "/api/audio",
  rateLimit({ windowMs: 60000, limit: 8 }),
  express.raw({ type: "audio/mpeg", limit: "20mb" }),
  async ({ owner, body }, res) => {
    if (
      !Buffer.isBuffer(body) ||
      body.length < 4 ||
      !(
        body.toString("ascii", 0, 3) === "ID3" ||
        (body[0] === 255 && (body[1] & 230) === 226)
      )
    )
      return fail(res, "Choose an MP3 file.");
    const uuid = randomUUID(),
      key = owner + "/" + uuid + ".mp3";
    const { error } = await audio.upload(key, body, {
      contentType: "audio/mpeg",
    });
    if (error) throw error;
    const { data, error: signError } = await audio.createSignedUrl(key, 7200);
    if (signError) throw signError;
    res.json({ id: "audio:" + uuid, src: data.signedUrl });
  },
);
app.post(
  ["/api/upload", "/api/host/image"],
  rateLimit({ windowMs: 60000, limit: 30 }),
  express.raw({
    type: ["image/png", "image/webp", "image/jpeg"],
    limit: "8mb",
  }),
  async ({ owner, body, path: route, query }, res) => {
    if (!Buffer.isBuffer(body)) return fail(res, "Choose a PNG, JPEG or WebP.");
    let bytes;
    try {
      const img = sharp(body, { limitInputPixels: 32000000 });
      if (!["png", "jpeg", "webp"].includes((await img.metadata()).format))
        throw Error();
      bytes = await img
        .rotate()
        .resize(
          query.cursor ? 32 : query.favicon ? 128 : 1920,
          query.cursor ? 32 : query.favicon ? 128 : 1920,
          {
            fit: "inside",
            withoutEnlargement: true,
          },
        )
        .webp({ quality: 88 })
        .toBuffer();
    } catch {
      return fail(res, "Invalid or oversized image.");
    }
    if (bytes.length > 5242880)
      return fail(res, "Compressed image exceeds 5 MB.");
    if (route === "/api/host/image")
      return addImage(db, storage, owner, bytes, query.title, res);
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
app.post("/api/checkout", async ({ owner: buyer, body }, res) => {
  const product = body?.product === "host" ? "host" : "premium";
  const price = product === "host" ? e.STRIPE_HOST_PRICE_ID : e.STRIPE_PRICE_ID;
  if (!monetization || !stripe || !price)
    return fail(res, "Checkout disabled.", 503);
  let owner = buyer;
  if (body?.gift) {
    if (!/^[a-z0-9_]{3,24}$/.test(body.gift))
      return fail(res, "Enter a published handle.");
    const { data } = await db
      .from("g6_pages")
      .select("owner")
      .eq("handle", body.gift)
      .maybeSingle()
      .throwOnError();
    if (!data) return fail(res, "Published recipient not found.");
    owner = data.owner;
  }
  if (
    product === "host"
      ? (await host(db, owner))?.checkout_id
      : await premium(owner)
  )
    return fail(res, "Already activated for this account.");
  const session = await stripe.checkout.sessions.create(
    {
      mode: "payment",
      line_items: [{ price, quantity: 1 }],
      client_reference_id: owner,
      metadata: { g6: owner, product, buyer },
      success_url:
        e.SITE_URL +
        "/studio?payment=complete&product=" +
        (body?.gift ? "gift" : product),
      cancel_url: e.SITE_URL + "/studio",
    },
    {
      idempotencyKey:
        "g6-" +
        buyer +
        "-" +
        product +
        "-" +
        owner +
        "-" +
        Math.floor(Date.now() / 1800000),
    },
  );
  res.json({ url: session.url });
});
app.use("/api", (req, res) => fail(res, "Not found", 404));
app.use(express.static("dist"));
app.get("/:handle", (req, res) => metadata(db, req, res));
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
export default app;
if (import.meta.main) app.listen(e.PORT || 3000);
