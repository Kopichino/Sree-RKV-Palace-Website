"use client";
import { useEffect, useState } from "react";
import { today } from "@/lib/model";
import {
  type Stay,
  stock,
  nights,
  plusDay,
  money,
  roomRates,
  roomTypes,
  type RoomType,
} from "@/lib/stays";
import { RefreshCw } from "lucide-react";
type Draft = Omit<Stay, "id" | "rate" | "total" | "created_at"> & {
  id?: string;
};
export function Hotel({ zone }: { zone: string }) {
  const now = today(zone);
  const blank: Draft = {
    arrival: now,
    departure: plusDay(now),
    rooms: 1,
    room_type: "Suite",
    guest: "",
    phone: "",
    purpose: "hotel",
    status: "confirmed",
  };
  const [available, setAvailable] = useState<number>();
  const [rows, setRows] = useState<Stay[]>([]),
    [draft, setDraft] = useState(blank),
    [filter, choose] = useState("active"),
    [feedback, say] = useState(""),
    [busy, lock] = useState(false),
    [tick, reload] = useState(0),
    [failed, fail] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    async function refresh() {
      try {
        const res = await fetch("/api/admin/stays", {
          cache: "no-store",
          signal: controller.signal,
        });
        if (!res.ok) throw Error();
        const { rows: data, remaining } = await res.json();
        if (!controller.signal.aborted) {
          setRows(data);
          setAvailable(remaining);
          fail(false);
        }
      } catch {
        if (!controller.signal.aborted) fail(true);
      }
    }
    refresh();
    const timer = setInterval(refresh, 60000);
    return () => {
      controller.abort();
      clearInterval(timer);
    };
  }, [tick, now]);
  function edit(patch: Partial<Draft>) {
    setDraft({ ...draft, ...patch });
  }
  async function save(row: Draft) {
    if (
      row.status === "cancelled" &&
      !confirm("Cancel this room reservation and release any confirmed nights?")
    )
      return;
    lock(true);
    say("");
    try {
      const res = await fetch("/api/admin/stays", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(row),
      });
      if (!res.ok)
        throw Error(
          res.status === 409
            ? "A hall function or another stay has reserved rooms on these dates."
            : res.status === 401
              ? "Sign in again."
              : "Check dates, number of rooms and contact details.",
        );
      setDraft(blank);
      say("Stay " + row.status + ".");
      reload((n) => n + 1);
    } catch (e) {
      say((e as Error).message);
    } finally {
      lock(false);
    }
  }
  const blocked = draft.status === "blocked";
  const pending = rows.filter((r) => r.status === "requested");
  return (
    <>
      <div className="summary">
        {[
          [pending.length, "Awaiting review"],
          [available ?? "—", "Available tonight"],
          [money(roomRates.Suite), "Suite per night + tax"],
          [money(roomRates.Studio), "Studio per night + tax"],
        ].map(([value, label]) => (
          <div key={label}>
            <h3>{failed ? "—" : value}</h3>
            {label}
          </div>
        ))}
      </div>
      {failed && (
        <p role="alert">
          Unable to refresh stays. Check your login and try again.
        </p>
      )}
      <div className="panel">
        <div className="flex items-center justify-between">
          <h3>Room requests & stays</h3>
          <button
            aria-label="Refresh stays"
            onClick={() => reload((n) => n + 1)}
          >
            <RefreshCw size={18} />
          </button>
        </div>
        <label>
          Show
          <select value={filter} onChange={(e) => choose(e.target.value)}>
            <option value="active">Pending and upcoming</option>
            <option value="requested">Requests only</option>
            <option value="all">Include past and cancelled</option>
          </select>
        </label>
        <p role="status">{feedback}</p>
        {!rows.length && !failed && <p>No hotel reservations yet.</p>}
        {[...pending, ...rows.filter((r) => r.status !== "requested")]
          .filter(
            (r) =>
              filter === "all" ||
              r.status === "requested" ||
              (filter === "active" &&
                r.status !== "cancelled" &&
                r.departure > now),
          )
          .map((r) => (
            <div className="record" key={r.id}>
              <div>
                <strong>
                  {r.guest} · {r.status}
                </strong>
                <p>
                  {r.arrival} → {r.departure} · {r.rooms} room(s) ·{" "}
                  {r.room_type ?? "Legacy stay"} · {money(r.total)}
                  {r.status !== "blocked" && " + tax"} · {r.purpose}
                </p>
                {r.phone && <a href={"tel:" + r.phone}>{r.phone}</a>}{" "}
                <small>#{r.id.slice(0, 8)}</small>
              </div>
              {r.status !== "cancelled" && (
                <div className="tools">
                  {r.status === "requested" && (
                    <button
                      disabled={busy}
                      onClick={() => save({ ...r, status: "confirmed" })}
                    >
                      Confirm stay
                    </button>
                  )}
                  <button
                    disabled={busy}
                    onClick={() => {
                      setDraft(r);
                      document.getElementById("stay-edit")?.scrollIntoView();
                    }}
                  >
                    Edit stay
                  </button>
                  <button
                    disabled={busy}
                    onClick={() => save({ ...r, status: "cancelled" })}
                  >
                    {r.status === "blocked" ? "Release" : "Cancel stay"}
                  </button>
                </div>
              )}
            </div>
          ))}
      </div>
      <form
        id="stay-edit"
        className="panel"
        onSubmit={(e) => {
          e.preventDefault();
          save(draft);
        }}
      >
        <h3>{draft.id ? "Edit stay" : "Add stay or block rooms"}</h3>
        <div className="formgrid">
          <label>
            Status
            <select
              value={draft.status}
              onChange={(e) =>
                edit({
                  status: e.target.value as Stay["status"],
                  phone: e.target.value === "blocked" ? "" : draft.phone,
                })
              }
              disabled={!!draft.id && blocked}
            >
              {!blocked && draft.status === "requested" && (
                <option value="requested">Requested</option>
              )}
              <option value="confirmed">Confirmed</option>
              {(!draft.id || blocked) && (
                <option value="blocked">Maintenance block</option>
              )}
            </select>
          </label>
          <label>
            {blocked ? "Reason" : "Guest name"}
            <input
              required
              maxLength={100}
              value={draft.guest}
              onChange={(e) => edit({ guest: e.target.value })}
            />
          </label>
          {!blocked && (
            <>
              <label>
                Phone
                <input
                  required
                  type="tel"
                  value={draft.phone}
                  onChange={(e) => edit({ phone: e.target.value })}
                />
              </label>
              <label>
                Room type
                <select
                  value={draft.room_type ?? ""}
                  onChange={(e) =>
                    edit({ room_type: e.target.value as RoomType })
                  }
                >
                  {!draft.room_type && <option value="">Original rate</option>}
                  {roomTypes.map((type) => (
                    <option key={type} value={type}>
                      {type} · {money(roomRates[type])} + tax
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Visit
                <select
                  value={draft.purpose}
                  onChange={(e) =>
                    edit({ purpose: e.target.value as Stay["purpose"] })
                  }
                >
                  <option value="hotel">Hotel only</option>
                  <option value="function">Function guest</option>
                </select>
              </label>
            </>
          )}
          <label>
            Check-in
            <input
              required
              type="date"
              value={draft.arrival}
              onChange={(e) => edit({ arrival: e.target.value })}
            />
          </label>
          <label>
            Check-out
            <input
              required
              type="date"
              min={draft.arrival ? plusDay(draft.arrival) : undefined}
              value={draft.departure}
              onChange={(e) => edit({ departure: e.target.value })}
            />
          </label>
          <label>
            Rooms
            <input
              type="number"
              required
              min={1}
              max={stock}
              value={draft.rooms || ""}
              onChange={(e) => edit({ rooms: Number(e.target.value) })}
            />
          </label>
          {!blocked && nights(draft) > 0 && (
            <p>
              {nights(draft)} night(s) ·{" "}
              {money(
                (draft.room_type
                  ? roomRates[draft.room_type]
                  : (rows.find((r) => r.id === draft.id)?.rate ?? 0)) *
                  draft.rooms *
                  nights(draft),
              )}{" "}
              + tax
            </p>
          )}
        </div>
        <div className="tools">
          <button className="btn wine" disabled={busy}>
            Save stay
          </button>
          {draft.id && (
            <button type="button" onClick={() => setDraft(blank)}>
              Discard changes
            </button>
          )}
        </div>
      </form>
    </>
  );
}
