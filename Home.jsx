import React, { useEffect, useState } from "react";
import {
  SiDiscord,
  SiSpotify,
  SiSteam,
  SiTwitch,
  SiGithub,
  SiInstagram,
} from "react-icons/si";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronDown,
  Crown,
  Gamepad2,
  Headphones,
  Layers,
  Link2,
  MousePointer2,
  Palette,
  Sparkles,
  Image as Picture,
} from "lucide-react";
import { auth, config } from "./api";
import { validHandle } from "./routes";
export const community = "https://discord.gg/hCFpfkVPB3";
export function Brand() {
  return (
    <a className="gbrand" href="/" aria-label="G6 home">
      <img src="/logo.png" alt="G6" />
    </a>
  );
}
export function Nav() {
  const [user, set] = useState(null);
  useEffect(() => {
    auth?.getSession().then(({ data }) => set(data.session?.user));
  }, []);
  return (
    <div className="topbar">
      <Brand />
      <div className="navlinks">
        <a href="/#features">Features</a>
        <a href="/#pricing">Pricing</a>
        <a href="/leaderboard">Leaderboard</a>
        <a href="/#faq">FAQ</a>
        <a href={community} target="_blank" rel="noreferrer">
          <SiDiscord size={17} /> Discord
        </a>
      </div>
      <div className="navend">
        {!user && <a href="/login">Log in</a>}
        <a className="cta" href={user ? "/dashboard" : "/signup"}>
          {user ? "Dashboard" : "Sign up"}
          <ArrowUpRight size={16} />
        </a>
      </div>
    </div>
  );
}
function Claim() {
  const [value, set] = useState(""),
    [error, warn] = useState("");
  return (
    <form
      className="claim"
      onSubmit={async (e) => {
        e.preventDefault();
        if (value && !validHandle(value))
          return warn(
            "Use 3–24 letters, numbers or underscores. Choose a non-reserved name.",
          );
        if (value) sessionStorage.setItem("g6-claim", value);
        else sessionStorage.removeItem("g6-claim");
        const signed = (await auth?.getSession())?.data.session;
        location.assign(
          signed
            ? "/studio?claim=1"
            : "/signup" + (value ? "?handle=" + value : ""),
        );
      }}
    >
      <div>
        <span>g6.gg/</span>
        <input
          value={value}
          onChange={(e) => {
            set(e.target.value.toLowerCase().trim());
            warn("");
          }}
          maxLength={24}
          aria-label="Choose your username"
          placeholder="yourname"
          autoComplete="off"
        />
        <button className="cta">
          Claim your link <ArrowRight size={17} />
        </button>
      </div>
      {error && <small role="alert">{error}</small>}
    </form>
  );
}
function Showcase() {
  return (
    <div className="showcase" aria-label="Example gaming and music profile">
      <div className="sample games">
        <div className="cap">
          <SiSteam size={22} />
          Most played <span>Steam</span>
        </div>
        {["Counter-Strike 2", "Rust", "Stardew Valley"].map((x, i) => (
          <div className="sampleRow" key={x}>
            <span className={"tile t" + i}>
              {[<MousePointer2 />, <Layers />, <Sparkles />][i]}
            </span>
            <div>
              <b>{x}</b>
              <div className="meter">
                <i style={{ width: [92, 63, 35][i] + "%" }} />
              </div>
            </div>
            <small>{["824", "492", "218"][i]} h</small>
          </div>
        ))}
      </div>
      <div className="sample who">
        <div className="cover" />
        <img src="/cat.webp" alt="Pixel cat with purple headphones" />
        <b>
          nova <Crown size={18} />
        </b>
        <small>@nova</small>
        <p>Late nights, ranked games &amp; lo-fi.</p>
        <div className="socialset">
          <SiDiscord />
          <SiTwitch />
          <SiSpotify />
          <SiGithub />
          <SiInstagram />
        </div>
      </div>
      <div className="sample tunes">
        <div className="cap">
          <SiSpotify color="#5be493" size={22} />
          On repeat <span>Spotify</span>
        </div>
        <div className="track">
          <div className="album">
            <div />
          </div>
          <div>
            <b>Afterglow</b>
            <small>Violet Arcade</small>
          </div>
        </div>
        <div className="wave">
          {Array.from({ length: 56 }, (_, i) => (
            <i
              key={i}
              style={{
                height:
                  8 + Math.abs(Math.sin(i * 1.7) * Math.cos(i * 0.24)) * 33,
                opacity: i < 35 ? 1 : 0.32,
              }}
            />
          ))}
        </div>
        <div className="times">
          <small>1:52</small>
          <small>3:01</small>
        </div>
      </div>
    </div>
  );
}
const features = [
  [
    Gamepad2,
    "Show your games",
    "Import public Steam playtime and build collections for your favorite games.",
  ],
  [
    Headphones,
    "Share your sound",
    "Show top artists and tracks, or add your own MP3s with cover art.",
  ],
  [
    Palette,
    "Make it yours",
    "Choose a backdrop, arrange your blocks and tune the colors, glow and typography.",
  ],
  [
    Link2,
    "Bring your links",
    "Add socials, a Discord invite and custom buttons that open a link or copy text.",
  ],
];
const plans = [
  [
    "Free",
    Link2,
    "Start with the essentials.",
    [
      "One public profile",
      "Gaming and music blocks",
      "Custom fonts",
      "Social links and view counts",
    ],
    "Get started",
    "/signup",
  ],
  [
    "Premium",
    Crown,
    "More ways to customize.",
    [
      "Premium badge and layouts",
      "Special profile and border effects",
      "Up to five scrolling profile pages",
      "Search and share previews",
    ],
    "Explore Premium",
    "/studio?tab=Premium",
  ],
  [
    "Image Host",
    Picture,
    "A separate lifetime add-on.",
    [
      "Image gallery and text pastes",
      "Share links and view counts",
      "Custom domain support",
    ],
    "Explore Image Host",
    "/studio?tab=Host",
  ],
];
const faqs = [
  [
    "Can I try G6 without an account?",
    "Yes. Open the studio to design a page in your browser. Guest edits last until you leave. Sign in to save a draft or publish.",
  ],
  [
    "When is my username reserved?",
    "Your username is secured when you publish. You can change it in the studio. Unpublishing releases the name.",
  ],
  [
    "What can I import?",
    "When connected, Steam shows public game hours and Spotify shows top artists and tracks. You can also import Spotify listening history locally or enter favorites yourself.",
  ],
  [
    "Who can see my profile?",
    "Drafts are private. Published pages are public, and anyone with an Image Host share link can open it.",
  ],
  [
    "Do I need Premium for Image Host?",
    "No. They are separate lifetime upgrades. When checkout is available, Stripe displays the price before payment.",
  ],
];
export function Home() {
  useEffect(() => {
    if (["#pricing", "#faq", "#features"].includes(location.hash))
      document.querySelector(location.hash)?.scrollIntoView();
  }, []);
  return (
    <div className="site">
      <div className="hero">
        <Nav />
        <div className="intro">
          <div className="pill">
            <span /> Your gaming &amp; music profile
          </div>
          <h1>
            One link for
            <br />
            <em>everything you play.</em>
          </h1>
          <p>
            Put your games, music and socials on one page.
            <br /> Customize every detail and share it with your world.
          </p>
          <Claim />
          <a className="try" href="/studio">
            Try the studio <ArrowUpRight size={15} />
          </a>
        </div>
        <Showcase />
      </div>
      <section className="wrap" id="features">
        <div className="kicker">The profile studio</div>
        <h2>Build your page, block by block.</h2>
        <div className="featuregrid">
          {features.map(([I, title, desc]) => (
            <article key={title}>
              <I />
              <h3>{title}</h3>
              <p>{desc}</p>
            </article>
          ))}
        </div>
      </section>
      <section className="wrap" id="pricing">
        <div className="kicker">Pricing</div>
        <h2>
          {config.monetization
            ? "Start free. Upgrade when you want."
            : "All features are free during beta."}
        </h2>
        <div className="plans">
          {plans.map(([title, I, desc, items, label, href], i) => (
            <article key={title}>
              <I />
              <h3>
                {!config.monetization && i === 1 ? "Customization" : title}
              </h3>
              <strong>{!config.monetization || !i ? "$0" : "Lifetime"}</strong>
              <p>
                {!config.monetization && i === 2
                  ? "Share images and text for free."
                  : desc}
              </p>
              {items.map((x) => (
                <div className="benefit" key={x}>
                  <Check size={16} />
                  {!config.monetization && x === "Premium badge and layouts"
                    ? "Profile layouts"
                    : x}
                </div>
              ))}
              <a
                className={i === 1 ? "cta" : "soft"}
                href={
                  !config.monetization && i === 1 ? "/studio?tab=Design" : href
                }
              >
                {!config.monetization && i === 1 ? "Open studio" : label}
                <ArrowRight size={16} />
              </a>
            </article>
          ))}
        </div>
      </section>
      <section className="wrap faq" id="faq">
        <div className="kicker">FAQ</div>
        <h2>Frequently asked questions</h2>
        {faqs.map(([q, a]) => (
          <details key={q}>
            <summary>
              {q}
              <ChevronDown size={18} />
            </summary>
            <p>
              {!config.monetization && q === "Do I need Premium for Image Host?"
                ? "Image Host and all profile customization are free during beta."
                : a}
            </p>
          </details>
        ))}
        <a className="try" href={community}>
          <SiDiscord /> Ask us on Discord <ArrowUpRight size={16} />
        </a>
      </section>
      <section className="closing wrap">
        <h2>Ready for your own page?</h2>
        <Claim />
      </section>
      <div className="bottom">
        <Brand />
        <a href="/login">Log in</a>
        <a href="/signup">Sign up</a>
        <a href="/studio">Studio</a>
        <a href="#faq">Help</a>
        <a href="https://privacy.g6.gg/">Privacy</a>
        <a href="https://terms.g6.gg/">Terms</a>
        <a href={community}>Discord</a>
      </div>
    </div>
  );
}
