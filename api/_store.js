// Shared storage for the lead system: Upstash Redis over its REST API (no npm packages needed).
// On Vercel: Storage → Marketplace → "Upstash for Redis" → connect to this project.
// That sets KV_REST_API_URL + KV_REST_API_TOKEN (or UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN).
import { readFileSync } from "node:fs";

const URL_ = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
const K = { leads: "nn:leads", team: "nn:team", seeded: "nn:seeded", rev: "nn:rev" };

export async function redis(...cmd) {
  if (!URL_ || !TOKEN) throw Object.assign(new Error("Database is not connected (missing Upstash/KV env vars)"), { status: 503 });
  const r = await fetch(URL_, { method: "POST", headers: { Authorization: `Bearer ${TOKEN}`, "Content-Type": "application/json" }, body: JSON.stringify(cmd) });
  const j = await r.json();
  if (!r.ok || j.error) throw new Error(j.error || "Redis error " + r.status);
  return j.result;
}

async function seedOnce() {
  if (await redis("GET", K.seeded)) return;
  const seed = loadSeed();
  if (seed.leads.length) await redis("HSET", K.leads, ...seed.leads.flatMap(l => [l.id, JSON.stringify(l)]));
  if (seed.team.length && !(await redis("GET", K.team))) await redis("SET", K.team, JSON.stringify(seed.team));
  await redis("SET", K.seeded, "1");
}

function loadSeed() { try { return JSON.parse(readFileSync(new URL("./_seed.json", import.meta.url), "utf8")); } catch (e) { return { leads: [], team: [] }; } }
export const dbReady = () => !!(URL_ && TOKEN);
export async function readState() {
  // No database connected yet: still show the saved leads (read-only) instead of an empty system.
  if (!dbReady()) { const s = loadSeed(); return { leads: s.leads, team: s.team, rev: 0, readonly: true }; }
  await seedOnce();
  const [flat, team, rev] = await Promise.all([redis("HGETALL", K.leads), redis("GET", K.team), redis("GET", K.rev)]);
  const leads = [];
  for (let i = 0; i < (flat || []).length; i += 2) { try { leads.push(JSON.parse(flat[i + 1])); } catch (e) {} }
  return { leads, team: team ? JSON.parse(team) : [], rev: Number(rev || 0) };
}
const bump = () => redis("INCR", K.rev);
const clean = l => {
  const o = {};
  for (const k of ["id", "name", "company", "role", "phone", "email", "conf", "owner", "interest", "potential", "status", "followup", "notes", "next"]) o[k] = String(l[k] ?? "").slice(0, 4000);
  o.urgent = !!l.urgent; o.created = Number(l.created) || Date.now(); o.updated = Number(l.updated) || Date.now();
  return o;
};
export async function putLeads(list) {
  const rows = list.filter(l => l && typeof l.id === "string" && /^[\w-]{1,80}$/.test(l.id)).map(clean);
  if (rows.length) await redis("HSET", K.leads, ...rows.flatMap(l => [l.id, JSON.stringify(l)]));
  await bump(); return rows.length;
}
export async function delLead(id) { await redis("HDEL", K.leads, String(id)); await bump(); }
export async function putTeam(names) { await redis("SET", K.team, JSON.stringify(names.map(String).map(s => s.slice(0, 80)).slice(0, 100))); await bump(); }

// Simple team password: set TEAM_PASSWORD in Vercel → Settings → Environment Variables.
export function authed(req, res) {
  const need = process.env.TEAM_PASSWORD;
  if (!need) return true;
  if (req.headers["x-team-key"] === need) return true;
  res.status(401).json({ error: "unauthorized" }); return false;
}
export function fail(res, e) { res.status(e.status || 500).json({ error: String(e.message || e) }); }
