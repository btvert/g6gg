import test from "node:test";
import assert from "node:assert/strict";
import { fresh, block, gates, item, listening, families } from "./model.js";
import { profile, publishable, media, validationMessage } from "./schema.js";
import { spawn } from "node:child_process";
import Stripe from "stripe";
import http from "node:http";
import { readFileSync } from "node:fs";
import { normalizeAppearance, textEffects } from "./extras.js";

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
for (const monetization of [false, true])
  test(
    "server publishing and checkout policy (monetization=" + monetization + ")",
    async (t) => {
      const owner = crypto.randomUUID();
      let verified = true,
        confirmed = true,
        premium = false,
        page = null,
        hostAccount = null;
      const mock = http.createServer(async (req, res) => {
        res.setHeader("Content-Type", "application/json");
        let raw = "";
        for await (const c of req) raw += c;
        const json = (v) => res.end(JSON.stringify(v));
        if (req.url === "/auth/v1/user")
          return json({
            id: owner,
            email_confirmed_at: confirmed ? new Date().toISOString() : null,
          });
        if (req.url.startsWith("/rest/v1/rpc/g6_leaderboard"))
          return json([{ handle: "nova", name: "Nova", views: 42 }]);
        if (req.url.startsWith("/rest/v1/g6_verifications"))
          return json(verified ? [{ owner }] : []);
        if (req.url.startsWith("/rest/v1/g6_hosts")) {
          if (req.method === "POST")
            hostAccount = {
              domain: null,
              challenge: "fake",
              checkout_id: null,
            };
          return json(hostAccount ? [hostAccount] : []);
        }
        if (req.url.startsWith("/rest/v1/g6_shares")) {
          if (req.method === "HEAD") {
            res.setHeader("content-range", "0-0/0");
            return res.end();
          }
          return json([]);
        }
        if (req.url.startsWith("/rest/v1/g6_lifetime")) {
          if (req.method === "POST") {
            premium = true;
            return json([]);
          }
          return json(premium ? [{ owner }] : []);
        }
        if (req.url.startsWith("/storage/v1/object/sign/")) {
          const parts = JSON.parse(raw);
          if (parts.paths)
            return json(
              parts.paths.map((path) => ({
                path,
                signedURL: "/object/sign/g6-media/" + path + "?token=test",
              })),
            );
          return json({
            signedURL: "/object/sign/g6-media/cover.webp?token=test",
          });
        }
        if (req.url.startsWith("/storage/v1/object/g6-media/"))
          return json({ Key: req.url.split("/storage/v1/object/")[1] });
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
          MONETIZATION_ENABLED: String(monetization),
          PREMIUM_FEATURES: "fire,fonts",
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
      const config = await (await fetch(url + "config")).json();
      assert.equal(config.monetization, monetization);
      assert.deepEqual(await (await fetch(url + "leaderboard")).json(), {
        profiles: [{ handle: "nova", name: "Nova", views: 42 }],
      });
      assert(!config.paid.includes("fonts"));
      if (!monetization) {
        assert.deepEqual(config.paid, []);
        assert.equal(config.checkout, false);
      }
      verified = false;
      assert.equal(
        (await (await post("save", {}, auth)).json()).code,
        "activation_required",
      );
      assert.equal((await post("activate", {}, auth)).status, 503);
      assert.equal((await post("signup-ticket", {})).status, 503);
      verified = true;
      confirmed = false;
      assert.equal((await post("save", {}, auth)).status, 403);
      confirmed = true;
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
        monetization ? 403 : 200,
      );
      assert.equal((await post("audio", {}, auth)).status, 400);
      assert.equal(
        (await post("checkout", { product: "host" }, auth)).status,
        503,
      );
      assert.equal((await post("save", { page: p })).status, 401);
      assert.equal(
        (await post("save", { page: p, publish: true }, auth)).status,
        monetization ? 403 : 200,
      );
      assert.equal((await post("save", { page: p }, auth)).status, 200);
      assert.equal(
        (await fetch(url + "page/nova")).status,
        monetization ? 404 : 200,
      );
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
      // Reproduce a project with local artwork, a bare-domain link and page 2.
      const upload = await fetch(url + "upload", {
        method: "POST",
        headers: { ...auth, "Content-Type": "image/png" },
        body: readFileSync("public/logo.png"),
      });
      assert.equal(upload.status, 200);
      const image = (await upload.json()).id;
      const project = {
        ...block("", "G6.GG", "Spotlight"),
        section: 1,
        wide: true,
        url: " g6.gg ",
        items: [{ ...item(), image, url: "www.g6.gg/studio" }],
      };
      const expanded = { ...p, sections: ["", "Projects"], blocks: [project] };
      const bad = structuredClone(expanded);
      bad.blocks[0].items[0].url = "javascript:alert(1)";
      const rejected = await post("save", { page: bad, publish: true }, auth);
      assert.equal(rejected.status, 400);
      const issue = await rejected.json();
      assert.deepEqual(issue.path, ["blocks", 0, "items", 0, "url"]);
      assert.match(issue.error, /Block 1.*G6.GG.*item 1.*HTTPS/);
      assert.equal(
        (await post("save", { page: expanded, publish: true }, auth)).status,
        200,
      );
      const published = await (await fetch(url + "page/nova")).json();
      assert.equal(published.page.blocks[0].url, "https://g6.gg");
      assert.equal(
        published.page.blocks[0].items[0].url,
        "https://www.g6.gg/studio",
      );
      assert.equal(published.page.blocks[0].items[0].image, image);
      assert.equal(published.page.blocks[0].section, 1);
      assert.ok(published.images[image]);
      assert.equal(publicData.page.bio, "");
      assert(!publicData.owner);
      assert.equal((await post("unpublish", {}, auth)).status, 200);
      assert.equal((await fetch(url + "page/nova")).status, 404);
    },
  );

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

test("G6 routes are reserved and new signup options default to off", async () => {
  const { routes } = await import("./routes.js");
  const { options } = await import("./access.js");
  for (const handle of routes)
    assert.equal(publishable({ ...fresh(), handle }), false);
  const env = {
    SITE_URL: "https://www.g6.gg",
    EMAIL_SIGNUP_ENABLED: "true",
    GOOGLE_OAUTH_ENABLED: "true",
  };
  assert.deepEqual(options(env, {}), {
    captcha: null,
    emailSignup: false,
    providers: [],
  });
  Object.assign(env, {
    TURNSTILE_SECRET_KEY: "private",
    TURNSTILE_SITE_KEY: "public",
  });
  assert.deepEqual(options(env, {}), {
    captcha: "public",
    emailSignup: true,
    providers: ["google"],
  });
});
test("Turnstile requires server verification with a successful response for this hostname", async () => {
  const { checkCaptcha } = await import("./access.js");
  const env = {
    SITE_URL: "https://www.g6.gg",
    TURNSTILE_SECRET_KEY: "fake",
  };
  let calls = 0;
  const reply =
    (hostname, success, action = "signup") =>
    async (url, init) => {
      calls++;
      assert.equal(
        url,
        "https://challenges.cloudflare.com/turnstile/v0/siteverify",
      );
      assert.equal(init.method, "POST");
      assert.equal(init.body.get("response"), "proof");
      return { ok: true, json: async () => ({ hostname, success, action }) };
    };
  assert.equal(await checkCaptcha("", env, "signup", reply("", true)), false);
  assert.equal(calls, 0);
  assert.equal(
    await checkCaptcha("proof", env, "activate", reply("www.g6.gg", true)),
    false,
  );
  assert.equal(
    await checkCaptcha(
      "proof",
      env,
      "activate",
      reply("www.g6.gg", true, "activate"),
    ),
    true,
  );
  assert.equal(
    await checkCaptcha(
      "x".repeat(2049),
      env,
      "signup",
      reply("www.g6.gg", true),
    ),
    false,
  );
  assert.equal(
    await checkCaptcha("proof", env, "signup", reply("wrong.example", true)),
    false,
  );
  assert.equal(
    await checkCaptcha("proof", env, "signup", reply("www.g6.gg", false)),
    false,
  );
  assert.equal(
    await checkCaptcha("proof", env, "signup", reply("www.g6.gg", true)),
    true,
  );
});

test("multi-page customization is backwards compatible and bounded", () => {
  const p = {
    ...fresh(),
    sections: ["", "Projects", "About"],
    nameColor: "#abcdef",
    avatarRadius: 5,
    avatarBorderWidth: 12,
    nameAlign: "right",
    factsAlign: "left",
    bioAlign: "center",
    glowText: true,
    glowName: true,
    glowNameColor: "#112233",
    glowTextColor: "#ffaa33",
    textEffect: "Neon",
    favicon: "media:" + crypto.randomUUID(),
  };
  p.blocks.push({
    ...block(),
    section: 2,
    frame: "Prism",
    borderColor: "#ffffff",
    borderWidth: 6,
    textAlign: "center",
  });
  const parsed = profile.parse(p);
  assert.deepEqual(parsed, p);
  assert(media(parsed).includes(p.favicon));
  assert.deepEqual(gates(p, ["fonts", "pages"]), ["pages"]);
  assert.deepEqual(gates(p, ["fonts"]), []);
  for (const invalid of [
    { sections: ["1", "2", "3", "4", "5", "6"] },
    { avatarRadius: 51 },
    { avatarBorderWidth: 21 },
    { nameAlign: "justify" },
    { favicon: "https://i.scdn.co/test" },
    { sections: [""] },
    { blocks: Array.from({ length: 25 }, () => ({ ...block(), section: 1 })) },
  ])
    assert(!profile.safeParse({ ...p, ...invalid }).success);
});

test("legacy Neon settings migrate to one glow control without losing color or disabling frames", () => {
  const p = {
    ...fresh(),
    lettering: "Neon",
    nameColor: "#aabbcc",
    textEffect: "Neon",
    glowText: true,
    glowTextColor: "#ffeeaa",
    frame: "Neon",
    blocks: [
      { ...block(), frame: "Neon" },
      { ...block(), frame: "Water" },
    ],
  };
  const n = normalizeAppearance(p);
  assert.equal(n.lettering, "None");
  assert(n.glowName);
  assert.equal(n.glowNameColor, "#aabbcc");
  assert.equal(n.textEffect, "None");
  assert(n.glowText);
  assert.equal(n.glowTextColor, "#ffeeaa");
  assert.equal(n.frame, "Glow");
  assert.equal(n.frameColor, p.accent);
  assert.equal(n.blocks[0].frame, "Glow");
  assert.equal(n.blocks[1].frame, "Water");
  assert(!textEffects.includes("Neon"));
  assert(profile.safeParse(n).success);
});
test("project links accept domains but still reject unsafe schemes and credentials", () => {
  const p = {
    ...fresh(),
    sections: ["", "Projects"],
    blocks: [
      {
        ...block("", "G6.GG", "Spotlight"),
        section: 1,
        url: " g6.gg ",
        items: [{ ...item(), url: "www.g6.gg/path?q=1" }],
      },
    ],
  };
  assert.equal(profile.parse(p).blocks[0].url, "https://g6.gg");
  assert.equal(
    profile.parse(p).blocks[0].items[0].url,
    "https://www.g6.gg/path?q=1",
  );
  for (const url of [
    "javascript:alert(1)",
    "http://g6.gg",
    "https://user:password@g6.gg",
    "//g6.gg",
    "g6.gg@evil.example",
    "https://example.com\\evil",
  ]) {
    const bad = { ...p, blocks: [{ ...p.blocks[0], url }] };
    const v = profile.safeParse(bad);
    assert(!v.success, url);
    assert.match(
      validationMessage(v.error.issues[0], bad),
      /Block 1.*G6.GG.*url.*HTTPS/,
    );
  }
});
