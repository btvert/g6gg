export const brands = {
  Goodreads: "e4bc77",
  Soundvia: "3686ff",
  Letterboxd: "66e698",
  AniList: "348eff",
  Snapchat: "ffdb00",
  Telegram: "29a9ed",
  SoundCloud: "ff7000",
  PayPal: "009cde",
  "Cash App": "00d64f",
  Venmo: "3995ef",
  "Apple Music": "fc4164",
  GitLab: "fc6d26",
  VK: "2688eb",
  OnlyFans: "00aff0",
  LinkedIn: "168ad4",
  Kick: "53fc18",
  Pinterest: "ff455a",
  "stats.fm": "1ed760",
  Medal: "ffb300",
  Revolut: "ffffff",
  Guilded: "ffcc55",
  Throne: "ff86ce",
  "Buy Me a Coffee": "ffdd00",
  "Ko-fi": "ff6472",
  Facebook: "3399ff",
  Threads: "ffffff",
  Patreon: "ff5353",
  Signal: "4885ff",
  Bitcoin: "ffa322",
  Ethereum: "99a4ff",
  Litecoin: "5086cc",
  Solana: "a676ff",
  XRP: "71acfa",
  Monero: "ff7200",
  Email: "ffffff",
  NameMC: "dedede",
  Streamlabs: "36dcc4",
  Streamable: "398aff",
  "guns.lol": "e7bb78",
  Tellonym: "ff4f96",
  NGL: "ff7499",
  Steam: "ffffff",
  "Epic Games": "ffffff",
  Xbox: "56c858",
  PlayStation: "4285ff",
  Roblox: "cbd5e1",
  Spotify: "1ed760",
  "Last.fm": "ff3030",
  Discord: "7289ff",
  Twitch: "b279ff",
  YouTube: "ff3030",
  Instagram: "ff478d",
  Bluesky: "29a9ff",
  Reddit: "ff581c",
};
export const profileLayouts = ["Classic", "Stack", "Editorial"];
export const scenery = ["None", "Snow", "Rain", "Stars", "Aurora"];
export const lettering = [
  "None",
  "Shimmer",
  "Rainbow",
  "Pulse",
  "Neon",
  "Outline",
  "Retro shadow",
];
export const alignments = ["left", "center", "right"];
export const maxSections = 5;
export const maxBlocks = 60;
export const maxSectionBlocks = 24;
export function sectionOf(b) {
  return b.section || 0;
}
export function sectionsOf(p) {
  return p.sections?.length ? p.sections : [""];
}
export function alignment(p, key) {
  return p[key] || (p.layout === "Editorial" ? "left" : "center");
}
export function avatarRoundness(p) {
  return p.avatarRadius ?? (p.layout === "Editorial" ? 25 : 50);
}

export const switches = {
  gradient: "Profile gradient",
  swap: "Swap box colors",
  mono: "Monochrome icons",
  glowText: "Profile text glow",
  glowName: "Username glow",
  glowLinks: "Social glow",
  glowBadges: "Badge glow",
  animated: "Animated tab title",
  typewriter: "Typewriter bio",
  showViews: "Show views",
  leaderboard: "List profile on leaderboard",
  showUid: "Show UID",
  badges: "Show account badges",
  volume: "Volume control",
  presence: "Discord presence",
  discordAvatar: "Use Discord avatar",
  decoration: "Discord avatar decoration",
  panel: "Profile backdrop",
};
export function defaults() {
  return {
    sections: [""],
    favicon: "",
    nameColor: "",
    avatarBorderColor: "#f6f5ff",
    avatarBorderWidth: 4,
    avatarRadius: null,
    nameAlign: "",
    factsAlign: "",
    bioAlign: "",
    socialsAlign: "",
    glowNameColor: "",
    glowTextColor: "",
    textEffect: "None",
    phrases: [],
    location: "",
    pronouns: "",
    occupation: "",
    cursor: "",
    tracks: [],
    discord: "",
    invite: "",
    accent: "#b49aff",
    iconColor: "#ffffff",
    blur: 14,
    layout: "Classic",
    scene: "None",
    lettering: "None",
    seoTitle: "",
    description: "",
    shareImage: "",
    ...Object.fromEntries(
      Object.keys(switches).map((k) => [
        k,
        [
          "badges",
          "volume",
          "mono",
          "showViews",
          "showUid",
          "leaderboard",
        ].includes(k),
      ]),
    ),
  };
}
export function assets(p) {
  return [
    [p, "avatar"],
    [p, "background"],
    [p, "banner"],
    [p, "left"],
    [p, "right"],
    [p, "cursor"],
    [p, "shareImage"],
    [p, "favicon"],
    ...(p.tracks || []).flatMap((t) => [
      [t, "cover"],
      [t, "file"],
    ]),
    ...p.links.map((l) => [l, "image"]),
    ...p.blocks.flatMap((b) => b.items.map((i) => [i, "image"])),
  ];
}
