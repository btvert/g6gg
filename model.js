import { brands, defaults } from "./extras.js";
import fonts from "./fonts.json" with { type: "json" };
export const families = ["System", ...Object.keys(fonts)];
export const platforms = [
  "Steam",
  "Epic Games",
  "Xbox",
  "PlayStation",
  "Riot Games",
  "Battle.net",
  "Roblox",
  "Nintendo",
  "Spotify",
  "SoundCloud",
  "Last.fm",
];
export const socials = [
  ...platforms,
  "Discord",
  "Twitch",
  "YouTube",
  "TikTok",
  "Instagram",
  "X",
  "GitHub",
  "Reddit",
  "Bluesky",
  "Website",
  ...Object.keys(brands).filter(
    (k) =>
      !platforms.includes(k) &&
      ![
        "Discord",
        "Twitch",
        "YouTube",
        "Instagram",
        "Bluesky",
        "Reddit",
      ].includes(k),
  ),
];
export const positions = [
  "Below bio",
  "Bottom left",
  "Bottom right",
  "Bottom center",
  "Left",
  "Right",
  "Center",
  "Top left",
  "Top center",
  "Top right",
];
export const frames = [
  "None",
  "Glow",
  "Fire",
  "Water",
  "Electricity",
  "Neon",
  "Prism",
  "Dashed",
  "Double",
  "Pulse",
];
export const frameChoices = frames.filter((frame) => frame !== "Neon");
export const themes = ["Dusk", "Aurora", "Ember", "Ocean", "Midnight", "Solid"];
export const layouts = ["List", "Gallery", "Spotlight"];
export const fresh = () => ({
  ...defaults(),
  handle: "",
  name: "",
  bio: "",
  avatar: "",
  background: "",
  banner: "",
  left: "",
  right: "",
  theme: "Dusk",
  color: "#201932",
  radius: 20,
  heading: "System",
  body: "System",
  ink: "#ffffff",
  surface: "#14131f",
  opacity: 88,
  frame: "None",
  links: [],
  blocks: [],
});
export const item = () => ({ name: "", detail: "", image: "", url: "" });
export const block = (
  source = "",
  title = "Favorites",
  layout = "Gallery",
) => ({
  id: crypto.randomUUID(),
  source,
  title,
  layout,
  username: "",
  url: "",
  heading: "",
  body: "",
  frame: "",
  items: [],
});
export function gates(p, paid) {
  const used = new Set();
  if (p.layout && p.layout !== "Classic") used.add("layouts");
  if (p.typewriter) used.add("typewriter");
  if (p.seoTitle || p.description || p.shareImage) used.add("seo");
  if (p.scene === "Aurora" || p.lettering === "Rainbow") used.add("effects");
  if (p.gradient || p.swap || p.cursor) used.add("advanced");
  if (p.sections?.length > 1) used.add("pages");
  if (p.left || p.right) used.add("edges");
  if (p.banner) used.add("banner");
  for (const f of [p.frame, ...p.blocks.map((b) => b.frame)])
    if (f && f !== "None") used.add(f.toLowerCase());
  if (p.blocks.some((b) => !b.source)) used.add("custom");
  return paid.filter((x) => used.has(x));
}
export function listening(rows) {
  const artists = new Map(),
    tracks = new Map();
  let total = 0;
  for (const r of rows) {
    const a = r.master_metadata_album_artist_name || r.artistName,
      t = r.master_metadata_track_name || r.trackName,
      ms = r.ms_played ?? r.msPlayed;
    if (!a || !t || !Number.isFinite(ms) || ms <= 0) continue;
    total += ms;
    for (const [m, k] of [
      [artists, a],
      [tracks, t + " • " + a],
    ])
      m.set(k, (m.get(k) || 0) + ms);
  }
  if (!total)
    throw Error("Choose Spotify streaming history JSON with music plays.");
  const top = (m) =>
    [...m]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([name, ms]) => ({
        ...item(),
        name: name.slice(0, 150),
        detail: hours(ms),
      }));
  const hours = (ms) => (ms / 3600000).toFixed(1) + " h";
  return [
    { ...block("Spotify", "Top artists", "List"), items: top(artists) },
    { ...block("Spotify", "Top songs", "List"), items: top(tracks) },
    {
      ...block("Spotify", "Listening time", "Spotlight"),
      items: [{ ...item(), name: hours(total), detail: "Imported history" }],
    },
  ];
}

export function profileLink(source, user) {
  const name = encodeURIComponent(user.trim());
  if (!name) return "";
  const links = {
    Steam:
      "https://steamcommunity.com/" +
      (/^\d{17}$/.test(name) ? "profiles/" : "id/"),
    Xbox: "https://www.xbox.com/en-US/play/user/",
    PlayStation: "https://psnprofiles.com/",
    Spotify: "https://open.spotify.com/user/",
    SoundCloud: "https://soundcloud.com/",
    "Last.fm": "https://www.last.fm/user/",
  };
  return links[source] ? links[source] + name : "";
}
