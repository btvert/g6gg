import { validHandle } from "./routes.js";
import {
  switches,
  profileLayouts,
  scenery,
  lettering,
  assets,
  alignments,
  maxSections,
  maxBlocks,
  maxSectionBlocks,
  sectionsOf,
  sectionOf,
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
export function normalizeLink(value) {
  const s = value.trim();
  // A hostname with an optional path, query, fragment or port is shorthand
  // for HTTPS. Never repair explicit schemes, credentials or relative URLs.
  return /^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,63}(?::[0-9]{1,5})?(?:[/?#][^\s]*)?$/i.test(
    s,
  )
    ? "https://" + s
    : s;
}
const httpsLink = str(1024).refine(
  (s) =>
    !s ||
    (/^https:\/\//i.test(s) &&
      !/[\s\\]/.test(s) &&
      URL.canParse(s) &&
      !new URL(s).username &&
      !new URL(s).password),
  { message: "Enter a valid HTTPS link or a domain such as g6.gg." },
);
const url = z.string().transform(normalizeLink).pipe(httpsLink);
const socialUrl = z
  .string()
  .transform(normalizeLink)
  .pipe(httpsLink.or(str(270).regex(/^mailto:[^\s?@]+@[^\s?@]+$/i)));
const image = str(1024).refine(
  (s) =>
    !s ||
    /^media:[a-f0-9-]{36}$/.test(s) ||
    /^https:\/\/(i\.scdn\.co|image-cdn-ak\.spotifycdn\.com|mosaic\.scdn\.co|i1\.sndcdn\.com|i2\.sndcdn\.com|shared\.fastly\.steamstatic\.com)\//.test(
      s,
    ),
);
const font = z.enum(families);
export const profile = z
  .object({
    ...Object.fromEntries(
      Object.keys(switches).map((k) => [k, z.boolean().optional()]),
    ),
    sections: z.array(str(64)).min(1).max(maxSections).optional(),
    favicon: str(42)
      .regex(/^(?:media:[a-f0-9-]{36})?$/)
      .optional(),
    nameColor: color.or(z.literal("")).optional(),
    frameColor: color.or(z.literal("")).optional(),
    frameWidth: z.int().min(0).max(12).optional(),
    avatarBorderColor: color.optional(),
    avatarBorderWidth: z.int().min(0).max(20).optional(),
    avatarRadius: z.int().min(0).max(50).nullable().optional(),
    ...Object.fromEntries(
      ["nameAlign", "factsAlign", "bioAlign", "socialsAlign"].map((k) => [
        k,
        z.enum(["", ...alignments]).optional(),
      ]),
    ),
    glowNameColor: color.or(z.literal("")).optional(),
    glowTextColor: color.or(z.literal("")).optional(),
    textEffect: z.enum(lettering).optional(),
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
          url: socialUrl,
        }),
      )
      .max(64),
    blocks: z
      .array(
        z.object({
          id: z.uuid(),
          section: z
            .int()
            .min(0)
            .max(maxSections - 1)
            .optional(),
          borderColor: color.optional(),
          borderWidth: z.int().min(0).max(12).optional(),
          textAlign: z.enum(alignments).optional(),
          source: z.enum(["", ...platforms]),
          title: str(64),
          text: str(4000).optional(),
          wide: z.boolean().optional(),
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
      .max(maxBlocks),
  })
  .superRefine((p, ctx) => {
    const n = sectionsOf(p).length;
    const counts = Array(n).fill(0);
    for (const b of p.blocks) {
      const index = sectionOf(b);
      if (index >= n || ++counts[index] > maxSectionBlocks) {
        ctx.addIssue({
          code: "custom",
          message:
            "Blocks must belong to an existing page (24 per page maximum).",
          path: ["blocks"],
        });
        break;
      }
    }
  });
export function validationMessage(issue, page) {
  const [group, index, ...rest] = issue.path;
  const field = rest.at(-1) || group || "profile";
  if (group === "blocks" && typeof index === "number") {
    const b = page?.blocks?.[index];
    const label =
      "Block " +
      (index + 1) +
      (typeof b?.title === "string" && b.title.trim()
        ? " (“" + b.title.slice(0, 64) + "”)"
        : "");
    const item =
      rest[0] === "items" && typeof rest[1] === "number"
        ? " → item " + (rest[1] + 1)
        : "";
    return label + item + " → " + field + ": " + issue.message;
  }
  return (
    (group === "links" && typeof index === "number"
      ? "Social link " + (index + 1) + " → " + field
      : group === "tracks" && typeof index === "number"
        ? "Audio track " + (index + 1) + " → " + field
        : String(field)) +
    ": " +
    issue.message
  );
}
export function publishable(p) {
  return (
    validHandle(p.handle) &&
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
