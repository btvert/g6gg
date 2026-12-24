import { rateLimit } from "express-rate-limit";

export function options(env, db) {
  const enabled = Boolean(
    db && env.SITE_URL && env.TURNSTILE_SECRET_KEY && env.TURNSTILE_SITE_KEY,
  );
  return {
    captcha: enabled ? env.TURNSTILE_SITE_KEY : null,
    emailSignup: enabled && env.EMAIL_SIGNUP_ENABLED === "true",
    providers: ["google", "discord"].filter(
      (p) => enabled && env[p.toUpperCase() + "_OAUTH_ENABLED"] === "true",
    ),
  };
}
export async function checkCaptcha(token, env, action, request = fetch) {
  if (
    !token ||
    typeof token !== "string" ||
    token.length > 2048 ||
    !env.TURNSTILE_SECRET_KEY ||
    !env.SITE_URL
  )
    return false;
  const response = await request(
    "https://challenges.cloudflare.com/turnstile/v0/siteverify",
    {
      method: "POST",
      body: new URLSearchParams({
        secret: env.TURNSTILE_SECRET_KEY,
        response: token,
      }),
      signal: AbortSignal.timeout(7000),
    },
  );
  if (!response.ok) return false;
  const result = await response.json();
  return (
    result.success === true &&
    result.action === action &&
    result.hostname === new URL(env.SITE_URL).hostname
  );
}
export function installAccess(app, db, env, fail) {
  const config = options(env, db);
  const throttle = rateLimit({ windowMs: 600000, limit: 15 });
  async function challenge(req, res, next) {
    if (!config.captcha)
      return fail(res, "Registration is currently unavailable.", 503);
    try {
      const action =
        req.route.path === "/api/signup-ticket" ? "signup" : "activate";
      if (await checkCaptcha(req.body?.captcha, env, action)) return next();
    } catch {
      return fail(res, "Verification unavailable. Please retry.", 503);
    }
    return fail(res, "Please complete a fresh Turnstile challenge.", 403);
  }
  app.post("/api/signup-ticket", throttle, challenge, async (req, res) => {
    if (!config.emailSignup)
      return fail(res, "Email registration is unavailable.", 503);
    const email = String(req.body.email || "")
      .trim()
      .toLowerCase();
    if (email.length > 254 || !/^\S+@\S+\.\S+$/.test(email))
      return fail(res, "Enter a valid email.");
    const passes = db.from("g6_verifications");
    await passes
      .delete()
      .is("owner", null)
      .lt("created_at", new Date(Date.now() - 300000).toISOString())
      .throwOnError();
    const { data } = await db
      .from("g6_verifications")
      .insert({ email })
      .select("ticket")
      .single()
      .throwOnError();
    res.json({ ticket: data.ticket });
  });
  app.use("/api", async (req, res, next) => {
    if (!db)
      return fail(res, "Accounts are not configured on this server.", 503);
    const token = req.headers.authorization?.match(/^Bearer (.+)$/)?.[1];
    if (!token) return fail(res, "Sign in first.", 401);
    const { data, error } = await db.auth.getUser(token);
    if (error || !data.user) return fail(res, "Please sign in again.", 401);
    if (!data.user.email_confirmed_at)
      return fail(res, "Confirm your email to continue.", 403);
    req.owner = data.user.id;
    next();
  });
  app.post("/api/activate", throttle, challenge, async ({ owner }, res) => {
    await db
      .from("g6_verifications")
      .upsert({ owner }, { onConflict: "owner", ignoreDuplicates: true })
      .throwOnError();
    res.json({ ok: true });
  });
  app.use("/api", async ({ owner }, res, next) => {
    const { data } = await db
      .from("g6_verifications")
      .select("owner")
      .eq("owner", owner)
      .maybeSingle()
      .throwOnError();
    if (!data)
      return res.status(403).json({
        code: "activation_required",
        error: "Finish verifying your account.",
      });
    next();
  });
}
