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
      z.object({ icon: z.enum(socials), position: z.enum(positions), url }),
    )
    .max(24),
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
    p.links.every((l) => l.url)
  );
}
export function media(p) {
  return [
    ...new Set(
      [
        p.avatar,
        p.banner,
        p.left,
        p.right,
        p.background,
        ...p.blocks.flatMap((b) => b.items.map((i) => i.image)),
      ].filter((x) => x.startsWith("media:")),
    ),
  ];
}
