import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import demo from "../lib/demo.json";

test("PostgreSQL permissions, publication, slot conflicts and rollback", async () => {
  const db = new PGlite();
  const sql = (s: string) => db.exec(s);
  const admin = "23ad8f80-30c4-4814-aed4-976bc7045f58";
  try {
    await sql(`create role anon;create role authenticated;create schema auth;create schema storage;
create table auth.users(id uuid primary key);
create function auth.uid() returns uuid language sql as $$select nullif(current_setting('test.uid',true),'')::uuid$$;
grant usage on schema auth,storage to authenticated;
create table storage.buckets(id text,name text,public bool,file_size_limit bigint,allowed_mime_types text[]);
create table storage.objects(bucket_id text,name text);
alter table storage.objects enable row level security;
grant select,insert,update,delete on storage.objects to authenticated;`);
    await sql(
      readFileSync("supabase/migrations/20261219060601_venue.sql", "utf8"),
    );
    await sql(
      readFileSync(
        "supabase/migrations/20261223142143_hotel_stays.sql",
        "utf8",
      ),
    );
    await sql(readFileSync("supabase/seed.sql", "utf8"));
    await sql(
      `insert into auth.users values ('${admin}');insert into admin_roles values ('${admin}');set role authenticated;`,
    );
    const insert =
      "insert into bookings(day,slot,customer,event,notes) values ('2027-02-04','Morning','Private name','Birthday','Private notes')";
    await assert.rejects(sql(insert), /row-level security/);
    await assert.rejects(
      sql(
        "insert into storage.objects values ('venue','23ad8f80-30c4-4814-aed4-976bc7045f58.jpg')",
      ),
      /row-level security/,
    );
    await assert.rejects(
      sql(
        "insert into admin_roles values ('11111111-1111-4111-8111-111111111111')",
      ),
      /permission denied/,
    );
    await sql(`set test.uid='${admin}'`);
    await sql(`reset role;set role anon`);
    const stay =
      "insert into stays(arrival,departure,guest,phone,rooms,purpose) values ('2099-05-01','2099-05-03','Test','1234567890',13,'hotel')";
    await sql(stay);
    await assert.rejects(sql("select * from stays"), /permission denied/);
    await assert.rejects(
      sql("update stays set status='confirmed'"),
      /permission denied/,
    );
    assert.equal((await db.query("select * from room_nights")).rows.length, 0);
    await sql(
      "reset role;set role authenticated; update stays set status='confirmed'",
    );
    assert.deepEqual((await db.query("select used from room_nights")).rows, [
      { used: 13 },
      { used: 13 },
    ]);
    assert.equal(
      (await db.query<{ cost: number }>("select total::int as cost from stays"))
        .rows[0].cost,
      46800,
    );
    await sql("reset role;set role anon");
    await assert.rejects(sql(stay), /row-level security/);
    await sql("reset role;set role authenticated");
    const block =
      "insert into stays(arrival,departure,guest,phone,rooms,status) values ('2099-05-02','2099-05-04','Repair','',2,'blocked')";
    await assert.rejects(sql(block), /check constraint/);
    await sql(block.replace("05-02", "05-03"));
    await sql("update stays set status='cancelled' where status='confirmed'");
    assert.deepEqual(
      (await db.query("select used from room_nights order by night")).rows,
      [{ used: 0 }, { used: 0 }, { used: 2 }],
    );
    await sql(insert);
    await assert.rejects(sql(insert), /duplicate key/);
    await assert.rejects(
      sql(
        "insert into blocked_dates(day,slot,status) values ('2027-02-04','Full day','Maintenance')",
      ),
      /duplicate key/,
    );
    await sql(
      "insert into blocked_dates(day,slot,status) values ('2027-02-04','Evening','Blocked')",
    );
    await assert.rejects(
      sql("update bookings set slot='Evening'"),
      /duplicate key/,
    );
    assert.equal((await db.query("select * from occupancy")).rows.length, 2);
    const draft = {
      ...demo,
      revision: 1,
      events: demo.events.map((e) => ({ ...e, visible: false })),
      announcements: [
        { message: "Hidden", start: "", end: "", published: false },
        { message: "Visible", start: "", end: "", published: true },
      ],
    };
    await db.query("select publish_site($1::jsonb)", [JSON.stringify(draft)]);
    await assert.rejects(
      db.query("select publish_site($1::jsonb)", [JSON.stringify(draft)]),
      /Reload/,
    );
    await sql("reset role; set role anon;");
    await assert.rejects(sql("select * from bookings"), /permission denied/);
    await assert.rejects(
      sql("select * from blocked_dates"),
      /permission denied/,
    );
    await assert.rejects(sql("delete from occupancy"), /permission denied/);
    const publicData = await db.query<{ content: typeof draft }>(
      "select read_site() content",
    );
    assert.equal(publicData.rows[0].content.events.length, 0);
    assert.deepEqual(
      publicData.rows[0].content.announcements.map((a) => a.message),
      ["Visible"],
    );
    assert.deepEqual(
      Object.keys(
        (await db.query<Record<string, string>>("select * from occupancy"))
          .rows[0],
      ).sort(),
      ["day", "slot", "status"],
    );
    await sql(
      "reset role; set role authenticated;update bookings set cancelled=true;delete from blocked_dates;",
    );
    assert.equal((await db.query("select * from occupancy")).rows.length, 0);
    await sql(insert.replace("Morning", "Full day"));
    assert.equal((await db.query("select * from occupancy")).rows.length, 2);
    await sql("reset role");
    await sql(
      readFileSync(
        "supabase/migrations/20261223151500_function_rooms.sql",
        "utf8",
      ),
    );
    const available = async (day: string) =>
      (
        await db.query<{ remaining: number }>(
          "select remaining from room_nights where night=$1",
          [day],
        )
      ).rows[0]?.remaining ?? 20;
    await sql("set role anon");
    await assert.rejects(sql("select * from occupancy"), /permission denied/);
    await assert.rejects(
      sql("select function_slots from room_nights"),
      /permission denied/,
    );
    assert.equal(await available("2027-02-04"), 0);
    assert.equal(await available("2099-05-03"), 18);
    await sql(
      "reset role; set role authenticated; update bookings set cancelled=true",
    );
    assert.equal(await available("2027-02-04"), 20);
    const event = insert.replace("2027-02-04", "2099-05-02");
    await sql(event);
    assert.equal(await available("2099-05-02"), 0);
    await sql(event.replace("Morning", "Evening"));
    await sql("update bookings set cancelled=true where slot='Morning'");
    assert.equal(await available("2099-05-02"), 0);
    await sql("reset role; set role anon");
    await assert.rejects(
      sql(stay.replace(",13,", ",1,")),
      /row-level security/,
    );
    const allRooms = stay
      .replace("2099-05-03", "2099-05-02")
      .replace(",13,", ",20,");
    await sql(allRooms);
    await sql(
      "reset role;set role authenticated;update stays set status='confirmed' where status='requested'",
    );
    assert.equal(await available("2099-05-01"), 0);
    await assert.rejects(
      sql(event.replace("05-02", "05-01")),
      /check constraint/,
    );
    await sql("update bookings set day='2099-05-04' where not cancelled");
    assert.equal(await available("2099-05-02"), 20);
    assert.equal(await available("2099-05-04"), 0);
    await assert.rejects(
      sql(block.replace("05-04", "05-05").replace("05-02", "05-04")),
      /check constraint/,
    );
    await sql("update bookings set cancelled=true");
    assert.equal(await available("2099-05-04"), 20);
    await sql(
      "insert into blocked_dates(day,slot,status) values('2099-05-05','Full day','Maintenance')",
    );
    assert.equal(await available("2099-05-05"), 20);
    await sql("reset role");
    await sql(
      readFileSync("supabase/migrations/20261223160000_room_types.sql", "utf8"),
    );
    const request = (type: string, day: string) =>
      "insert into stays(arrival,departure,guest,phone,rooms,room_type) values ('2099-05-" +
      day +
      "','2099-05-09','Visitor','9000000000',2,'" +
      type +
      "')";
    await sql("set role anon");
    await assert.rejects(sql(stay), /permission denied/);
    await assert.rejects(
      sql("select night,remaining from room_nights"),
      /permission denied/,
    );
    await sql("reset role; set role authenticated");
    await assert.rejects(
      sql(request("Other", "07")),
      /Choose a Suite or Studio/,
    );
    await sql(request("Suite", "07"));
    await sql(request("Studio", "08"));
    await sql("reset role;set role authenticated");
    assert.deepEqual(
      (
        await db.query(
          "select room_type,rate,total::int from stays where status='requested' order by rate",
        )
      ).rows,
      [
        { room_type: "Studio", rate: 2000, total: 4000 },
        { room_type: "Suite", rate: 3000, total: 12000 },
      ],
    );
    await sql(
      "update stays set room_type='Studio',rate=1 where room_type='Suite'",
    );
    assert.equal(
      (
        await db.query<{ total: number }>(
          "select total::int from stays where arrival='2099-05-07'",
        )
      ).rows[0].total,
      8000,
    );
    assert.equal(
      (
        await db.query<{ rate: number }>(
          "select rate from stays where status='confirmed'",
        )
      ).rows[0].rate,
      1800,
    );
    await sql("update stays set status='confirmed' where status='requested'");
    assert.equal(await available("2099-05-08"), 16);
    await assert.rejects(
      sql(event.replace("05-02", "05-08")),
      /check constraint/,
    );
  } finally {
    await db.close();
  }
});
