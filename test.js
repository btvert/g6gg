import test from "node:test";
import assert from "node:assert/strict";
import { fresh, block, gates, item, listening, families } from "./model.js";
import { profile, publishable, media } from "./schema.js";
import { spawn } from "node:child_process";
import Stripe from "stripe";
import http from "node:http";

test("blank page and valid, unique publication handle format", () => {
  const p = profile.parse(fresh());
  assert.equal(p.blocks.length + p.links.length, 0);
  assert.equal(families.length, 101);
  assert(!publishable(p));
  assert(!publishable({ ...p, handle: "api" }));
  assert(publishable({ ...p, handle: "nova_1" }));
  assert(!profile.safeParse({ ...p, bio: "a".repeat(81) }).success);
});
test("private upload keys and safe link validation", () => {
  const p = fresh();
  const id = "media:" + crypto.randomUUID();
  p.avatar = id;
  p.blocks.push({ ...block(), items: [{ ...item(), image: id }] });
  assert.deepEqual(media(profile.parse(p)), [id]);
  p.links.push({
    icon: "Discord",
    position: "Left",
    url: "javascript:alert(1)",
  });
  assert(!profile.safeParse(p).success);
  p.links = [];
  p.blocks[0].items[0].image = "https://untrusted.example/image.png";
  assert(!profile.safeParse(p).success);
});
test("paywalls include both global and individual overrides", () => {
  const p = fresh();
  p.blocks.push({ ...block(), frame: "Water", heading: "Nippo" });
  assert.deepEqual(gates(p, ["water", "custom", "fonts", "fire"]), [
    "water",
    "custom",
    "fonts",
  ]);
  assert.deepEqual(gates(p, []), []);
});
test("Spotify exports count both history formats and ignore podcasts", () => {
  const a = listening([
    {
      ms_played: 3600000,
      master_metadata_album_artist_name: "A",
      master_metadata_track_name: "One",
    },
    { msPlayed: 7200000, artistName: "A", trackName: "Two" },
    { msPlayed: 40000 },
  ]);
  assert.equal(a[0].items[0].detail, "3.0 h");
  assert.equal(a[1].items[0].name, "Two • A");
  assert.equal(a[2].items[0].name, "3.0 h");
  assert.throws(() => listening([]));
});
test("server gates publishing and rejects unsigned and unpaid checkout", async (t) => {
  const owner = crypto.randomUUID();
  let premium = false,
    page = null;
  const mock = http.createServer(async (req, res) => {
    res.setHeader("Content-Type", "application/json");
    let raw = "";
    for await (const c of req) raw += c;
    const json = (v) => res.end(JSON.stringify(v));
    if (req.url === "/auth/v1/user") return json({ id: owner });
    if (req.url.startsWith("/rest/v1/g6_hosts")) return json([]);
    if (req.url.startsWith("/rest/v1/g6_lifetime")) {
      if (req.method === "POST") {
        premium = true;
        return json([]);
      }
      return json(premium ? [{ owner }] : []);
    }
    if (req.url.startsWith("/rest/v1/g6_pages")) {
      if (["POST", "PATCH"].includes(req.method)) {
        page = { ...page, ...JSON.parse(raw) };
        return json([]);
      }
      return json(page ? [page] : []);
    }
    res.writeHead(404);
    res.end();
  });
  await new Promise((r) => mock.listen(0, "127.0.0.1", r));
  const port = 31000 + Math.floor(Math.random() * 2000);
  const child = spawn(process.execPath, ["server.js"], {
    env: {
      ...process.env,
      PORT: String(port),
      SUPABASE_URL: "http://127.0.0.1:" + mock.address().port,
      SUPABASE_SECRET_KEY: "secret-fake",
      SUPABASE_PUBLISHABLE_KEY: "pk-fake",
      SITE_URL: "https://example.test",
      STRIPE_SECRET_KEY: "sk_test_fake",
      STRIPE_PRICE_ID: "price_fake",
      STRIPE_WEBHOOK_SECRET: "whsec_fake",
    },
    stdio: "inherit",
  });
  t.after(() => {
    child.kill();
    mock.close();
  });
  const url = "http://127.0.0.1:" + port + "/api/";
  for (let i = 0; i < 60; i++) {
    try {
      await fetch(url + "config");
      break;
    } catch {
      await new Promise((r) => setTimeout(r, 100));
    }
  }
  const post = (path, data, headers = {}) =>
    fetch(url + path, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...headers },
      body: JSON.stringify(data),
    });
  const auth = { Authorization: "Bearer fake" };
  const p = {
    ...fresh(),
    handle: "nova",
    frame: "Fire",
    location: "NJ",
    scene: "Stars",
    seoTitle: "<script>bad</script>",
    links: [
      {
        icon: "Website",
        url: "",
        mode: "Text",
        text: "test",
        position: "Below bio",
      },
    ],
  };
  assert.equal(
    (
      await post(
        "host/paste",
        { paste: "private", title: "Unauthorized" },
        auth,
      )
    ).status,
    403,
  );
  assert.equal((await post("audio", {}, auth)).status, 400);
  assert.equal((await post("checkout", { product: "host" }, auth)).status, 503);
  assert.equal((await post("save", { page: p })).status, 401);
  assert.equal(
    (await post("save", { page: p, publish: true }, auth)).status,
    403,
  );
  assert.equal((await post("save", { page: p }, auth)).status, 200);
  assert.equal((await fetch(url + "page/nova")).status, 404);
  const event = {
    type: "checkout.session.completed",
    data: {
      object: {
        id: "cs_fake",
        metadata: { g6: owner },
        client_reference_id: owner,
        mode: "payment",
        payment_status: "paid",
      },
    },
  };
  assert.equal((await post("webhook", event)).status, 400);
  const sign = () => ({
    "stripe-signature": Stripe.webhooks.generateTestHeaderString({
      payload: JSON.stringify(event),
      secret: "whsec_fake",
    }),
  });
  event.data.object.payment_status = "unpaid";
  assert.equal((await post("webhook", event, sign())).status, 200);
  assert(!premium);
  premium = true; // simulate the entitlement after fulfillment, without contacting Stripe
  assert.equal(
    (await post("save", { page: p, publish: true }, auth)).status,
    200,
  );
  assert.equal(
    (await post("save", { page: { ...p, bio: "private" } }, auth)).status,
    200,
  );
  const publicData = await (await fetch(url + "page/nova")).json();
  assert.deepEqual(publicData.page, p);
  assert.equal(publicData.page.bio, "");
  assert(!publicData.owner);
  assert.equal((await post("unpublish", {}, auth)).status, 200);
  assert.equal((await fetch(url + "page/nova")).status, 404);
});

test("customization survives a round trip and limits untrusted inputs", () => {
  const img = "media:" + crypto.randomUUID();
  const p = {
    ...fresh(),
    handle: "novaplay",
    cursor: img,
    shareImage: img,
    tracks: [
      { title: "Sample", cover: img, file: "audio:" + crypto.randomUUID() },
    ],
    layout: "Stack",
    scene: "Stars",
    gradient: true,
    seoTitle: "My page",
    typewriter: true,
    links: [
      {
        icon: "Website",
        position: "Below bio",
        mode: "Text",
        text: "hello",
        url: "",
        image: img,
      },
    ],
  };
  assert.deepEqual(profile.parse(p), p);
  assert.deepEqual(media(p), [img]);
  assert.ok(publishable(p));
  assert.deepEqual(gates(p, ["typewriter", "seo", "layouts", "advanced"]), [
    "typewriter",
    "seo",
    "layouts",
    "advanced",
  ]);
  for (const invalid of [
    { cursor: "javascript:alert(1)" },
    { tracks: [{ ...p.tracks[0], file: "https://example.com/song.mp3" }] },
    { blur: 81 },
    { invite: "../../" },
    { discord: "abcd" },
    { layout: "invalid" },
  ])
    assert.equal(profile.safeParse({ ...p, ...invalid }).success, false);
  assert.ok(!publishable({ ...p, links: [{ ...p.links[0], text: "" }] }));
  assert.ok(!publishable({ ...p, presence: true }));
});
test("legacy pages render without new fields and badges cannot be forged", async () => {
  const { defaults } = await import("./extras.js");
  const old = {
    ...fresh(),
    premium: true,
    hasHost: true,
    links: [{ icon: "Discord", url: "https://discord.com", position: "Left" }],
  };
  for (const key of Object.keys(defaults())) delete old[key];
  const p = profile.parse(old);
  assert.equal(p.premium, undefined);
  assert.equal(p.hasHost, undefined);
  assert.deepEqual(media(p), []);
});
