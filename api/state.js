import { authed, readState, putLeads, delLead, putTeam, fail } from "./_store.js";

// GET  /api/state                 → { leads, team, rev }
// POST /api/state {leads:[...]}   → upsert one or many leads
// POST /api/state {team:[...]}    → replace the handler list
// DELETE /api/state?id=L001       → delete a lead
export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (!authed(req, res)) return;
  try {
    if (req.method === "GET") return res.status(200).json(await readState());
    if (req.method === "POST") {
      const b = typeof req.body === "string" ? JSON.parse(req.body || "{}") : (req.body || {});
      if (Array.isArray(b.team)) { await putTeam(b.team); return res.status(200).json({ ok: true }); }
      if (Array.isArray(b.leads)) return res.status(200).json({ ok: true, saved: await putLeads(b.leads.slice(0, 2000)) });
      return res.status(400).json({ error: "bad body" });
    }
    if (req.method === "DELETE") { await delLead(req.query.id); return res.status(200).json({ ok: true }); }
    res.status(405).json({ error: "method" });
  } catch (e) { fail(res, e); }
}
