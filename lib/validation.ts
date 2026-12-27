import { z } from "zod";
import demo from "./demo.json";
import type { Site } from "./model";
const line = (len = 120) => z.string().trim().min(1).max(len);
const optional = (len = 150) => z.string().trim().max(len);
const phone = z
  .string()
  .regex(/^\+?[1-9]\d{7,14}$/, "Use digits with country code, without spaces")
  .or(z.literal(""));
const date = z.iso.date().or(z.literal(""));
const assetId = z.string().regex(/^[a-z0-9-]{1,50}$/);
const labels = z.array(line(60)).min(1).max(50);
export const siteSchema = z
  .object({
    revision: z.number().int().nonnegative(),
    settings: z.object({
      roomPhoto: assetId.optional(),
      tamil: z.record(z.string().max(1800), z.string().max(3000)).optional(),
      name: line(80),
      tagline: line(),
      location: line(75),
      description: line(1800),
      seats: line(30),
      dining: line(30),
      parking: line(30),
      amenities: line(1800),
      price: optional(250),
      address: line(350),
      map: optional(250),
      email: z.email().or(z.literal("")),
      phone,
      whatsapp: phone,
      timezone: line(80).refine(
        (zone) =>
          zone === "UTC" ||
          Intl.supportedValuesOf("timeZone").includes(zone) ||
          zone === "Asia/Kolkata",
        "Enter a valid time zone",
      ),
      slots: z.boolean(),
      theme: z.enum(["Burgundy", "Emerald"]),
      type: z.enum(["Classic", "Modern"]),
      hero: assetId,
      poster: assetId,
      portrait: assetId,
      demo: z.boolean(),
    }),
    albums: labels,
    media: z
      .array(
        z.object({
          id: assetId,
          alt: line(180),
          album: line(60),
          src: z.string().max(100),
          video: z.boolean(),
        }),
      )
      .min(2)
      .max(200),
    events: z
      .array(
        z.object({
          name: line(),
          description: line(500),
          image: assetId,
          visible: z.boolean(),
        }),
      )
      .max(80),
    announcements: z
      .array(
        z
          .object({
            message: line(300),
            start: date,
            end: date,
            published: z.boolean(),
          })
          .refine(
            (n) => !n.start || !n.end || n.end >= n.start,
            "Expiry must follow start",
          ),
      )
      .max(50),
  })
  .superRefine((site, ctx) => {
    function issue(message: string) {
      ctx.addIssue({ code: "custom", message });
    }
    const ids = site.media.map((m) => m.id);
    for (const group of [
      ids,
      site.albums,
      site.media.map((m) => m.src),
      site.events.map((e) => e.name),
    ])
      if (new Set(group).size !== group.length)
        issue("Media, event names and albums must be unique");
    if (site.albums.includes("All")) issue("All is reserved for the gallery");
    const s = site.settings;
    if (!site.media.some((m) => m.id === s.hero && m.video))
      issue("Choose a hero video");
    for (const id of [
      s.poster,
      s.portrait,
      ...(s.roomPhoto ? [s.roomPhoto] : []),
      ...site.events.map((e) => e.image),
    ])
      if (!site.media.some((m) => m.id === id && !m.video))
        issue("Replace all references to deleted photos");
    for (const m of site.media) {
      if (!site.albums.includes(m.album)) issue("Choose an existing album");
      if (
        !demo.media.some((d) => d.src === m.src) &&
        !/^([a-f0-9-]{36})\.(webp|png|jpg|webm|mp4)$/.test(m.src)
      )
        issue("Invalid media path");
      if (m.video !== /\.(mp4|webm)$/.test(m.src)) issue("Media type mismatch");
    }
  });
// Existing installations store the original seed paths. Keep their asset IDs
// so event cards and admin selections continue to reference the same slots.
export function parseStoredSite(site: Site) {
  const original = new Set([
    "hall",
    "vows",
    "dinner",
    "mandap",
    "aisle",
    "palace",
    "cake",
    "stage",
    "rings",
    "lamp",
  ]);
  const isOriginal = (m: Site["media"][number]) =>
    original.has(m.id) &&
    m.src === `/demo/${m.id}.${m.id === "aisle" ? "mp4" : "webp"}`;

  if (!site.media.some(isOriginal)) return siteSchema.parse(site);
  const complete =
    site.media.length === original.size && site.media.every(isOriginal);
  if (complete) {
    return siteSchema.parse({
      ...site,
      settings: { roomPhoto: demo.settings.roomPhoto, ...site.settings },
      albums: [
        ...new Set([
          ...demo.albums,
          ...site.albums.filter((a) => !["Weddings", "Details"].includes(a)),
        ]),
      ],
      media: demo.media,
    });
  }
  // For edited libraries only replace remaining stock files, keeping custom
  // uploads, album assignments and ordering intact.
  return siteSchema.parse({
    ...site,
    media: site.media.map((m) =>
      isOriginal(m)
        ? { ...demo.media.find((photo) => photo.id === m.id)!, album: m.album }
        : m,
    ),
  });
}

export const bookingSchema = z
  .object({
    id: z.uuid().optional(),
    day: z.iso.date(),
    slot: z.enum(["Full day", "Morning", "Evening"]),
    status: z.enum(["Booked", "Blocked", "Maintenance"]),
    customer: optional(120),
    event: optional(120),
    notes: optional(3000),
  })
  .refine(
    (b) => b.status !== "Booked" || (b.customer && b.event),
    "Enter the customer and event",
  );
export const mediaTypes = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "video/mp4": "mp4",
  "video/webm": "webm",
} as const;
export const uploadSchema = z
  .object({
    type: z.enum(Object.keys(mediaTypes) as (keyof typeof mediaTypes)[]),
    size: z.number().int().positive(),
  })
  .refine(
    (f) => f.size <= (f.type.startsWith("video") ? 40 : 8) * 1024 ** 2,
    "Photos must be under 8 MiB and videos under 40 MiB",
  );
export function signature(bytes: Uint8Array, extension: string) {
  const header = (start: number, len: number) =>
    String.fromCharCode(...bytes.slice(start, start + len));
  switch (extension) {
    case "webp":
      return header(0, 4) === "RIFF" && header(8, 4) === "WEBP";
    case "jpg":
      return header(0, 3) === "\xff\xd8\xff";
    case "png":
      return header(0, 8) === "\x89PNG\r\n\x1a\n";
    case "mp4":
      return header(4, 4) === "ftyp";
    case "webm":
      return header(0, 4) === "\x1a\x45\xdf\xa3";
    default:
      return false;
  }
}
