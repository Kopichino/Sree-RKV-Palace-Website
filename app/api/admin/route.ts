import { z } from "zod";
import { authorized, session, base, offline, key, origin } from "@/lib/server";
import {
  bookingSchema,
  parseStoredSite,
  siteSchema,
  uploadSchema,
  mediaTypes,
  signature,
} from "@/lib/validation";
import type { Asset } from "@/lib/model";

const reply = (value: unknown, status = 200) =>
  Response.json(value, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
const fail = (message: string, status = 400) =>
  reply({ error: message }, status);
const denied = () => fail("Administrator sign-in required.", 401);
const attempts = new Map<string, number[]>();
function limited(request: Request) {
  const ip =
    request.headers.get("x-vercel-forwarded-for") ||
    request.headers.get("x-real-ip") ||
    "local";
  const now = Date.now();
  const recent = (attempts.get(ip) || []).filter((t) => now - t < 60000);
  if (recent.length >= 6) return true;
  if (attempts.size > 5000) attempts.clear();
  attempts.set(ip, [...recent, now]);
  return false;
}
type DB = Awaited<ReturnType<typeof session>>;
async function scheduleRows(db: DB, blocked: boolean) {
  const rows = [];
  for (let i = 0; ; i += 500) {
    const query = blocked
      ? db.from("blocked_dates").select("id,day,slot,status,notes")
      : db
          .from("bookings")
          .select("id,day,slot,customer,event,notes")
          .eq("cancelled", false);
    const { data } = await query
      .order("day")
      .order("id")
      .range(i, i + 499);
    if (!data) return null;
    rows.push(
      ...data.map((row) => ({
        ...row,
        ...(blocked ? { customer: "", event: "" } : { status: "Booked" }),
      })),
    );
    if (data.length < 500) return rows;
  }
}
async function dashboard(db: DB) {
  const [content, reservations, blocks] = await Promise.all([
    db.rpc("read_site"),
    scheduleRows(db, false),
    scheduleRows(db, true),
  ]);
  if (!content.data || !reservations || !blocks)
    return fail(
      "Unable to read the venue. Check migrations and seed data.",
      503,
    );
  return reply({
    site: parseStoredSite(content.data),
    base,
    bookings: [...reservations, ...blocks].sort((a, b) =>
      a.day.localeCompare(b.day),
    ),
  });
}

export async function GET() {
  if (offline)
    return fail("Connect Supabase to enable administrator access.", 503);
  const db = await session();
  if (!(await authorized(db))) return denied();
  return dashboard(db);
}

async function verifyUpload(db: DB, asset: Asset) {
  const bucket = db.storage.from("venue");
  const { data } = await bucket.info(asset.src);
  if (!data) return false;
  const file = uploadSchema.safeParse({
    size: data.size ?? data.metadata?.size,
    type: data.contentType ?? data.metadata?.mimetype,
  });
  if (!file.success || !asset.src.endsWith("." + mediaTypes[file.data.type]))
    return false;
  const result = await fetch(bucket.getPublicUrl(asset.src).data.publicUrl, {
    headers: { Range: "bytes=0-31" },
    cache: "no-store",
  });
  if (!result.ok) return false;
  const blob = await result.blob();
  return (
    !!blob &&
    signature(
      new Uint8Array(await blob.slice(0, 32).arrayBuffer()),
      mediaTypes[file.data.type],
    )
  );
}
async function publish(db: DB, raw: unknown) {
  const site = siteSchema.parse(raw);
  const { data } = await db.from("media_assets").select("src");
  if (!data) return fail("Could not check current files.", 503);
  for (const m of site.media) {
    if (
      !m.src.startsWith("/demo/") &&
      !data.some((d) => d.src === m.src) &&
      !(await verifyUpload(db, m))
    )
      return fail("Could not verify " + m.alt + ". Check file type and size.");
  }
  const { error, data: revision } = await db.rpc("publish_site", {
    payload: site,
  });
  if (error)
    return fail(
      error.code === "40001"
        ? "The site changed in another session. Reload before publishing."
        : "Unable to publish. Check all fields.",
      409,
    );
  const removed = data
    .map((m) => m.src)
    .filter(
      (path) =>
        !path.startsWith("/demo/") && !site.media.some((m) => m.src === path),
    );
  const cleanup = removed.length
    ? await db.storage.from("venue").remove(removed)
    : null;
  return reply({
    revision,
    warning: cleanup?.error
      ? "Published. Some replaced files still need removal from Storage."
      : undefined,
  });
}
export async function POST(request: Request) {
  if (
    request.headers.get("origin") !==
      new URL(process.env.SITE_URL || request.url).origin ||
    !request.headers.get("content-type")?.startsWith("application/json")
  )
    return fail("Invalid origin or content type.", 403);
  if (offline)
    return fail("Connect Supabase to enable administrator access.", 503);
  if (Number(request.headers.get("content-length")) > 524288)
    return fail("Request too large.", 413);
  try {
    const input = await request.json();
    const { action } = z
      .object({
        action: z.enum([
          "login",
          "recover",
          "setPassword",
          "logout",
          "save",
          "cancel",
          "publish",
          "upload",
        ]),
      })
      .parse(input);
    const db = await session();
    if (action === "recover") {
      if (limited(request))
        return fail("Please wait a minute before trying again.", 429);
      const email = z.email().max(254).parse(input.email);
      const { error } = await db.auth.resetPasswordForEmail(email, {
        redirectTo: new URL("/admin", origin).href,
      });
      if (error?.status === 429)
        return fail(
          "Email limit reached. Please wait before requesting another link.",
          429,
        );
      if (error && (!error.status || error.status >= 500))
        return fail(
          "Email delivery is unavailable. Please try again later.",
          503,
        );
      return reply({ ok: true });
    }
    if (action === "setPassword") {
      if (limited(request))
        return fail("Please wait a minute before trying again.", 429);
      const { code, password } = z
        .object({
          code: z.string().min(1).max(1024),
          password: z
            .string()
            .min(12)
            .refine((p) => Buffer.byteLength(p) <= 72, "Use at most 72 bytes."),
        })
        .parse(input);
      const { error } = await db.auth.exchangeCodeForSession(code);
      if (error || !(await authorized(db))) {
        if (!error) await db.auth.signOut({ scope: "local" });
        return fail(
          "Request a fresh link and open it in the browser where you requested it.",
          401,
        );
      }
      const updated = await db.auth.updateUser({ password });
      if (updated.error) {
        await db.auth.signOut({ scope: "local" });
        return fail(
          "Password could not be updated. Request a new link and use a different strong password.",
        );
      }
      return dashboard(db);
    }
    if (action === "login") {
      if (limited(request))
        return fail("Please wait a minute before trying again.", 429);
      const credentials = z
        .object({
          email: z.email().max(254),
          password: z.string().min(1).max(256),
        })
        .parse(input);
      const { error } = await db.auth.signInWithPassword(credentials);
      if (error && (!error.status || error.status >= 500))
        return fail("The sign-in service is unavailable. Please try again later.", 503);
      if (error || !(await authorized(db))) {
        if (!error) await db.auth.signOut({ scope: "local" });
        return fail("Check your administrator credentials.", 401);
      }
      return dashboard(db);
    }
    if (action === "logout") {
      const { error } = await db.auth.signOut({ scope: "local" });
      return error ? fail("Could not sign out.", 503) : reply({ ok: true });
    }
    if (!(await authorized(db))) return denied();
    if (action === "publish") return publish(db, input.site);
    if (action === "upload") {
      const file = uploadSchema.parse(input.file);
      const src = crypto.randomUUID() + "." + mediaTypes[file.type];
      const { data } = await db.storage
        .from("venue")
        .createSignedUploadUrl(src);
      return data
        ? reply({ src, token: data.token, key })
        : fail("Unable to start upload.", 503);
    }
    if (action === "cancel") {
      const { id, status } = z
        .object({
          id: z.uuid(),
          status: z.enum(["Booked", "Blocked", "Maintenance"]),
        })
        .parse(input);
      const q =
        status === "Booked"
          ? db.from("bookings").update({ cancelled: true })
          : db.from("blocked_dates").delete();
      const { error } = await q.eq("id", id).select("id").single();
      return error ? fail("Record unavailable.", 409) : reply({ ok: true });
    }
    const { id, customer, event, status, ...fields } = bookingSchema.parse(
      input.booking,
    );
    const table = db.from(status === "Booked" ? "bookings" : "blocked_dates");
    const row: Record<string, string> =
      status === "Booked"
        ? { ...fields, customer, event }
        : { ...fields, status };
    const q = id ? table.update(row).eq("id", id) : table.insert(row);
    const { data, error } = await q.select("id").single();
    if (error)
      return fail(
        error.code === "23505"
          ? "That time is already booked or blocked. Choose another slot."
          : error.code === "23514"
            ? "Rooms are already reserved or blocked for this night. Resolve the room conflict before booking a function."
            : "Could not save the reservation.",
        409,
      );
    return reply({ id: data.id });
  } catch (error) {
    if (error instanceof z.ZodError) {
      const issue = error.issues[0];
      return fail(
        [issue.path.join(" "), issue.message].filter(Boolean).join(" — "),
      );
    }
    return fail("Could not process this request.", 400);
  }
}
