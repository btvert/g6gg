import React, { useEffect, useRef, useState } from "react";
import { SiDiscord, SiGoogle } from "react-icons/si";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronRight,
  LayoutDashboard,
  LogOut,
  Link2,
  Palette,
  Crown,
  Image,
  Eye,
  Fingerprint,
  AtSign,
  Mail,
  ShieldCheck,
  Copy,
} from "lucide-react";
import { auth, api, config } from "./api";
import { Brand, community } from "./Home";
import { validHandle } from "./routes";
import { fresh } from "./model";

const titles = {
  signup: "Create your account",
  login: "Welcome back",
  recover: "Reset your password",
  reset: "Choose a new password",
  auth: "Completing sign-in",
  verify: "Check your inbox",
  activate: "Verify your account",
  welcome: "Set up your profile",
};
const providers = {
  google: ["Google", SiGoogle],
  discord: ["Discord", SiDiscord],
};
const params = new URLSearchParams(location.search);
const claim = params.get("handle") || sessionStorage.getItem("g6-claim") || "";
let loader;
function Captcha({ onChange, action }) {
  const ref = useRef();
  const [failed, fail] = useState(false);
  useEffect(() => {
    let active = true,
      widget;
    if (!loader)
      loader = new Promise((resolve, reject) => {
        window.g6CaptchaReady = () => resolve(window.turnstile);
        const s = document.createElement("script");
        s.src =
          "https://challenges.cloudflare.com/turnstile/v0/api.js?onload=g6CaptchaReady&render=explicit";
        s.async = true;
        s.onerror = reject;
        document.head.append(s);
      });
    loader
      .then((g) => {
        if (active)
          widget = g.render(ref.current, {
            action,
            sitekey: config.captcha,
            theme: "dark",
            size: ref.current.clientWidth < 300 ? "compact" : "flexible",
            callback: (value) => {
              fail(false);
              onChange(value);
            },
            "expired-callback": () => onChange(""),
            "error-callback": () => {
              onChange("");
              fail(true);
            },
          });
      })
      .catch(() => fail(true));
    return () => {
      active = false;
      if (widget != null) window.turnstile.remove(widget);
    };
  }, []);
  return (
    <div className="challenge">
      <div ref={ref} />
      {failed && (
        <small role="alert">
          Could not load Turnstile. Refresh this page to retry.
        </small>
      )}
    </div>
  );
}
function AuthBox({ mode }) {
  const [screen, set] = useState(mode),
    [email, mail] = useState(""),
    [password, pass] = useState(""),
    [error, warn] = useState(""),
    [busy, wait] = useState(false),
    [captcha, token] = useState(""),
    [cycle, reset] = useState(0),
    [msg, tell] = useState("");
  const signup = screen === "signup",
    login = screen === "login",
    recover = screen === "recover",
    verify = screen === "verify",
    activate = screen === "activate",
    change = screen === "reset";
  const callback = location.origin + "/auth";
  const challenge = signup || activate;
  const ready =
    auth && (!signup || config.emailSignup) && (!challenge || config.captcha);
  useEffect(() => {
    document.title = titles[screen] + " · G6";
  }, [screen]);
  useEffect(() => {
    if (!["auth", "reset"].includes(mode)) return;
    if (!auth) {
      warn("Account access is currently unavailable.");
      return;
    }
    auth.getSession().then(({ data, error }) => {
      if (error || params.has("error") || !data.session) {
        warn(
          "This link could not be verified. Request a new link or sign in again.",
        );
        return;
      }
      if (mode === "auth") location.replace("/dashboard");
    });
  }, []);
  async function run(fn) {
    wait(true);
    warn("");
    tell("");
    try {
      await fn();
    } catch (e) {
      warn(e.message || "Please retry.");
      token("");
      reset((n) => n + 1);
    } finally {
      wait(false);
    }
  }
  function remember() {
    if (validHandle(claim)) sessionStorage.setItem("g6-claim", claim);
  }
  function oauth(provider) {
    run(async () => {
      remember();
      const { error } = await auth.signInWithOAuth({
        provider,
        options: {
          redirectTo: callback,
          ...(provider === "discord" ? { scopes: "identify email" } : {}),
        },
      });
      if (error) throw error;
    });
  }
  function submit(e) {
    e.preventDefault();
    run(async () => {
      if (activate) {
        await api("activate", { captcha });
        location.replace("/dashboard");
        return;
      }
      if (change) {
        const { error } = await auth.updateUser({ password });
        if (error) throw error;
        location.replace("/dashboard");
        return;
      }
      const address = email.trim().toLowerCase();
      if (recover) {
        const { error } = await auth.resetPasswordForEmail(address, {
          redirectTo: location.origin + "/reset",
        });
        if (error) throw error;
        set("verify");
        return;
      }
      remember();
      if (signup) {
        const { ticket } = await api("signup-ticket", {
          email: address,
          captcha,
        });
        const { error, data } = await auth.signUp({
          email: address,
          password,
          options: {
            emailRedirectTo: callback,
            data: {
              g6_ticket: ticket,
              preferred_handle: validHandle(claim) ? claim : "",
            },
          },
        });
        if (error) throw error;
        pass("");
        if (!data.session) {
          set("verify");
          return;
        }
      } else {
        const { error } = await auth.signInWithPassword({
          email: address,
          password,
        });
        if (error) throw error;
      }
      location.replace("/dashboard");
    });
  }
  const recovery = mode === "recover";
  function resend() {
    run(async () => {
      const { error } = recovery
        ? await auth.resetPasswordForEmail(email, {
            redirectTo: location.origin + "/reset",
          })
        : await auth.resend({
            type: "signup",
            email,
            options: { emailRedirectTo: callback },
          });
      if (error) throw error;
      tell("If eligible, a new email is on its way.");
    });
  }
  return (
    <div className="site authpage">
      <Brand />
      <div className="access">
        {verify || recover ? <Mail /> : activate ? <ShieldCheck /> : null}
        <h1>{titles[screen]}</h1>
        {screen === "auth" && (
          <p>
            {error
              ? "Return to login to continue."
              : "Checking your sign-in link…"}
          </p>
        )}
        {verify && (
          <>
            <p>
              If eligible, you’ll receive a{" "}
              {recovery ? "password reset" : "confirmation"} link at{" "}
              <b>{email}</b>. Open it in this browser.
            </p>
            <button className="soft" disabled={busy} onClick={resend}>
              Resend email
            </button>
          </>
        )}
        {(login || signup) && (
          <>
            <p>
              {validHandle(claim)
                ? "Continue with g6.gg/" +
                  claim +
                  ". Your name is reserved when you publish."
                : signup
                  ? "Start building your free G6 profile."
                  : "Sign in to manage your profile."}
            </p>
            {Object.entries(providers).map(([k, [name, I]]) => (
              <button
                key={k}
                disabled={busy || !config.providers?.includes(k)}
                onClick={() => oauth(k)}
                className="soft"
              >
                <I size={17} />
                Continue with {name}
                {!config.providers?.includes(k) && <small>Coming soon</small>}
              </button>
            ))}
            <div className="divide">or use email</div>
          </>
        )}
        {activate && (
          <p>Complete this one-time check to open your dashboard.</p>
        )}
        {recover && <p>Enter your account email to request a reset link.</p>}
        {!verify && screen !== "auth" && (
          <form onSubmit={submit}>
            {!activate && !change && (
              <label>
                Email address
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  placeholder="you@example.com"
                  onChange={(e) => mail(e.target.value)}
                />
              </label>
            )}
            {(login || signup || change) && (
              <label>
                Password
                <input
                  type="password"
                  required
                  minLength={login ? 1 : 8}
                  autoComplete={login ? "current-password" : "new-password"}
                  placeholder={
                    login ? "Enter your password" : "At least 8 characters"
                  }
                  value={password}
                  onChange={(e) => pass(e.target.value)}
                />
              </label>
            )}
            {login && (
              <a className="forgot" href="/recover">
                Forgot password?
              </a>
            )}
            {challenge && ready && (
              <Captcha
                action={signup ? "signup" : "activate"}
                key={cycle}
                onChange={token}
              />
            )}
            {!ready && (
              <div className="notice">
                {signup
                  ? "Registration is not open yet."
                  : "Account access is currently unavailable."}{" "}
                <a href="/studio">Try the studio</a>
              </div>
            )}
            <button
              className="cta"
              disabled={!ready || busy || (challenge && !captcha)}
            >
              {busy
                ? "Working…"
                : signup
                  ? "Create account"
                  : activate
                    ? "Verify and continue"
                    : login
                      ? "Log in"
                      : change
                        ? "Save password"
                        : "Send reset link"}
              <ArrowRight size={17} />
            </button>
          </form>
        )}
        {error && (
          <p className="err" role="alert">
            {error}
          </p>
        )}
        {msg && <p role="status">{msg}</p>}
        <p>
          {login ? (
            <>
              New to G6? <a href="/signup">Sign up</a>
            </>
          ) : activate ? (
            <button
              onClick={async () => {
                await auth.signOut();
                location.assign("/");
              }}
            >
              Sign out
            </button>
          ) : (
            <a href="/login">Back to login</a>
          )}
        </p>
      </div>
      <a className="try" href={community}>
        <SiDiscord /> Get help on Discord
      </a>
      <div className="legal-auth">
        <a href="https://privacy.g6.gg/">Privacy policy</a> ·{" "}
        <a href="https://terms.g6.gg/">Terms of service</a>
      </div>
    </div>
  );
}
function Overview({ user, info }) {
  const p = info.page || fresh(),
    [handle, name] = useState(
      validHandle(claim) ? claim : user.user_metadata?.preferred_handle || "",
    ),
    [display, edit] = useState(
      user.user_metadata?.full_name?.slice(0, 40) || "",
    ),
    [error, warn] = useState(""),
    [busy, set] = useState(false),
    [copied, copy] = useState(false);
  async function start(e) {
    e.preventDefault();
    if (!validHandle(handle))
      return warn(
        "Choose a non-reserved name with 3–24 letters, numbers or underscores.",
      );
    set(true);
    try {
      await api("save", { page: { ...p, handle, name: display || handle } });
      sessionStorage.removeItem("g6-claim");
      location.assign("/studio");
    } catch (e) {
      warn(e.message);
      set(false);
    }
  }
  if (!info.page)
    return (
      <div className="site authpage">
        <Brand />
        <form className="access" onSubmit={start}>
          <h1>Set up your profile</h1>
          <p>
            This saves a private draft. Your link is reserved when you publish.
          </p>
          <label>
            Username
            <input
              value={handle}
              maxLength={24}
              required
              onChange={(e) => name(e.target.value.toLowerCase().trim())}
            />
          </label>
          <small>g6.gg/{handle || "yourname"}</small>
          <label>
            Display name
            <input
              value={display}
              maxLength={40}
              onChange={(e) => edit(e.target.value)}
            />
          </label>
          {error && <p role="alert">{error}</p>}
          <button className="cta" disabled={busy}>
            Open the studio <ArrowRight size={16} />
          </button>
        </form>
        <a href="/studio">Skip for now</a>
      </div>
    );
  const steps = [
    ["Choose a name", p.name, "Profile"],
    ["Add an avatar", p.avatar, "Profile"],
    ["Write a bio", p.bio, "Profile"],
    ["Add a social link", p.links.length, "Links"],
    ["Publish your page", info.handle, "Profile"],
  ];
  const progress = steps.filter((x) => x[1]).length * 20;
  const identities = user.identities?.map((i) => i.provider) || [];
  const url = location.origin + "/" + info.handle;
  async function link(provider) {
    const { error } = await auth.linkIdentity({
      provider,
      options: { redirectTo: location.origin + "/auth" },
    });
    if (error) warn(error.message);
  }
  return (
    <div className="site overview">
      <div className="railnav">
        <Brand />
        {[
          [LayoutDashboard, "Overview", "/dashboard"],
          [Palette, "Customize", "/studio"],
          [Link2, "Links", "/studio?tab=Links"],
          ...(config.monetization
            ? [[Crown, "Premium", "/studio?tab=Premium"]]
            : []),
          [Image, "Image Host", "/studio?tab=Host"],
          [SiDiscord, "Discord", community],
        ].map(([I, t, h]) => (
          <a key={t} href={h}>
            <I size={17} />
            {t}
          </a>
        ))}
        <button
          onClick={async () => {
            await auth.signOut();
            location.assign("/");
          }}
        >
          <LogOut size={16} /> Sign out
        </button>
      </div>
      <div className="accountBody">
        <div className="dashhead">
          <div>
            <small>ACCOUNT OVERVIEW</small>
            <h1>Welcome, {p.name || p.handle || "player"}</h1>
          </div>
          <a href="/studio" className="cta">
            Edit profile <ArrowUpRight size={16} />
          </a>
        </div>
        <div className="stats">
          {[
            [AtSign, "Username", p.handle || "Unset"],
            [Fingerprint, "UID", info.uid ?? "—"],
            [Eye, "Profile views", (info.views || 0).toLocaleString()],
            [
              Crown,
              "Plan",
              !config.monetization
                ? "Free beta"
                : info.premium
                  ? "Premium"
                  : "Free",
            ],
          ].map(([I, t, v]) => (
            <div key={t}>
              <I size={18} />
              <small>{t}</small>
              <b>{v}</b>
            </div>
          ))}
        </div>
        <div className="dashgrid">
          <article>
            <h2>
              Profile completion <span>{progress}%</span>
            </h2>
            <progress value={progress} max={100} />
            {steps.map(([label, done, tab]) => (
              <a className="step" key={label} href={"/studio?tab=" + tab}>
                {done ? <Check size={17} /> : <span />}
                {label}
                <ChevronRight size={16} />
              </a>
            ))}
          </article>
          <article>
            <h2>Account</h2>
            <p>{user.email}</p>
            {info.handle && (
              <>
                <a className="soft" href={"/" + info.handle}>
                  View public page <ArrowUpRight size={16} />
                </a>
                <button
                  className="soft"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(url);
                      copy(true);
                    } catch {
                      warn(url);
                    }
                  }}
                >
                  <Copy size={16} />
                  {copied ? "Copied" : "Copy profile link"}
                </button>
              </>
            )}
            <h3>Connections</h3>
            {Object.entries(providers).map(([k, [label, I]]) => (
              <button
                key={k}
                className="soft"
                disabled={
                  identities.includes(k) || !config.providers.includes(k)
                }
                onClick={() => link(k)}
              >
                <I />
                {identities.includes(k)
                  ? label + " connected"
                  : "Connect " + label}
              </button>
            ))}
            {error && <p role="alert">{error}</p>}
            <a className="try" href="/recover">
              Reset password
            </a>
          </article>
        </div>
      </div>
    </div>
  );
}
export function Account({ route }) {
  const [result, set] = useState(null);
  useEffect(() => {
    if (!["dashboard", "welcome"].includes(route)) return;
    document.title = "Dashboard · G6";
    (async () => {
      const user = (await auth?.getSession())?.data.session?.user;
      if (!user) return location.replace("/login");
      try {
        set({ user, info: await api("me") });
      } catch (e) {
        set({ error: e });
      }
    })();
  }, []);
  if (!["dashboard", "welcome"].includes(route))
    return <AuthBox mode={route} />;
  if (result?.error?.code === "activation_required")
    return <AuthBox mode="activate" />;
  if (!result?.info)
    return (
      <div className="site authpage">
        <Brand />
        <p>{result?.error?.message || "Opening your dashboard…"}</p>
        <a href="/login">Log in</a>
      </div>
    );
  return <Overview {...result} />;
}
