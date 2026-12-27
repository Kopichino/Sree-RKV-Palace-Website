import { authorized, session, offline, readSite } from "@/lib/server";
import { today } from "@/lib/model";
import { z } from "zod";
import { stock, roomTypes, nights } from "@/lib/stays";
const reply = (data: unknown, status = 200) =>
  Response.json(data, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
const schema = z
  .object({
    id: z.uuid().optional(),
    guest: z.string().trim().min(1).max(100),
    phone: z.string().trim().max(16),
    room_type: z.enum(roomTypes).nullable(),
    purpose: z.enum(["hotel", "function"]),
    arrival: z.iso.date(),
    departure: z.iso.date(),
    rooms: z.number().int().min(1).max(stock),
    status: z.enum(["requested", "confirmed", "cancelled", "blocked"]),
  })
  .refine(
    (r) =>
      nights(r) > 0 &&
      nights(r) <= 365 &&
      (r.status === "blocked" || (r.status === "cancelled" && !r.phone)
        ? r.phone === ""
        : /^[+]?\d{8,15}$/.test(r.phone)),
  );
export async function GET() {
  if (offline) return reply({}, 503);
  const db = await session();
  if (!(await authorized(db))) return reply({}, 401);
  const night = today((await readSite()).settings.timezone);
  const { data: inventory, error } = await db
    .from("room_nights")
    .select("remaining")
    .eq("night", night)
    .maybeSingle();
  if (error) return reply({}, 503);
  const rows = [];
  for (let i = 0; ; i += 500) {
    const { data } = await db
      .from("stays")
      .select("*")
      .order("created_at", { ascending: false })
      .order("id")
      .range(i, i + 499);
    if (!data) return reply({}, 503);
    rows.push(...data);
    if (data.length < 500)
      return reply({ rows, remaining: inventory?.remaining ?? stock });
  }
}
export async function POST(req: Request) {
  if (
    req.headers.get("origin") !==
      new URL(process.env.SITE_URL || req.url).origin ||
    !req.headers.get("content-type")?.startsWith("application/json")
  )
    return reply({}, 403);
  if (offline) return reply({}, 503);
  const db = await session();
  if (!(await authorized(db))) return reply({}, 401);
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return reply({}, 400);
  const { id, ...row } = parsed.data;
  const q = id
    ? db.from("stays").update(row).eq("id", id)
    : db.from("stays").insert(row);
  const { data, error } = await q.select("*").single();
  return error ? reply({}, error.code === "23514" ? 409 : 400) : reply(data);
}
