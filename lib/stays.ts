export const stock = 20;
export const roomTypes = ["Suite", "Studio"] as const;
export type RoomType = (typeof roomTypes)[number];
export const roomRates = { Suite: 3000, Studio: 2000 } as const;
export const money = (amount: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
export type StayDates = { arrival: string; departure: string; rooms: number };
export type Stay = StayDates & {
  id: string;
  guest: string;
  phone: string;
  purpose: "hotel" | "function";
  status: "requested" | "confirmed" | "cancelled" | "blocked";
  room_type: RoomType | null;
  rate: number;
  total: number;
  created_at: string;
};
export function nights({ arrival, departure }: StayDates) {
  return (Date.parse(departure) - Date.parse(arrival)) / 86400000;
}
export function plusDay(day: string) {
  return new Date(Date.parse(day) + 86400000).toISOString().slice(0, 10);
}
export function validStay(d: StayDates, now: string) {
  return (
    d.arrival >= now &&
    nights(d) > 0 &&
    nights(d) <= 365 &&
    Number.isInteger(d.rooms) &&
    d.rooms >= 1 &&
    d.rooms <= stock
  );
}
