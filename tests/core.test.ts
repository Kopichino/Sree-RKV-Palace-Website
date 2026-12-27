import { test } from "node:test";
import assert from "node:assert/strict";
import {
  daysOf,
  monthStart,
  today,
  freeSlots,
  whatsappLink,
  active,
} from "../lib/model";
import {
  siteSchema,
  parseStoredSite,
  uploadSchema,
  signature,
  bookingSchema,
} from "../lib/validation";
import demo from "../lib/demo.json";
test("venue-local dates, leap days, year boundaries and inclusive notices", () => {
  assert.equal(
    today("Asia/Kolkata", new Date("2026-12-31T19:00:00Z")),
    "2027-01-01",
  );
  assert.equal(monthStart("2026-12-31", 1), "2027-01-01");
  assert.equal(daysOf("2028-02-01").length, 29);
  assert.equal(
    active(
      {
        start: "2026-01-01",
        end: "2026-01-02",
        message: "Test",
        published: true,
      },
      "2026-01-02",
    ),
    true,
  );
});
test("partial availability and full-day bookings", () => {
  const day = "2027-02-01";
  assert.deepEqual(
    freeSlots([{ day, status: "Booked", slot: "Morning" }], day, true),
    ["Evening"],
  );
  assert.deepEqual(
    freeSlots([{ day, status: "Blocked", slot: "Evening" }], day, false),
    [],
  );
  assert.deepEqual(
    freeSlots([{ day, status: "Maintenance", slot: "Full day" }], day, true),
    [],
  );
});
test("enquiry encodes all message text and leaves unconfigured numbers inactive", () => {
  assert.equal(
    whatsappLink("+12345678901", "A & B\n1/2"),
    "https://wa.me/12345678901?text=A%20%26%20B%0A1%2F2",
  );
  assert.equal(whatsappLink("", "test"), "");
});
test("existing seed media upgrades without resetting venue settings or uploads", () => {
  const ids = [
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
  ];
  const media = ids.map((id) => ({
    id,
    src: "/demo/" + id + (id === "aisle" ? ".mp4" : ".webp"),
    alt: id,
    album: "The venue",
    video: id === "aisle",
  }));
  const existing = {
    ...demo,
    media,
    revision: 4,
    settings: { ...demo.settings, name: "Saved venue", roomPhoto: undefined },
    albums: ["The venue", "Weddings", "Details", "Films"],
  };
  const upgraded = parseStoredSite(existing);
  assert.equal(upgraded.settings.name, "Saved venue");
  assert.equal(upgraded.revision, 4);
  assert.deepEqual(upgraded.media, demo.media);
  assert.deepEqual(parseStoredSite(upgraded), upgraded);
  const custom = {
    ...media[0],
    src: "24dd480c-0dca-4d20-a9a5-3c69a0a93932.jpg",
  };
  const partial = parseStoredSite({
    ...existing,
    media: [custom, ...media.slice(1)],
  });
  assert.deepEqual(partial.media[0], custom);
  assert.equal(partial.media.length, media.length);
  assert.equal(partial.media[1].src, "/demo/courtyard.webp");
});

test("content and media validation", () => {
  assert.deepEqual(siteSchema.parse(demo), demo);
  assert.equal(
    siteSchema.safeParse({
      ...demo,
      settings: { ...demo.settings, poster: "missing" },
    }).success,
    false,
  );
  assert.equal(
    bookingSchema.safeParse({
      day: "2026-02-30",
      slot: "Morning",
      customer: "A",
      notes: "",
      event: "B",
      status: "Booked",
    }).success,
    false,
  );
  assert.equal(
    uploadSchema.safeParse({ type: "image/svg+xml", size: 500 }).success,
    false,
  );
  assert.equal(
    uploadSchema.safeParse({ type: "video/mp4", size: 42000000 }).success,
    false,
  );
  assert.equal(signature(new TextEncoder().encode("<script>"), "webp"), false);
  assert.equal(
    signature(new TextEncoder().encode("RIFF1234WEBP"), "webp"),
    true,
  );
});
