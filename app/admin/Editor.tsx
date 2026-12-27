import { useState } from "react";
import Image from "@/components/VenueImage";
import { ArrowDown, ArrowUp, Trash2, Plus } from "lucide-react";
import { source, type Site, type Settings, type Asset } from "@/lib/model";
import { signature, mediaTypes, uploadSchema } from "@/lib/validation";
import { request } from "./request";

const settingsFields: Partial<Record<keyof Settings, string>> = {
  name: "Venue name",
  location: "Hero location",
  tagline: "Tagline",
  description: "Description",
  seats: "Seating capacity",
  dining: "Dining capacity",
  parking: "Parking capacity",
  amenities: "Amenities (one per line)",
  price: "Package or price (optional)",
  address: "Full address",
  map: "Maps search or coordinates",
  phone: "Phone with country code",
  whatsapp: "WhatsApp with country code",
  email: "Email",
  timezone: "IANA time zone",
};
type Props = {
  site: Site;
  update: (s: Site) => void;
  tab: string;
  base: string;
  lock: (v: boolean) => void;
};
function Reorder({
  index,
  count,
  move,
  remove,
}: {
  index: number;
  count: number;
  move: (to: number) => void;
  remove: () => void;
}) {
  return (
    <div className="tools">
      <button
        aria-label="Move up"
        disabled={!index}
        onClick={() => move(index - 1)}
      >
        <ArrowUp size={17} />
      </button>
      <button
        aria-label="Move down"
        disabled={index === count - 1}
        onClick={() => move(index + 1)}
      >
        <ArrowDown size={17} />
      </button>
      <button onClick={remove}>
        <Trash2 size={15} />
        Remove
      </button>
    </div>
  );
}
function moveItem<T>(list: T[], from: number, to: number) {
  const copy = [...list];
  copy.splice(to, 0, ...copy.splice(from, 1));
  return copy;
}
export function Editor({ site, update, tab, base, lock }: Props) {
  const { settings: s, media, albums, events, announcements } = site;
  const [album, setAlbum] = useState(""),
    [message, say] = useState("");
  const change = (patch: Partial<Site>) => update({ ...site, ...patch });
  const set = (patch: Partial<Settings>) =>
    change({ settings: { ...s, ...patch } });
  function imagePicker(
    label: string,
    id: string,
    choose: (id: string) => void,
    video = false,
  ) {
    return (
      <label>
        {label}
        <select value={id} onChange={(e) => choose(e.target.value)}>
          {media
            .filter((m) => m.video === video)
            .map((m) => (
              <option key={m.id} value={m.id}>
                {m.alt}
              </option>
            ))}
        </select>
      </label>
    );
  }
  function edit(m: Asset) {
    change({ media: media.map((item) => (item.id === m.id ? m : item)) });
  }
  function remove(m: Asset) {
    if (
      [
        s.poster,
        s.hero,
        s.roomPhoto,
        s.portrait,
        ...events.map((e) => e.image),
      ].includes(m.id)
    ) {
      say(
        "This file is still in use. Choose another file in Venue or Events first.",
      );
      return;
    }
    change({ media: media.filter((item) => item.id !== m.id) });
  }
  async function upload(file: File, old?: Asset) {
    lock(true);
    say("Uploading…");
    try {
      const result = uploadSchema.safeParse({
        type: file.type,
        size: file.size,
      });
      if (
        !result.success ||
        !signature(
          new Uint8Array(await file.slice(0, 32).arrayBuffer()),
          mediaTypes[result.data.type],
        )
      )
        throw Error(
          "Choose a valid JPEG, WebP, PNG (8 MiB), MP4 or WebM (40 MiB).",
        );
      const video = file.type.startsWith("video");
      if (old && old.video !== video)
        throw Error("Choose a replacement of the same media type.");
      const { src, token, key } = await request({
        action: "upload",
        file: result.data,
      });
      const { createClient } = await import("@supabase/supabase-js");
      const storage = createClient(base, key, {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
          detectSessionInUrl: false,
        },
      }).storage.from("venue");
      const { error } = await storage.uploadToSignedUrl(src, token, file, {
        contentType: file.type,
      });
      if (error)
        throw Error("Upload failed. Check the storage bucket and permissions.");
      if (old) edit({ ...old, src });
      else
        change({
          media: [
            {
              id: crypto.randomUUID(),
              src,
              alt: file.name.slice(0, 120),
              album: albums[0],
              video,
            },
            ...media,
          ],
        });
      say("File uploaded. Publish to update the gallery.");
    } catch (e) {
      say((e as Error).message);
    } finally {
      lock(false);
    }
  }
  const fileField = (m?: Asset) => (
    <label>
      {m ? "Replace file" : "Add a photo or film"}
      <input
        type="file"
        accept="image/jpeg,image/webp,image/png,video/mp4,video/webm"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) upload(file, m);
          e.target.value = "";
        }}
      />
    </label>
  );
  if (tab === "Venue")
    return (
      <div className="panel formgrid">
        {(Object.keys(settingsFields) as (keyof Settings)[]).map((k) => {
          const props = {
            value: String(s[k]),
            onChange: (
              e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
            ) => set({ [k]: e.target.value }),
          };
          const long = ["description", "amenities"].includes(k);
          return (
            <label key={k} className={long ? "col-span-full" : ""}>
              {settingsFields[k]}
              {long ? <textarea rows={5} {...props} /> : <input {...props} />}
            </label>
          );
        })}
        <label>
          Room photograph
          <select
            value={s.roomPhoto || ""}
            onChange={(e) => set({ roomPhoto: e.target.value || undefined })}
          >
            <option value="">Default room photo</option>
            {media
              .filter((m) => !m.video)
              .map((m) => (
                <option key={m.id} value={m.id}>
                  {m.alt}
                </option>
              ))}
          </select>
        </label>
        {imagePicker("Hero film", s.hero, (hero) => set({ hero }), true)}
        {imagePicker("Hero poster", s.poster, (poster) => set({ poster }))}
        {imagePicker("Venue photo", s.portrait, (portrait) =>
          set({ portrait }),
        )}
        <label>
          Colour palette
          <select
            value={s.theme}
            onChange={(e) => set({ theme: e.target.value })}
          >
            <option>Burgundy</option>
            <option>Emerald</option>
          </select>
        </label>
        <label>
          Typography
          <select
            value={s.type}
            onChange={(e) => set({ type: e.target.value })}
          >
            <option>Classic</option>
            <option>Modern</option>
          </select>
        </label>
        <label>
          <input
            type="checkbox"
            checked={s.slots}
            onChange={(e) => set({ slots: e.target.checked })}
          />{" "}
          Morning and evening slots
        </label>
        <label>
          <input
            type="checkbox"
            checked={s.demo}
            onChange={(e) => set({ demo: e.target.checked })}
          />{" "}
          Show sample venue label and disable indexing
        </label>
      </div>
    );
  if (tab === "Media")
    return (
      <>
        <div className="panel">
          <h3>Gallery albums</h3>
          <div className="tools">
            {albums.map((a) => (
              <button
                key={a}
                disabled={
                  albums.length === 1 || media.some((m) => m.album === a)
                }
                onClick={() =>
                  change({ albums: albums.filter((x) => x !== a) })
                }
              >
                {a} {!media.some((m) => m.album === a) && "×"}
              </button>
            ))}
          </div>
          <div className="tools">
            <input
              aria-label="New album"
              value={album}
              placeholder="New album"
              maxLength={60}
              onChange={(e) => setAlbum(e.target.value)}
            />
            <button
              disabled={
                !album.trim() || [...albums, "All"].includes(album.trim())
              }
              onClick={() => {
                change({ albums: [...albums, album.trim()] });
                setAlbum("");
              }}
            >
              Add album
            </button>
          </div>
          {fileField()}
          <p>
            JPEG, PNG or WebP up to 8 MiB. MP4 or WebM up to 40 MiB. Uploaded
            files are public.
          </p>
        </div>
        <p role="status" className="upload-status">
          {message}
        </p>
        {media.map((m, i) => (
          <div className="panel file" key={m.id}>
            {m.video ? (
              <video
                aria-label={m.alt}
                controls
                preload="metadata"
                src={source(m, base)}
              />
            ) : (
              <Image
                width={400}
                height={300}
                src={source(m, base)}
                alt={m.alt}
              />
            )}
            <div>
              <label>
                Caption and alternative text
                <input
                  value={m.alt}
                  onChange={(e) => edit({ ...m, alt: e.target.value })}
                />
              </label>
              <label>
                Album
                <select
                  value={m.album}
                  onChange={(e) => edit({ ...m, album: e.target.value })}
                >
                  {albums.map((a) => (
                    <option key={a}>{a}</option>
                  ))}
                </select>
              </label>
              {fileField(m)}
              <Reorder
                index={i}
                count={media.length}
                move={(to) => change({ media: moveItem(media, i, to) })}
                remove={() => remove(m)}
              />
            </div>
          </div>
        ))}
      </>
    );
  if (tab === "Events")
    return (
      <>
        <button
          className="btn wine"
          onClick={() =>
            change({
              events: [
                { name: "", description: "", image: s.poster, visible: true },
                ...events,
              ],
            })
          }
        >
          <Plus size={16} />
          Add event
        </button>
        {events.map((event, i) => {
          const edit = (patch: Partial<typeof event>) =>
            change({
              events: events.map((v, j) =>
                i === j ? { ...event, ...patch } : v,
              ),
            });
          return (
            <div className="panel formgrid" key={i}>
              <label>
                Event title
                <input
                  value={event.name}
                  onChange={(e) => edit({ name: e.target.value })}
                />
              </label>
              {imagePicker("Photograph", event.image, (image) =>
                edit({ image }),
              )}
              <label className="col-span-full">
                Description
                <textarea
                  value={event.description}
                  onChange={(e) => edit({ description: e.target.value })}
                />
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={event.visible}
                  onChange={(e) => edit({ visible: e.target.checked })}
                />{" "}
                Visible
              </label>
              <Reorder
                index={i}
                count={events.length}
                move={(to) => change({ events: moveItem(events, i, to) })}
                remove={() =>
                  change({ events: events.filter((_, j) => i !== j) })
                }
              />
            </div>
          );
        })}
      </>
    );
  return (
    <>
      <button
        className="btn wine"
        onClick={() =>
          change({
            announcements: [
              { message: "", start: "", end: "", published: false },
              ...announcements,
            ],
          })
        }
      >
        <Plus size={16} />
        Add announcement
      </button>
      {announcements.map((n, i) => {
        const edit = (patch: Partial<typeof n>) =>
          change({
            announcements: announcements.map((v, j) =>
              i === j ? { ...n, ...patch } : v,
            ),
          });
        return (
          <div className="panel formgrid" key={i}>
            <label className="col-span-full">
              Announcement
              <input
                value={n.message}
                onChange={(e) => edit({ message: e.target.value })}
              />
            </label>
            <label>
              Start
              <input
                type="date"
                value={n.start}
                onChange={(e) => edit({ start: e.target.value })}
              />
            </label>
            <label>
              Expiry (inclusive)
              <input
                type="date"
                value={n.end}
                onChange={(e) => edit({ end: e.target.value })}
              />
            </label>
            <label>
              <input
                type="checkbox"
                checked={n.published}
                onChange={(e) => edit({ published: e.target.checked })}
              />{" "}
              Published
            </label>
            <Reorder
              index={i}
              count={announcements.length}
              move={(to) =>
                change({ announcements: moveItem(announcements, i, to) })
              }
              remove={() =>
                change({
                  announcements: announcements.filter((_, j) => i !== j),
                })
              }
            />
          </div>
        );
      })}
    </>
  );
}
