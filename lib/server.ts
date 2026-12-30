import "server-only";
import { createClient } from "@supabase/supabase-js";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { cache } from "react";
import demo from "./demo.json";
import { parseStoredSite } from "./validation";

export const base = process.env.SUPABASE_URL?.replace(/\/$/, "") || "";
export const key = process.env.SUPABASE_PUBLISHABLE_KEY || "";
export const offline = !base && !key;
if (!offline && (!base || !key.startsWith("sb_publishable_"))) {
  throw Error(
    "Configure SUPABASE_URL and a Supabase publishable key together. Secret and legacy keys are not supported.",
  );
}
export const origin = process.env.SITE_URL || "http://localhost:3000";
export function guest() {
  return createClient(base, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}
export const readSite = cache(async () => {
  if (offline) return demo;
  const { data, error } = await guest()
    .rpc("read_site")
    .abortSignal(AbortSignal.timeout(5000));
  if (error || !data)
    throw new Error(
      "Venue content unavailable. Check Supabase configuration and seed data.",
    );
  return parseStoredSite(data);
});

// Only the guest page may fall back to bundled public content. Admin routes
// must always use the actual database for reservations and edits.
export const readPublicSite = cache(async () => {
  try {
    return await readSite();
  } catch {
    console.error("Venue data unavailable. Serving the bundled public gallery.");
    return demo;
  }
});

export async function session() {
  const jar = await cookies();
  return createServerClient(base, key, {
    cookies: {
      getAll: () => jar.getAll(),
      setAll: (entries) =>
        entries.forEach(({ name, value, options }) =>
          jar.set(name, value, {
            ...options,
            httpOnly: true,
            sameSite: "lax",
            secure: origin.startsWith("https:"),
          }),
        ),
    },
  });
}
export async function authorized(db: Awaited<ReturnType<typeof session>>) {
  const {
    data: { user },
  } = await db.auth.getUser();
  if (!user) return false;
  const { data } = await db
    .from("admin_roles")
    .select("user_id")
    .eq("user_id", user.id)
    .maybeSingle();
  return !!data;
}
