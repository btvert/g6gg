import { useDiscord, Details, Social, Bio, Widgets } from "./Widgets.jsx";
import {
  defaults,
  sectionsOf,
  sectionOf,
  alignment,
  avatarRoundness,
  normalizeAppearance,
} from "./extras.js";
import {
  FaLinkedin,
  FaEnvelope,
  FaCrown,
  FaMedal,
  FaChartBar,
  FaLink,
  FaHeart,
  FaComment,
  FaPlay,
} from "react-icons/fa";
import {
  SiGoodreads,
  SiLetterboxd,
  SiAnilist,
  SiSnapchat,
  SiTelegram,
  SiPaypal,
  SiCashapp,
  SiVenmo,
  SiApplemusic,
  SiGitlab,
  SiVk,
  SiOnlyfans,
  SiKick,
  SiPinterest,
  SiRevolut,
  SiGuilded,
  SiBuymeacoffee,
  SiKofi,
  SiFacebook,
  SiThreads,
  SiPatreon,
  SiSignal,
  SiBitcoin,
  SiEthereum,
  SiLitecoin,
  SiSolana,
  SiXrp,
  SiMonero,
  SiNamemc,
  SiStreamlabs,
} from "react-icons/si";
import React, { useEffect, useRef, useState } from "react";
import { FaXbox } from "react-icons/fa";
import {
  SiSteam,
  SiEpicgames,
  SiPlaystation,
  SiRiotgames,
  SiBattledotnet,
  SiRoblox,
  SiSpotify,
  SiSoundcloud,
  SiLastdotfm,
  SiDiscord,
  SiTwitch,
  SiYoutube,
  SiTiktok,
  SiInstagram,
  SiX,
  SiGithub,
  SiReddit,
  SiBluesky,
} from "react-icons/si";
import {
  Gamepad2,
  Globe,
  Star,
  Camera,
  Eye,
  ArrowDown,
  Hash,
} from "lucide-react";
import fonts from "./fonts.json";
import { positions, profileLink } from "./model.js";
const icons = {
  Goodreads: SiGoodreads,
  Soundvia: SiSoundcloud,
  Letterboxd: SiLetterboxd,
  AniList: SiAnilist,
  Snapchat: SiSnapchat,
  Telegram: SiTelegram,
  PayPal: SiPaypal,
  "Cash App": SiCashapp,
  Venmo: SiVenmo,
  "Apple Music": SiApplemusic,
  GitLab: SiGitlab,
  VK: SiVk,
  OnlyFans: SiOnlyfans,
  LinkedIn: FaLinkedin,
  Kick: SiKick,
  Pinterest: SiPinterest,
  "stats.fm": FaChartBar,
  Medal: FaMedal,
  Revolut: SiRevolut,
  Guilded: SiGuilded,
  Throne: FaCrown,
  "Buy Me a Coffee": SiBuymeacoffee,
  "Ko-fi": SiKofi,
  Facebook: SiFacebook,
  Threads: SiThreads,
  Patreon: SiPatreon,
  Signal: SiSignal,
  Bitcoin: SiBitcoin,
  Ethereum: SiEthereum,
  Litecoin: SiLitecoin,
  Solana: SiSolana,
  XRP: SiXrp,
  Monero: SiMonero,
  Email: FaEnvelope,
  NameMC: SiNamemc,
  Streamlabs: SiStreamlabs,
  Streamable: FaPlay,
  "guns.lol": FaLink,
  Tellonym: FaComment,
  NGL: FaHeart,
  Steam: SiSteam,
  "Epic Games": SiEpicgames,
  PlayStation: SiPlaystation,
  Xbox: FaXbox,
  "Riot Games": SiRiotgames,
  "Battle.net": SiBattledotnet,
  Roblox: SiRoblox,
  Nintendo: Gamepad2,
  Spotify: SiSpotify,
  SoundCloud: SiSoundcloud,
  "Last.fm": SiLastdotfm,
  Discord: SiDiscord,
  Twitch: SiTwitch,
  YouTube: SiYoutube,
  TikTok: SiTiktok,
  Instagram: SiInstagram,
  X: SiX,
  GitHub: SiGithub,
  Reddit: SiReddit,
  Bluesky: SiBluesky,
  Website: Globe,
};
export function Icon({ name, size = 20 }) {
  const I = icons[name] || Star;
  return <I size={size} />;
}
export function font(name) {
  return fonts[name] ? '"' + name + '",sans-serif' : "Arial,sans-serif";
}
export function useFonts(page) {
  useEffect(() => {
    if (!page) return;
    for (const name of new Set([
      page.heading,
      page.body,
      ...page.blocks.flatMap((b) => [b.heading, b.body]),
    ])) {
      const face = fonts[name];
      if (!face || document.getElementById(face)) continue;
      const link = document.createElement("link");
      link.rel = "stylesheet";
      link.id = face;
      link.href =
        "https://api.fontshare.com/v2/css?f[]=" + face + "&display=swap";
      document.head.append(link);
    }
  }, [page]);
}
export function Page({ page, images, edit, avatar, stats = {}, live = false }) {
  const p = normalizeAppearance({ ...defaults(), ...page });
  const info = useDiscord(p);
  const sections = sectionsOf(p),
    refs = useRef([]),
    [active, setActive] = useState(0);
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries)
          if (entry.isIntersecting)
            setActive(Number(entry.target.dataset.section));
      },
      { threshold: [0.35] },
    );
    refs.current
      .slice(0, sections.length)
      .filter(Boolean)
      .forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, [sections.length]);
  const go = (i) =>
    refs.current[i]?.scrollIntoView({
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
      block: "start",
    });
  useEffect(() => {
    if (!live) return;
    const icon = document.querySelector('link[rel="icon"]');
    if (icon)
      icon.href = p.favicon
        ? "/profile-icon/" + encodeURIComponent(p.handle)
        : "/logo.png";
    return () => {
      if (icon) icon.href = "/logo.png";
    };
  }, [live, p.favicon, p.handle]);

  const alpha = Math.round(p.opacity * 2.55)
    .toString(16)
    .padStart(2, "0");
  const box = (p.swap ? p.accent : p.surface) + alpha,
    accent = p.swap ? p.surface : p.accent;
  const socials = (pos) =>
    p.links
      .filter((l) => l.position === pos && (l.mode === "Text" ? l.text : l.url))
      .map((l, j) => <Social key={j} {...{ l, p, src, edit }} />);
  useFonts(p);
  const src = (x) =>
    !x ? "" : images[x] || (!x.startsWith("media:") ? x : "");
  const coverOf = (b) =>
    b.layout === "Spotlight" && b.items.length === 1
      ? src(b.items[0].image)
      : "";
  const borderStyle = (b) => ({
    "--frame-color": b?.borderColor || p.frameColor || undefined,
    "--frame-width":
      (b?.borderWidth ?? p.frameWidth) === undefined
        ? undefined
        : (b?.borderWidth ?? p.frameWidth) + "px",
  });
  const layer = (x) =>
    src(x) ? { backgroundImage: 'url("' + src(x) + '")' } : {};
  const link = (url, content, key) => (
    <a
      key={key}
      href={/^https:\/\//i.test(url) && !edit ? url : undefined}
      target="_blank"
      rel="noopener noreferrer"
    >
      {content}
    </a>
  );
  return (
    <div className="canvas">
      <section
        className={[
          "page",
          p.theme,
          p.layout,
          p.glowName && "shineName",
          p.glowText && "shineText",
          live && "liveProfile",
          sections.length > 1 && "multipage",
          p.glowLinks && "shineLinks",
          p.glowBadges && "shineBadges",
          (p.panel || p.gradient || p.layout !== "Classic") && "boxed",
        ]
          .filter(Boolean)
          .join(" ")}
        style={{
          backgroundColor: p.color,
          ...layer(p.background),
          color: p.ink,
          "--name-color": p.nameColor || p.ink,
          "--profile-ink": p.ink,
          "--name-glow": p.glowNameColor || p.accent,
          "--text-glow": p.glowTextColor || p.ink,
          "--avatar-round": avatarRoundness(p) + "%",
          "--avatar-border": p.avatarBorderColor,
          "--avatar-width": p.avatarBorderWidth + "px",
          "--bio-align": alignment(p, "bioAlign"),
          "--corner": p.radius + "px",
          "--panel": p.gradient
            ? "linear-gradient(135deg," + box + "," + accent + alpha + ")"
            : box,
          "--tint": accent,
          "--blur": p.blur + "px",
          cursor:
            p.cursor && src(p.cursor)
              ? 'url("' + src(p.cursor) + '"),auto'
              : undefined,
          fontFamily: font(p.body),
        }}
      >
        {["banner", "left", "right"].map(
          (k) =>
            p[k] && (
              <div key={k} className={"layer " + k} style={layer(p[k])} />
            ),
        )}
        {p.scene !== "None" && (
          <div className={"weather " + p.scene} aria-hidden="true">
            {Array.from({ length: 42 }, (_, i) => (
              <i
                key={i}
                style={{
                  left: ((i * 37) % 101) + "%",
                  animationDelay: -((i * 17) % 31) + "s",
                  top: p.scene === "Stars" ? ((i * 23) % 100) + "%" : undefined,
                }}
              />
            ))}
          </div>
        )}
        {sections.length > 1 && (
          <div className="sectionnav" aria-label="Profile pages">
            {sections.map((title, i) => (
              <button
                key={i}
                type="button"
                title={title || "Page " + (i + 1)}
                aria-label={title || "Page " + (i + 1)}
                aria-current={i === active ? "location" : undefined}
                onClick={() => go(i)}
              >
                {i + 1}
              </button>
            ))}
          </div>
        )}
        {sections.map((title, section) => (
          <div
            className="profile-section"
            key={section}
            data-section={section}
            ref={(el) => {
              refs.current[section] = el;
            }}
          >
            {section === 0 ? (
              <div className="section-intro">
                <div
                  className={
                    "identity frame-target " +
                    p.frame +
                    (p.frame !== "None" ||
                    p.frameColor ||
                    p.frameWidth !== undefined
                      ? " framed"
                      : "")
                  }
                  style={borderStyle()}
                >
                  <Effect type={p.frame} />
                  <div className="portrait">
                    {p.decoration && info?.decoration && (
                      <img
                        className="decoration"
                        src={info.decoration}
                        alt=""
                      />
                    )}
                    <img
                      src={
                        (p.discordAvatar && info?.avatar) ||
                        src(p.avatar) ||
                        "/cat.webp"
                      }
                      alt="Avatar"
                    />
                    {edit && (
                      <button
                        className="camera"
                        aria-label="Change avatar"
                        onClick={avatar}
                      >
                        <Camera size={16} />
                      </button>
                    )}
                    {positions.slice(1).map((pos, i) => (
                      <div key={pos} className={"social pos" + i}>
                        {socials(pos)}
                      </div>
                    ))}
                  </div>
                  {(p.name || p.handle) && (
                    <h1
                      className={
                        "profile-name " + p.lettering.replaceAll(" ", "-")
                      }
                      style={{
                        fontFamily: font(p.heading),
                        textAlign: alignment(p, "nameAlign"),
                      }}
                    >
                      {p.name || p.handle}
                    </h1>
                  )}
                  <Details p={p} stats={stats} />
                  <Bio p={p} live={live} />
                  <div
                    className="social rail"
                    style={{
                      justifyContent: {
                        left: "flex-start",
                        center: "center",
                        right: "flex-end",
                      }[alignment(p, "socialsAlign")],
                    }}
                  >
                    {socials("Below bio")}
                  </div>
                </div>
                <Widgets {...{ p, src, info }} />
              </div>
            ) : (
              <h2
                className="section-title"
                style={{ fontFamily: font(p.heading) }}
              >
                {title || "Page " + (section + 1)}
              </h2>
            )}
            <div className="grid">
              {p.blocks.map(
                (b, i) =>
                  sectionOf(b) === section && (
                    <article
                      key={b.id}
                      className={
                        "card frame-target " +
                        (b.frame || p.frame) +
                        (b.wide ? " wide-block" : "") +
                        (coverOf(b) ? " image-cover" : "")
                      }
                      style={{
                        fontFamily: font(b.body || p.body),
                        ...borderStyle(b),
                        textAlign: b.textAlign || undefined,
                        "--block-align": {
                          left: "flex-start",
                          center: "center",
                          right: "flex-end",
                        }[b.textAlign],
                      }}
                      role={edit ? "button" : undefined}
                      tabIndex={edit ? 0 : undefined}
                      onKeyDown={(e) => {
                        if (edit && e.key === "Enter") edit(i);
                      }}
                      onClick={() => edit?.(i)}
                    >
                      {coverOf(b) && (
                        <a
                          className="cover-media"
                          aria-label={
                            b.items[0].name || b.title || "Featured image"
                          }
                          href={
                            !edit &&
                            /^https:\/\//i.test(b.items[0].url || b.url)
                              ? b.items[0].url || b.url
                              : undefined
                          }
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <img src={coverOf(b)} alt="" loading="lazy" />
                        </a>
                      )}
                      <Effect type={b.frame || p.frame} />
                      <div
                        className="cardtitle"
                        style={{ fontFamily: font(b.heading || p.heading) }}
                      >
                        {link(
                          b.url || profileLink(b.source, b.username),
                          <>
                            <Icon name={b.source} size={23} />
                            <strong>{b.title}</strong>
                          </>,
                        )}
                        {b.username && <small>{b.username}</small>}
                      </div>
                      {b.text && <p className="block-text">{b.text}</p>}
                      <div className={b.layout}>
                        {b.items.map((it, j) =>
                          link(
                            it.url,
                            <>
                              {!coverOf(b) && it.image && src(it.image) && (
                                <img
                                  loading="lazy"
                                  alt=""
                                  src={src(it.image)}
                                />
                              )}
                              <div>
                                <b>{it.name}</b>
                                {it.detail && <small>{it.detail}</small>}
                              </div>
                            </>,
                            j,
                          ),
                        )}
                      </div>
                      {edit && !b.items.length && !b.text && (
                        <small>Click to edit this block</small>
                      )}
                    </article>
                  ),
              )}
            </div>
            {sections.length > 1 && section < sections.length - 1 && (
              <button className="nextsection" onClick={() => go(section + 1)}>
                {sections[section + 1] || "Next page"} <ArrowDown size={17} />
              </button>
            )}
            <div className="profile-meta">
              <span>
                {p.showUid && (
                  <>
                    {" "}
                    <Hash size={14} /> UID {stats.uid ?? "—"}
                  </>
                )}
              </span>
              <span>
                {p.showViews && (
                  <>
                    <Eye size={16} /> {(stats.views || 0).toLocaleString()}{" "}
                    <a href={edit ? undefined : "/leaderboard"}>Leaderboard</a>
                  </>
                )}
              </span>
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}

function Effect({ type }) {
  if (type === "Electricity")
    return (
      <svg
        className="bolt"
        viewBox="0 0 300 100"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path
          vectorEffect="non-scaling-stroke"
          d="M18 0 L47 2 62 -1 86 1 91 -2 129 2 142 -1 161 1 184 -2 207 1 220 -1 258 2 283 0 M17 100 L48 98 69 102 89 99 133 101 146 98 179 102 195 99 226 102 248 99 267 101 282 100"
        />
      </svg>
    );
  if (!["Fire", "Water"].includes(type)) return null;
  return (
    <div className="particles" aria-hidden="true">
      {Array.from({ length: 16 }, (_, i) => (
        <i
          key={i}
          style={{
            left: 5 + i * 6 + "%",
            animationDelay: -((i * 13) % 17) / 10 + "s",
            animationDuration: 1 + ((i * 7) % 11) / 10 + "s",
          }}
        />
      ))}
    </div>
  );
}
