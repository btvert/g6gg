import React, { useEffect } from "react";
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
import { Gamepad2, Globe, Star, Camera } from "lucide-react";
import fonts from "./fonts.json";
import { positions, profileLink } from "./model.js";
const icons = {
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
export function Page({ page: p, images, edit, avatar }) {
  useFonts(p);
  const src = (x) => images[x] || (!x.startsWith("media:") ? x : "");
  const layer = (x) =>
    src(x) ? { backgroundImage: 'url("' + src(x) + '")' } : {};
  const link = (url, content, key) => (
    <a
      key={key}
      href={url && !edit ? url : undefined}
      target="_blank"
      rel="noopener noreferrer"
    >
      {content}
    </a>
  );
  return (
    <div className="canvas">
      <section
        className={"page " + p.theme}
        style={{
          backgroundColor: p.color,
          ...layer(p.background),
          color: p.ink,
          "--corner": p.radius + "px",
          "--panel":
            p.surface +
            Math.round(p.opacity * 2.55)
              .toString(16)
              .padStart(2, "0"),
          fontFamily: font(p.body),
        }}
      >
        {["banner", "left", "right"].map(
          (k) =>
            p[k] && (
              <div key={k} className={"layer " + k} style={layer(p[k])} />
            ),
        )}
        <div className="identity">
          <div className="portrait">
            <img src={src(p.avatar) || "/cat.webp"} alt="Avatar" />
            {edit && (
              <button
                className="camera"
                aria-label="Change avatar"
                onClick={avatar}
              >
                <Camera size={16} />
              </button>
            )}
            {positions.map((pos, i) => (
              <div key={pos} className={"social pos" + i}>
                {p.links
                  .filter((l) => l.position === pos && l.url)
                  .map((l, j) =>
                    link(
                      l.url,
                      <span title={l.icon} aria-label={l.icon}>
                        <Icon name={l.icon} />
                      </span>,
                      j,
                    ),
                  )}
              </div>
            ))}
          </div>
          {p.name && <h1 style={{ fontFamily: font(p.heading) }}>{p.name}</h1>}
          {p.bio && <p>{p.bio}</p>}
        </div>
        <div className="grid">
          {p.blocks.map((b, i) => (
            <article
              key={b.id}
              className={"card " + (b.frame || p.frame)}
              style={{ fontFamily: font(b.body || p.body) }}
              role={edit ? "button" : undefined}
              tabIndex={edit ? 0 : undefined}
              onKeyDown={(e) => {
                if (edit && e.key === "Enter") edit(i);
              }}
              onClick={() => edit?.(i)}
            >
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
              <div className={b.layout}>
                {b.items.map((it, j) =>
                  link(
                    it.url,
                    <>
                      {it.image && src(it.image) && (
                        <img loading="lazy" alt="" src={src(it.image)} />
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
              {edit && !b.items.length && (
                <small>Click to edit this block</small>
              )}
            </article>
          ))}
        </div>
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
