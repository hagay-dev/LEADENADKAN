import { dbReady } from "./_store.js";
// Open /api/health in the browser to see what is still missing in the Vercel setup.
export default function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  res.status(200).json({ api: "ok", database: dbReady() ? "connected" : "NOT connected – add Upstash for Redis in Storage, then Redeploy", password: process.env.TEAM_PASSWORD ? "set" : "not set" });
}
