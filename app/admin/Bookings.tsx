import { useState } from "react";
import {
  friendly,
  today,
  daysOf,
  freeSlots,
  monthStart,
  type Booking,
  type Site,
} from "@/lib/model";
import {
  ArrowRight,
  CalendarDays,
  ImageIcon,
  CalendarCheck,
  CalendarOff,
} from "lucide-react";
import { bookingSchema } from "@/lib/validation";
import { request } from "./request";

export function Overview({
  rows,
  site,
  open,
}: {
  rows: Booking[];
  site: Site;
  open: () => void;
}) {
  const now = today(site.settings.timezone);
  const dates = [...daysOf(monthStart(now)), ...daysOf(monthStart(now, 1))]
    .filter((d) => d >= now)
    .slice(0, 30);
  const upcoming = rows.filter((r) => r.status === "Booked" && r.day >= now);
  return (
    <>
      <div className="summary">
        {[
          {
            label: "Available dates",
            count: dates.filter(
              (d) => freeSlots(rows, d, site.settings.slots).length,
            ).length,
            Icon: CalendarDays,
          },
          {
            label: "Dates with bookings",
            count: new Set(
              upcoming.filter((b) => dates.includes(b.day)).map((b) => b.day),
            ).size,
            Icon: CalendarCheck,
          },
          {
            label: "Dates with blocks",
            count: new Set(
              rows
                .filter((b) => b.status !== "Booked" && dates.includes(b.day))
                .map((b) => b.day),
            ).size,
            Icon: CalendarOff,
          },
          { label: "Media library", count: site.media.length, Icon: ImageIcon },
        ].map(({ label, Icon, count }) => (
          <div key={label}>
            <Icon />
            <h3>{count}</h3>
            {label}
          </div>
        ))}
      </div>
      <p>
        Dates cover the next 30 days. A partially booked day may still have a
        free slot.
      </p>
      <div className="panel">
        <h3>Upcoming bookings</h3>
        {upcoming.length ? (
          upcoming.slice(0, 6).map((b) => (
            <div className="record" key={b.id}>
              <strong>{b.customer}</strong>
              {b.event} · {friendly(b.day)} · {b.slot}
            </div>
          ))
        ) : (
          <p>No upcoming bookings.</p>
        )}
        <button className="line-link" onClick={open}>
          Manage dates <ArrowRight size={16} />
        </button>
      </div>
      <div className="panel">
        <h3>Announcements</h3>
        {site.announcements.length ? (
          site.announcements.slice(0, 5).map((a, i) => (
            <p key={i}>
              {a.message} · {a.published ? "Published" : "Hidden"}
            </p>
          ))
        ) : (
          <p>No announcements.</p>
        )}
      </div>
    </>
  );
}

export function Bookings({
  rows,
  site,
  update,
}: {
  rows: Booking[];
  site: Site;
  update: (r: Booking[]) => void;
}) {
  const now = today(site.settings.timezone);
  const empty: Booking = {
    id: "",
    customer: "",
    event: "",
    status: "Booked",
    day: now,
    slot: "Full day",
    notes: "",
  };
  const [form, set] = useState(empty),
    [busy, working] = useState(false),
    [message, say] = useState(""),
    [history, show] = useState(false);
  const booked = form.status === "Booked";
  function field(key: keyof Booking) {
    return {
      value: form[key],
      onChange: (
        e: React.ChangeEvent<
          HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
        >,
      ) => set({ ...form, [key]: e.target.value }),
    };
  }
  async function submit(remove?: Booking) {
    if (
      remove &&
      !confirm(
        remove.status === "Booked"
          ? "Cancel this booking?"
          : "Unblock this time?",
      )
    )
      return;
    working(true);
    say("");
    try {
      if (remove) {
        await request({
          action: "cancel",
          status: remove.status,
          id: remove.id,
        });
        update(rows.filter((r) => r.id !== remove.id));
        say("Time released.");
      } else {
        const parsed = bookingSchema.safeParse({
          ...form,
          id: form.id || undefined,
        });
        if (!parsed.success) throw Error(parsed.error.issues[0].message);
        const { id } = await request({ action: "save", booking: parsed.data });
        update(
          [...rows.filter((r) => r.id !== id), { ...form, id }].sort((a, b) =>
            a.day.localeCompare(b.day),
          ),
        );
        say(booked ? "Booking confirmed." : "Time blocked.");
      }
      set(empty);
    } catch (e) {
      say((e as Error).message);
    } finally {
      working(false);
    }
  }
  return (
    <>
      <form
        className="panel"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <h3>{form.id ? "Edit reservation" : "Reserve a date"}</h3>
        <p>
          Booking a function reserves all guest rooms for that night, even for a
          morning or evening slot. Hall maintenance and temporary blocks do not
          reserve rooms.
        </p>
        <div className="formgrid">
          <label>
            Reservation
            <select {...field("status")} disabled={!!form.id}>
              <option>Booked</option>
              <option>Blocked</option>
              <option>Maintenance</option>
            </select>
          </label>
          <label>
            Date
            <input required type="date" {...field("day")} />
          </label>
          <label>
            Time
            <select {...field("slot")}>
              <option>Full day</option>
              {(site.settings.slots || form.slot !== "Full day") && (
                <>
                  <option>Morning</option>
                  <option>Evening</option>
                </>
              )}
            </select>
          </label>
          {booked && (
            <>
              <label>
                Customer
                <input required {...field("customer")} maxLength={120} />
              </label>
              <label>
                Event
                <input
                  required
                  {...field("event")}
                  list="events"
                  maxLength={120}
                />
              </label>
              <datalist id="events">
                {site.events.map((e) => (
                  <option key={e.name}>{e.name}</option>
                ))}
              </datalist>
            </>
          )}
          <label className="col-span-full">
            Private notes
            <textarea {...field("notes")} maxLength={3000} />
          </label>
        </div>
        <div className="tools">
          <button disabled={busy} className="btn wine">
            {form.id
              ? "Save changes"
              : booked
                ? "Confirm booking"
                : "Block time"}
          </button>
          {form.id && (
            <button type="button" onClick={() => set(empty)}>
              Discard edit
            </button>
          )}
        </div>
        <p role="status">{message}</p>
      </form>
      <div className="panel">
        <h3>Reservations</h3>
        <label>
          <input
            type="checkbox"
            checked={history}
            onChange={(e) => show(e.target.checked)}
          />{" "}
          Include past dates
        </label>
        {!rows.length && <p>No dates reserved.</p>}
        {rows
          .filter((b) => history || b.day >= now)
          .map((b) => (
            <div className="record" key={b.id}>
              <div>
                <strong>
                  {friendly(b.day)} · {b.slot}
                </strong>
                <p>
                  {b.status === "Booked"
                    ? b.customer + " · " + b.event
                    : b.status}
                </p>
              </div>
              <div className="tools">
                <button
                  disabled={busy}
                  onClick={() => {
                    say("");
                    set(b);
                    window.scrollTo(0, 0);
                  }}
                >
                  Edit
                </button>
                <button disabled={busy} onClick={() => submit(b)}>
                  {b.status === "Booked" ? "Cancel" : "Unblock"}
                </button>
              </div>
            </div>
          ))}
      </div>
    </>
  );
}
