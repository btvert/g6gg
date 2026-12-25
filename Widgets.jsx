import React, { useState, useEffect, useRef } from "react";
import {
  Music,
  SkipBack,
  SkipForward,
  Eye,
  Diamond,
  Image,
  MapPin,
  Briefcase,
} from "lucide-react";
import { SiDiscord } from "react-icons/si";
import { brands, alignment } from "./extras";
import { Icon } from "./Page";
export function useDiscord(p) {
  const [info, set] = useState();
  const id = (p.presence || p.discordAvatar || p.decoration) && p.discord;
  useEffect(() => {
    set(null);
    if (!/^\d{16,20}$/.test(id)) return;
    let active = true;
    async function load() {
      try {
        const { data } = await (
          await fetch("https://api.lanyard.rest/v1/users/" + id)
        ).json();
        const u = data?.discord_user;
        if (active && u)
          set({
            name: u.global_name || u.username,
            status: data.discord_status,
            activity: data.activities?.find((a) => a.type !== 4)?.name,
            avatar:
              u.avatar &&
              "https://cdn.discordapp.com/avatars/" +
                id +
                "/" +
                u.avatar +
                (u.avatar.startsWith("a_") ? ".gif" : ".png"),
            decoration:
              u.avatar_decoration_data?.asset &&
              "https://cdn.discordapp.com/avatar-decoration-presets/" +
                u.avatar_decoration_data.asset +
                ".png",
          });
      } catch {
        if (active) set(null);
      }
    }
    const start = setTimeout(load, 400),
      timer = setInterval(load, 30000);
    return () => {
      active = false;
      clearTimeout(start);
      clearInterval(timer);
    };
  }, [id]);
  return info;
}
export function Social({ l, p, src, edit }) {
  const [feedback, set] = useState("");
  const label = l.label || l.icon;
  const props = {
    style: {
      color: p.mono
        ? p.iconColor
        : brands[l.icon]
          ? "#" + brands[l.icon]
          : p.iconColor,
    },
    "aria-label": label,
    title: l.mode === "Text" ? l.text : label,
  };
  const icon = l.image ? (
    <img alt="" src={src(l.image)} />
  ) : (
    <Icon name={l.icon} />
  );
  if (l.mode === "Text")
    return (
      <button
        {...props}
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(l.text);
            set("Copied · " + l.text);
          } catch {
            set(l.text);
          }
          setTimeout(() => set(""), 2600);
        }}
      >
        {icon}
        {feedback && <output>{feedback}</output>}
      </button>
    );
  return (
    <a
      {...props}
      href={!edit && /^https:\/\/|^mailto:/i.test(l.url) ? l.url : undefined}
      target="_blank"
      rel="noopener noreferrer"
    >
      {icon}
    </a>
  );
}
export function Details({ p, stats }) {
  return (
    <>
      <div
        className={"facts profile-text " + p.textEffect.replaceAll(" ", "-")}
        style={{
          justifyContent: {
            left: "flex-start",
            center: "center",
            right: "flex-end",
          }[alignment(p, "factsAlign")],
        }}
      >
        {p.location && (
          <span>
            <MapPin size={15} />
            {p.location}
          </span>
        )}
        {p.pronouns && <span>{p.pronouns}</span>}
        {p.occupation && (
          <span>
            <Briefcase size={15} />
            {p.occupation}
          </span>
        )}
        {p.badges && (
          <span className="awards">
            {stats.premium && <Diamond aria-label="Premium" size={18} />}
            {stats.hasHost && <Image aria-label="Image Host" size={18} />}
          </span>
        )}
      </div>
    </>
  );
}
export function Bio({ p, live }) {
  const [n, set] = useState(0);
  const [index, select] = useState(0);
  const lines = [p.bio, ...p.phrases].filter(Boolean);
  const line = p.typewriter ? lines[index % lines.length] : p.bio;
  const motion = !matchMedia("(prefers-reduced-motion: reduce)").matches;
  useEffect(() => {
    if (
      !p.typewriter ||
      !line ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    set(0);
    let count = 0;
    const timer = setInterval(() => {
      if (++count > [...line].length + 23) {
        count = 0;
        select((i) => i + 1);
      }
      set(count);
    }, 95);
    return () => clearInterval(timer);
  }, [line, p.typewriter]);
  useEffect(() => {
    if (
      !live ||
      !p.animated ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const title = document.title;
    let i = 0;
    const chars = [...(title + "   ")];
    const timer = setInterval(() => {
      i = (i + 1) % chars.length;
      document.title = chars.slice(i).concat(chars.slice(0, i)).join("");
    }, 300);
    return () => {
      clearInterval(timer);
      document.title = title;
    };
  }, [live, p.animated]);
  return line ? (
    <p
      className={"profile-text " + p.textEffect.replaceAll(" ", "-")}
      style={{ minHeight: "1.5em", textAlign: alignment(p, "bioAlign") }}
    >
      {p.typewriter && motion ? [...line].slice(0, n).join("") + "│" : line}
    </p>
  ) : null;
}
function Invite({ code }) {
  const [server, set] = useState({});
  useEffect(() => {
    let active = true;
    const timer = setTimeout(
      () =>
        fetch("/api/invite/" + encodeURIComponent(code))
          .then((r) => r.json())
          .then((v) => active && set(v))
          .catch(() => {}),
      500,
    );
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [code]);
  return (
    <a
      className="widget"
      href={"https://discord.gg/" + encodeURIComponent(code)}
      target="_blank"
      rel="noreferrer"
    >
      {server.icon ? <img src={server.icon} alt="" /> : <SiDiscord size={28} />}
      <div className="grow">
        <b>{server.name || "Discord server"}</b>
        {server.members != null && (
          <small>
            {server.online?.toLocaleString()} online ·{" "}
            {server.members.toLocaleString()} members
          </small>
        )}
      </div>
      <strong>Join ↗</strong>
    </a>
  );
}
function Playlist({ p, src }) {
  const [index, set] = useState(0),
    [error, warn] = useState(false);
  const audio = useRef(),
    tracks = p.tracks,
    i = index % tracks.length,
    t = tracks[i];
  function skip(step) {
    const j = (i + tracks.length + step) % tracks.length;
    set(j);
    warn(false);
    const player = audio.current;
    player.src = src(tracks[j].file);
    player.play().catch(() => warn(true));
  }
  return (
    <div className="widget playlist">
      {t.cover ? <img src={src(t.cover)} alt="" /> : <Music />}
      <div className="grow">
        <b>{t.title || "Untitled"}</b>
        <small>
          {i + 1} / {tracks.length}
        </small>
      </div>
      {[-1, 1].map((d) => (
        <button
          key={d}
          aria-label={d < 0 ? "Previous track" : "Next track"}
          onClick={() => skip(d)}
        >
          {d < 0 ? <SkipBack size={18} /> : <SkipForward size={18} />}
        </button>
      ))}
      <audio
        controls
        preload="metadata"
        ref={audio}
        src={src(t.file)}
        onPlay={() => warn(false)}
        onEnded={() => {
          if (tracks.length > 1) skip(1);
        }}
        onError={() => warn(true)}
      />
      {p.volume && (
        <label>
          Volume
          <input
            type="range"
            min="0"
            max="100"
            defaultValue="100"
            onChange={(e) => (audio.current.volume = e.target.value / 100)}
          />
        </label>
      )}
      {error && (
        <small>Playback unavailable. Try another track or refresh.</small>
      )}
    </div>
  );
}
export function Widgets({ p, info, src }) {
  return (
    <div className="widgets">
      {p.presence && p.discord && (
        <a
          className="widget"
          href={"https://discord.com/users/" + p.discord}
          target="_blank"
          rel="noreferrer"
        >
          {info?.avatar ? (
            <img src={info.avatar} alt="" />
          ) : (
            <SiDiscord size={28} />
          )}
          <div>
            <b>{info?.name || "Discord"}</b>
            <small>
              {info?.status || "Presence unavailable"}{" "}
              {info?.activity && " · " + info.activity}
            </small>
          </div>
        </a>
      )}
      {p.invite && <Invite key={p.invite} code={p.invite} />}
      {!!p.tracks.length && <Playlist p={p} src={src} />}
    </div>
  );
}
