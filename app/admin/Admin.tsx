"use client";
import { useState, useEffect } from "react";
import { Languages } from "lucide-react";
import { contentStrings, translation } from "@/components/language";
import { Hotel } from "./Hotel";
import { BedDouble } from "lucide-react";
import Link from "next/link";
import dynamic from "next/dynamic";
import {
  ArrowLeft,
  CalendarDays,
  Eye,
  Home,
  ImageIcon,
  Landmark,
  LogOut,
  Megaphone,
  PartyPopper,
} from "lucide-react";
import { Crest } from "@/components/shared";
import { type Site, type Booking, today } from "@/lib/model";
import { siteSchema } from "@/lib/validation";
import { Bookings, Overview } from "./Bookings";
import { Editor } from "./Editor";
import { request } from "./request";
const Preview = dynamic(() =>
  import("@/components/Venue").then((m) => m.Venue),
);
const tabs = {
  Overview: Home,
  Reservations: CalendarDays,
  Stays: BedDouble,
  Venue: Landmark,
  Tamil: Languages,
  Media: ImageIcon,
  Events: PartyPopper,
  Announcements: Megaphone,
};
type Tab = keyof typeof tabs;
type State = { site: Site; base: string; bookings: Booking[] };
export default function Admin({
  offline,
  recoveryCode,
  expired,
}: {
  offline: boolean;
  recoveryCode?: string;
  expired: boolean;
}) {
  const [mode, setMode] = useState<"login" | "recover" | "setPassword">(
    recoveryCode && !offline ? "setPassword" : "login",
  );
  const [state, set] = useState<State>(),
    [tab, go] = useState<Tab>("Overview"),
    [busy, lock] = useState(!offline && !recoveryCode),
    [message, say] = useState(
      expired ? "The link has expired. Request a new link." : "",
    ),
    [preview, show] = useState(false),
    [dirty, mark] = useState(false);
  useEffect(() => {
    if (offline || recoveryCode) return;
    let mounted = true;
    request()
      .then((data) => {
        if (mounted) set(data);
      })
      .catch((e) => {
        if (mounted && !e.message.includes("sign-in required")) say(e.message);
      })
      .finally(() => {
        if (mounted) lock(false);
      });
    return () => {
      mounted = false;
    };
  }, [offline, recoveryCode]);
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  async function run(fn: () => Promise<void>) {
    lock(true);
    say("");
    try {
      await fn();
    } catch (e) {
      say((e as Error).message);
    } finally {
      lock(false);
    }
  }
  if (!state)
    return (
      <main className="login">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const fields = new FormData(e.currentTarget);
            run(async () => {
              if (mode === "recover") {
                await request({ action: mode, email: fields.get("email") });
                say(
                  "If this is the admin email, a link is on its way. Open it in this same browser to choose a password.",
                );
                return;
              }
              if (
                mode === "setPassword" &&
                fields.get("password") !== fields.get("confirm")
              )
                throw Error("Both passwords must match.");
              const data = await request({
                action: mode,
                email: fields.get("email"),
                password: fields.get("password"),
                code: recoveryCode,
              });
              if (mode === "setPassword") {
                window.history.replaceState(null, "", "/admin");
                setMode("login");
                say("Password saved. You are signed in.");
              }
              set(data);
            });
          }}
        >
          <Crest />
          <div className="eyebrow">Venue administration</div>
          <h2>
            {mode === "login"
              ? "Sign in"
              : mode === "recover"
                ? "Email a link"
                : "Set password"}
          </h2>
          {mode === "recover" && (
            <p>
              Use the email address registered by the venue. Open the link in
              this browser while the site is running.
            </p>
          )}
          {mode !== "setPassword" && (
            <label>
              Email address
              <input
                type="email"
                required
                name="email"
                autoComplete="username"
                disabled={offline}
              />
            </label>
          )}
          {mode !== "recover" && (
            <label>
              {mode === "setPassword"
                ? "New password (12 characters or more)"
                : "Password"}
              <input
                key={mode}
                type="password"
                required
                name="password"
                minLength={mode === "setPassword" ? 12 : 1}
                autoComplete={
                  mode === "setPassword" ? "new-password" : "current-password"
                }
                disabled={offline}
              />
            </label>
          )}
          {mode === "setPassword" && (
            <label>
              Confirm password
              <input
                type="password"
                name="confirm"
                autoComplete="new-password"
                required
              />
            </label>
          )}
          <button disabled={busy || offline} className="btn wine w-full">
            {busy
              ? "Please wait…"
              : mode === "login"
                ? "Sign in"
                : mode === "recover"
                  ? "Send setup link"
                  : "Save password"}
          </button>
          {!offline && (
            <button
              type="button"
              className="mt-4 text-sm underline underline-offset-4"
              disabled={busy}
              onClick={() => {
                if (mode === "setPassword")
                  window.history.replaceState(null, "", "/admin");
                setMode(mode === "login" ? "recover" : "login");
                say("");
              }}
            >
              {mode === "login" ? "Set or reset password" : "Back to sign in"}
            </button>
          )}
          <p role="status">
            {offline
              ? "Connect Supabase to enable administrator access."
              : message}
          </p>
          <Link href="/">← Back to the venue</Link>
        </form>
      </main>
    );
  const { site, base, bookings } = state;
  if (preview)
    return (
      <>
        <button
          className="btn wine end-preview"
          onClick={() => {
            show(false);
            window.scrollTo(0, 0);
          }}
        >
          <ArrowLeft size={16} />
          Exit preview
        </button>
        <Preview site={site} base={base} now={today(site.settings.timezone)} />
      </>
    );
  function review(publish: boolean) {
    const result = siteSchema.safeParse(site);
    if (!result.success) {
      const issue = result.error.issues[0];
      say(issue.path.join(" ") + " — " + issue.message);
      return;
    }
    if (!publish) {
      window.scrollTo(0, 0);
      show(true);
      return;
    }
    run(async () => {
      const { revision, warning } = await request({
        action: "publish",
        site: result.data,
      });
      set((prev) => prev && { ...prev, site: { ...result.data, revision } });
      mark(false);
      say(warning || "Changes published.");
    });
  }
  return (
    <main className="admin">
      <aside>
        <Crest />
        <h3>{site.settings.name}</h3>
        <nav>
          {(Object.keys(tabs) as Tab[]).map((t) => {
            const Icon = tabs[t];
            return (
              <button
                key={t}
                aria-pressed={tab === t}
                disabled={busy}
                onClick={() => {
                  go(t);
                  say("");
                  window.scrollTo(0, 0);
                }}
              >
                <Icon size={17} />
                {t}
              </button>
            );
          })}
          <button
            disabled={busy}
            onClick={() => {
              if (
                !dirty ||
                confirm("Discard unpublished changes and sign out?")
              )
                run(async () => {
                  await request({ action: "logout" });
                  set(undefined);
                  mark(false);
                  go("Overview");
                });
            }}
          >
            <LogOut size={17} />
            Sign out
          </button>
        </nav>
      </aside>
      <div className="workspace">
        <div className="workspace-header">
          <div>
            <div className="eyebrow">Venue office</div>
            <h2>{tab}</h2>
          </div>
          {tab !== "Reservations" && tab !== "Stays" && (
            <div className="tools">
              <button disabled={busy} onClick={() => review(false)}>
                <Eye size={16} />
                Preview
              </button>
              <button
                className="btn wine"
                disabled={busy || !dirty}
                onClick={() => review(true)}
              >
                Publish
              </button>
            </div>
          )}
        </div>
        <p role="status">
          {message ||
            (dirty
              ? "Unpublished changes · Kept in this tab until you publish."
              : "")}
        </p>
        {tab === "Overview" ? (
          <Overview
            site={site}
            rows={bookings}
            open={() => go("Reservations")}
          />
        ) : tab === "Stays" ? (
          <Hotel zone={site.settings.timezone} />
        ) : tab === "Reservations" ? (
          <Bookings
            site={site}
            rows={bookings}
            update={(bookings) => set({ ...state, bookings })}
          />
        ) : (
          <fieldset disabled={busy}>
            {tab === "Tamil" ? (
              <div className="panel">
                <h3>Tamil translations</h3>
                <p>
                  English is used when a Tamil translation is missing. Built-in
                  translations appear as hints.
                </p>
                {contentStrings(site).map((text) => (
                  <label className="block my-4" key={text}>
                    {text}
                    <textarea
                      lang="ta"
                      value={site.settings.tamil?.[text] || ""}
                      placeholder={translation(text) || "தமிழில் எழுதவும்"}
                      onChange={(e) => {
                        mark(true);
                        set({
                          ...state,
                          site: {
                            ...site,
                            settings: {
                              ...site.settings,
                              tamil: {
                                ...site.settings.tamil,
                                [text]: e.target.value,
                              },
                            },
                          },
                        });
                      }}
                    />
                  </label>
                ))}
              </div>
            ) : (
              <Editor
                key={tab}
                site={site}
                tab={tab}
                base={base}
                lock={lock}
                update={(site) => {
                  mark(true);
                  say("");
                  set({ ...state, site });
                }}
              />
            )}
          </fieldset>
        )}
      </div>
    </main>
  );
}
