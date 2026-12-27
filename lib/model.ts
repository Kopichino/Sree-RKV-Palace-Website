export type Asset = {
  id: string;
  alt: string;
  album: string;
  src: string;
  video: boolean;
};
export type Celebration = {
  name: string;
  description: string;
  image: string;
  visible: boolean;
};
export type Notice = {
  message: string;
  start: string;
  end: string;
  published: boolean;
};
export type Settings = {
  roomPhoto?: string;
  tamil?: Record<string, string>;
  name: string;
  tagline: string;
  location: string;
  description: string;
  seats: string;
  dining: string;
  parking: string;
  amenities: string;
  price: string;
  address: string;
  map: string;
  email: string;
  phone: string;
  whatsapp: string;
  timezone: string;
  slots: boolean;
  theme: string;
  type: string;
  hero: string;
  poster: string;
  portrait: string;
  demo: boolean;
};
export type Site = {
  revision: number;
  settings: Settings;
  albums: string[];
  media: Asset[];
  events: Celebration[];
  announcements: Notice[];
};
export type Slot = "Morning" | "Evening" | "Full day";
export type Occupancy = {
  day: string;
  slot: Slot;
  status: "Booked" | "Blocked" | "Maintenance";
};
export type Booking = Occupancy & {
  id: string;
  customer: string;
  notes: string;
  event: string;
};
export type Enquiry = { event?: string };
export function today(zone: string, now = new Date()) {
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone: zone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}
export function friendly(day: string, monthOnly = false, ta = false) {
  return new Date(day + "T12:00:00Z").toLocaleDateString(
    ta ? "ta-IN" : "en-GB",
    {
      timeZone: "UTC",
      day: monthOnly ? undefined : "numeric",
      month: "long",
      year: "numeric",
    },
  );
}
export function monthStart(day: string, offset = 0) {
  return new Date(Date.UTC(+day.slice(0, 4), +day.slice(5, 7) - 1 + offset, 1))
    .toISOString()
    .slice(0, 10);
}
export function daysOf(month: string) {
  return Array.from(
    {
      length: new Date(
        Date.UTC(+month.slice(0, 4), +month.slice(5, 7), 0),
      ).getUTCDate(),
    },
    (_, i) => month.slice(0, 8) + String(i + 1).padStart(2, "0"),
  );
}
export function freeSlots(
  items: Occupancy[],
  day: string,
  split: boolean,
): Slot[] {
  const busy = items.filter((i) => i.day === day);
  if (!split) return busy.length ? [] : ["Full day"];
  return (["Morning", "Evening"] as Slot[]).filter(
    (s) => !busy.some((i) => i.slot === s || i.slot === "Full day"),
  );
}
export function whatsappLink(phone: string, message: string) {
  return /^\+?[1-9]\d{7,14}$/.test(phone)
    ? "https://wa.me/" +
        phone.replace("+", "") +
        "?text=" +
        encodeURIComponent(message)
    : "";
}
export function active(n: Notice, day: string) {
  return (
    n.published && (!n.start || n.start <= day) && (!n.end || n.end >= day)
  );
}
export function source(asset: Asset, base: string) {
  return asset.src.startsWith("/demo/")
    ? asset.src
    : base + "/storage/v1/object/public/venue/" + asset.src;
}
