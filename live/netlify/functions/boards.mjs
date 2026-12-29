// Saves, returns and deletes boards.
// POST /api/boards -> {id,key}   GET /api/boards/:id -> board   DELETE /api/boards/:id (x-board-key)
import { getStore } from "@netlify/blobs";
import { randomBytes, createHash, timingSafeEqual } from "node:crypto";

export const config = {
  path: ["/api/boards", "/api/boards/:id"],
  rateLimit: { windowLimit: 60, windowSize: 60, aggregateBy: ["ip", "domain"] },
};

const MAX = 4_000_000, ITEMS = 40;
const YT = ["youtube.com", "youtu.be"];
// field -> longest text allowed; link -> sites allowed; file -> may hold a picture
const KINDS = {
  song: { title: 120, link: ["spotify.com", "apple.com", "soundcloud.com", "deezer.com", ...YT] },
  youtube: { title: 120, link: YT, need: ["link"] },
  meme: { top: 120, bottom: 120, pic: 20, link: ["instagram.com"], file: true },
  sticker: { pick: 40, need: ["pick"] },
  riddle: { q: 300, a: 120, need: ["q", "a"] },
  wyr: { a: 120, b: 120, need: ["a", "b"] },
  place: { where: 120, why: 120, file: true, need: ["where"] },
  food: { name: 120, city: 120, order: 120, file: true, need: ["name"] },
  movie: { title: 120, why: 120, link: YT, need: ["title"] },
  fact: { text: 300, need: ["text"] },
  quote: { q: 300, a: 120, need: ["q"] },
  note: { text: 300, by: 120, need: ["text"] },
};
const text = (v, n) => (typeof v === "string" ? v.trim().slice(0, n) : "");
const link = (v, hosts) => {
  if (typeof v !== "string" || !v.trim() || v.length > 1000) return "";
  try {
    const u = new URL(/^https?:\/\//i.test(v) ? v : "https://" + v);
    if (!/^https?:$/.test(u.protocol) || u.username) return "";
    if (!hosts.some((h) => u.hostname === h || u.hostname.endsWith("." + h))) return "";
    u.protocol = "https:";
    return u.href;
  } catch { return ""; }
};
const item = (raw) => {
  const kind = raw && Object.hasOwn(KINDS, raw.t) ? KINDS[raw.t] : null;
  if (!kind) return null;
  const out = { t: raw.t };
  for (const [k, rule] of Object.entries(kind)) {
    if (k === "need") continue;
    let v = "";
    if (k === "link") v = link(raw.link, rule);
    else if (k === "file") v = typeof raw.file === "string" && /^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(raw.file) ? raw.file : "";
    else v = text(raw[k], rule);
    if (v) out[k] = v;
  }
  return (kind.need || []).every((k) => out[k]) ? out : null;
};
// the sender's own calendar date, if it is within a day of the server's; otherwise the server's
const day = (v, now = new Date()) =>
  typeof v === "string" && /^\d{4}-\d\d-\d\d$/.test(v) && Math.abs(new Date(v + "T12:00:00Z") - now) < 129_600_000 ? v : now.toISOString().slice(0, 10);
const say = (body, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
const hash = (k) => createHash("sha256").update(k).digest("hex");

export default async (req, context) => {
  const store = getStore({ name: "boards", consistency: "strong" });
  const id = context.params?.id;

  if (!id && req.method === "POST") {
    if (!(req.headers.get("content-type") || "").includes("application/json")) return say({ error: "Send JSON." }, 415);
    const body = await req.text();
    if (body.length > MAX) return say({ error: "This board has too many pictures. Remove one and try again." }, 413);
    let b;
    try { b = JSON.parse(body); } catch { return say({ error: "That board could not be read." }, 400); }
    const items = (Array.isArray(b?.items) ? b.items : []).slice(0, ITEMS).map(item).filter(Boolean);
    if (!items.length) return say({ error: "Add something to the board first." }, 400);
    const newId = randomBytes(12).toString("base64url"), key = randomBytes(18).toString("base64url");
    await store.setJSON(newId, {
      key: hash(key), made: new Date().toISOString(),
      board: { msg: text(b.msg, 40), to: text(b.to, 24), from: text(b.from, 40), on: day(b.on), items },
    });
    return say({ id: newId, key }, 201);
  }

  if (!id || !/^[A-Za-z0-9_-]{16}$/.test(id)) return say({ error: "No board here." }, 404);
  if (req.method === "GET") {
    const saved = await store.get(id, { type: "json" });
    return saved ? say({ on: saved.made?.slice(0, 10), ...saved.board }) : say({ error: "No board here." }, 404);
  }
  if (req.method === "DELETE") {
    const saved = await store.get(id, { type: "json" });
    if (!saved) return say({ error: "No board here." }, 404);
    const given = Buffer.from(hash(req.headers.get("x-board-key") || "")), real = Buffer.from(saved.key);
    if (!timingSafeEqual(given, real)) return say({ error: "Only the person who made this board can delete it." }, 403);
    await store.delete(id);
    return say({ deleted: true });
  }
  return say({ error: "Not allowed." }, 405);
};
