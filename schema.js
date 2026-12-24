import {
  switches,
  profileLayouts,
  scenery,
  lettering,
  assets,
} from "./extras.js";
import { z } from "zod";
import {
  families,
  frames,
  platforms,
  positions,
  socials,
  themes,
  layouts,
} from "./model.js";
const str = (n) => z.string().max(n),
  color = str(7).regex(/^#[0-9a-f]{6}$/i);
const url = str(1024).refine(
  (s) =>
    !s ||
    (/^https:\/\//i.test(s) &&
      URL.canParse(s) &&
      !new URL(s).username &&
      !new URL(s).password),
);
const image = str(1024).refine(
  (s) =>
    !s ||
    /^media:[a-f0-9-]{36}$/.test(s) ||
    /^https:\/\/(i\.scdn\.co|image-cdn-ak\.spotifycdn\.com|mosaic\.scdn\.co|i1\.sndcdn\.com|i2\.sndcdn\.com|shared\.fastly\.steamstatic\.com)\//.test(
      s,
    ),
);
const font = z.enum(families);
export const profile = z.object({
  ...Object.fromEntries(
    Object.keys(switches).map((k) => [k, z.boolean().optional()]),
  ),
  phrases: z.array(str(80)).max(10).optional(),
  location: str(80).optional(),
  pronouns: str(40).optional(),
  occupation: str(80).optional(),
  cursor: image.optional(),
  accent: color.optional(),
  iconColor: color.optional(),
  blur: z.int().min(0).max(80).optional(),
  layout: z.enum(profileLayouts).optional(),
  scene: z.enum(scenery).optional(),
  lettering: z.enum(lettering).optional(),
  seoTitle: str(70).optional(),
  description: str(180).optional(),
  shareImage: image.optional(),
  discord: str(20)
    .regex(/^(?:[0-9]{16,20})?$/)
    .optional(),
  invite: str(64)
    .regex(/^[a-zA-Z0-9_-]*$/)
    .optional(),
  tracks: z
    .array(
      z.object({
        file: str(42).regex(/^audio:[a-f0-9-]{36}$/),
        cover: image,
        title: str(100),
      }),
    )
    .max(12)
    .optional(),
  handle: str(24).regex(/^[a-z0-9_]*$/),
  name: str(40),
  bio: str(80),
  avatar: image,
  background: image,
  banner: image,
  left: image,
  right: image,
  theme: z.enum(themes),
  color,
  ink: color,
  surface: color,
  radius: z.int().min(0).max(48),
  opacity: z.int().min(0).max(100),
  frame: z.enum(frames),
  heading: font,
  body: font,
  links: z
    .array(
      z.object({
        icon: z.enum(socials),
        position: z.enum(positions),
        image: image.optional(),
        label: str(60).optional(),
        text: str(256).optional(),
        mode: z.enum(["Link", "Text"]).optional(),
        url: url.or(str(270).regex(/^mailto:[^\s?@]+@[^\s?@]+$/i)),
      }),
    )
    .max(64),
  blocks: z
    .array(
      z.object({
        id: z.uuid(),
        source: z.enum(["", ...platforms]),
        title: str(64),
        username: str(80),
        url,
        layout: z.enum(layouts),
        heading: font.or(z.literal("")),
        body: font.or(z.literal("")),
        frame: z.enum(["", ...frames]),
        items: z
          .array(z.object({ name: str(150), detail: str(180), image, url }))
          .max(16),
      }),
    )
    .max(24),
});
export function publishable(p) {
  return (
    /^[a-z0-9_]{3,24}$/.test(p.handle) &&
    ![
      "api",
      "assets",
      "auth",
      "studio",
      "spotify",
      "admin",
      "support",
      "login",
      "settings",
    ].includes(p.handle) &&
    p.links.every((l) => (l.mode === "Text" ? l.text?.trim() : l.url)) &&
    (p.tracks || []).every((t) => t.title.trim()) &&
    (!(p.presence || p.discordAvatar || p.decoration) || !!p.discord)
  );
}
export function media(p) {
  return [
    ...new Set(
      assets(p)
        .map(([obj, k]) => obj[k])
        .filter((x) => x?.startsWith("media:")),
    ),
  ];
}
