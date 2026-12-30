// Loopback test double for the Auth, Storage and PostgREST HTTP boundaries.
// SQL policies and constraints are exercised separately against PostgreSQL.
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import demo from "../lib/demo.json";
import type { Site, Booking } from "../lib/model";
import { type Stay } from "../lib/stays";
const stays: Stay[] = [];
let site: Site = structuredClone(demo);
let bookings: Booking[] = [];
const user = {
  id: "23ad8f80-30c4-4814-aed4-976bc7045f58",
  email: "host@example.test",
  aud: "authenticated",
};
const token = "fixture-session";
let verifierIssued = false;
createServer(async (req, res) => {
  const url = new URL(req.url!, "http://127.0.0.1");
  const path = url.pathname;
  const chunks: Buffer[] = [];
  for await (const chunk of req) chunks.push(chunk);
  if (path.startsWith("/storage/v1/")) {
    res.setHeader("Access-Control-Allow-Origin", "http://127.0.0.1:3195");
    res.setHeader("Access-Control-Allow-Headers", "*");
    res.setHeader(
      "Access-Control-Allow-Methods",
      "GET,POST,PUT,DELETE,OPTIONS",
    );
    res.setHeader("Content-Type", "application/json");
    if (req.method === "OPTIONS") return res.end();
    if (req.method === "POST" && path.includes("/upload/sign/"))
      return res.end(
        JSON.stringify({
          url: path.replace("/storage/v1", "") + "?token=fixture",
        }),
      );
    if (req.method === "PUT" && url.searchParams.get("token") === "fixture")
      return res.end(JSON.stringify({ Key: "sample" }));
    if (path.includes("/info/"))
      return res.end(JSON.stringify({ size: 50, content_type: "image/webp" }));
    if (path.includes("/public/")) {
      res.setHeader("Content-Type", "image/webp");
      return res.end(readFileSync("public/demo/sign.webp"));
    }
    if (req.method === "DELETE") return res.end("[]");
    res.writeHead(404);
    return res.end("{}");
  }
  const raw = Buffer.concat(chunks).toString();
  const body = raw ? JSON.parse(raw) : {};
  const send = (v: unknown, status = 200) => {
    res.writeHead(status, { "Content-Type": "application/json" });
    res.end(JSON.stringify(v));
  };
  if (path === "/") return send({});
  if (path === "/auth/v1/recover") {
    verifierIssued = Boolean(
      body.email === user.email &&
      body.code_challenge &&
      url.searchParams.get("redirect_to") === "http://127.0.0.1:3195/admin",
    );
    return send({});
  }
  if (path === "/auth/v1/token")
    return (body.email === user.email && body.password === "test-password") ||
      (verifierIssued &&
        body.auth_code === "fixture-code" &&
        !!body.code_verifier)
      ? send({
          access_token: token,
          token_type: "bearer",
          expires_in: 3600,
          refresh_token: "fixture-refresh",
          user,
        })
      : send({ message: "Invalid login" }, 400);
  if (path === "/rest/v1/rpc/read_site")
    return req.headers.apikey === "sb_publishable_unavailable"
      ? send({ message: "Unavailable" }, 400)
      : send(site);
  if (req.headers.authorization !== "Bearer " + token)
    return send({ message: "Access denied" }, 401);
  if (
    path === "/auth/v1/user" &&
    req.method === "PUT" &&
    body.password !== "new-fixture-password"
  )
    return send({ message: "Bad password" }, 400);
  if (path === "/auth/v1/user") return send(user);
  if (path === "/rest/v1/room_nights") return send([]);
  if (path === "/rest/v1/stays") {
    if (req.method === "GET") return send(stays);
    const item = stays.find(
      (r) => r.id === url.searchParams.get("id")?.slice(3),
    );
    if (!item) return send({}, 404);
    return send(Object.assign(item, body));
  }
  if (path === "/auth/v1/logout") return send({});
  if (path === "/rest/v1/admin_roles") return send([{ user_id: user.id }]);
  if (path === "/rest/v1/blocked_dates") return send([]);
  if (path === "/rest/v1/media_assets") return send(site.media);
  if (path === "/rest/v1/rpc/publish_site") {
    site = body.payload;
    return send(++site.revision);
  }
  if (path === "/rest/v1/bookings") {
    if (req.method === "GET") return send(bookings);
    const id = url.searchParams.get("id")?.slice(3) || crypto.randomUUID();
    bookings = bookings.filter((row) => row.id !== id);
    if (!body.cancelled) bookings.push({ ...body, id });
    return send({ id });
  }
  send({ message: "Unexpected endpoint" }, 404);
}).listen(3196, "127.0.0.1");
