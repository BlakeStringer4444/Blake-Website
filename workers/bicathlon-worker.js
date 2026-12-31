/**
 * Bi-cathlon bracket — Cloudflare Worker (tournament store)
 *
 * Backs /tools/bicathlon/ so a bracket follows its link across devices and
 * several phones can score the same tournament.
 *
 * This uses D1 rather than KV like the other Workers. KV can serve an old copy
 * for up to a minute, which is fine for a to-do list but would let two phones
 * overwrite each other's scores. D1 always returns the latest version.
 *
 * Each tournament has a random 12-character code, carried in the page link.
 * Anyone with that link can read AND edit that tournament; nobody can list
 * tournaments or guess a code. Contents are first names and scores.
 *
 * ── One-time setup ─────────────────────────────────────────────────────────
 *   1. Cloudflare dashboard → Storage & Databases → D1 → Create a database,
 *      named "bicathlon". Leave it empty; this Worker makes its own table.
 *   2. Workers & Pages → Create → Worker. Name it "bicathlon".
 *      Paste this file in as the Worker code and Deploy.
 *   3. That Worker → Settings → Bindings → Add → D1 database:
 *        Variable name = DB    D1 database = bicathlon
 *   4. Deploy again so the binding takes effect, then check the Worker URL
 *      matches API in tools/bicathlon/index.html, which expects
 *      https://bicathlon.blakestringer.workers.dev
 *
 * Routes:
 *   GET /             → { ok:true } once the database is connected
 *   GET /t/CODE?v=N   → { v, data }, or { v, same:true } if N is current
 *   PUT /t/CODE       { v, data } → { v }, or 409 { v, data } if someone else
 *                     saved first (the page merges and tries again)
 */

const ALLOWED_ORIGINS = [
  'https://www.blakestringer.com',
  'https://blakestringer.com',
];
const MAX_BYTES = 10000;         // a full bracket is about 1 KB
const MAX_TOURNAMENTS = 5000;    // stops a stranger filling the database

let tableReady = false;

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin') || '';
    const CORS = {
      'Access-Control-Allow-Origin': ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0],
      'Access-Control-Allow-Methods': 'GET, PUT, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Access-Control-Max-Age': '86400',
      'Vary': 'Origin',
    };
    const json = (obj, status = 200) => new Response(JSON.stringify(obj), {
      status,
      headers: { ...CORS, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
    });

    if (request.method === 'OPTIONS') return new Response(null, { headers: CORS });
    if (!env.DB) return json({ error: 'Database not bound. Bind DB in Worker settings.' }, 500);

    try {
      if (!tableReady) {
        await env.DB.prepare('CREATE TABLE IF NOT EXISTS tournaments (code TEXT PRIMARY KEY, v INTEGER NOT NULL, data TEXT NOT NULL, updated TEXT NOT NULL)').run();
        tableReady = true;
      }

      const url = new URL(request.url);
      if (url.pathname === '/') return json({ ok: true });
      const match = url.pathname.match(/^\/t\/([a-z2-9]{12})$/);
      if (!match) return json({ error: 'Not found.' }, 404);
      const code = match[1];
      const read = () => env.DB.prepare('SELECT v, data FROM tournaments WHERE code = ?').bind(code).first();

      if (request.method === 'GET') {
        const row = await read();
        if (!row) return json({ error: 'No tournament with that code.' }, 404);
        if (Number(url.searchParams.get('v')) === row.v) return json({ v: row.v, same: true });
        return json({ v: row.v, data: JSON.parse(row.data) });
      }

      if (request.method === 'PUT') {
        const body = await request.text();
        if (body.length > MAX_BYTES) return json({ error: 'Too large.' }, 413);
        let input;
        try { input = JSON.parse(body); } catch { return json({ error: 'Body is not valid JSON.' }, 400); }
        const data = clean(input && input.data);
        if (!data || !Number.isInteger(input.v) || input.v < 0) return json({ error: 'Not a valid tournament.' }, 400);

        const text = JSON.stringify(data);
        const now = new Date().toISOString();
        let result;
        if (input.v === 0) {
          const { n } = await env.DB.prepare('SELECT COUNT(*) AS n FROM tournaments').first();
          if (n >= MAX_TOURNAMENTS) return json({ error: 'Storage is full.' }, 507);
          result = await env.DB.prepare('INSERT INTO tournaments (code, v, data, updated) VALUES (?, 1, ?, ?) ON CONFLICT(code) DO NOTHING').bind(code, text, now).run();
        } else {
          // Only succeeds if nobody has saved since this device last read
          result = await env.DB.prepare('UPDATE tournaments SET v = v + 1, data = ?, updated = ? WHERE code = ? AND v = ?').bind(text, now, code, input.v).run();
        }
        if (result.meta.changes) return json({ v: input.v + 1 });
        const row = await read();
        if (!row) return json({ error: 'No tournament with that code.' }, 404);
        return json({ v: row.v, data: JSON.parse(row.data) }, 409);
      }

      return json({ error: 'Method not allowed.' }, 405);
    } catch (e) {
      console.error(e);
      return json({ error: 'Storage error.' }, 500);
    }
  },
};

/* Rebuild the tournament from known fields only, or return null */
function clean(d) {
  const text = (x, max) => typeof x === 'string' && x.length <= max;
  const whole = (x, max) => Number.isInteger(x) && x >= 0 && x <= max;
  const scores = (x, max) => Array.isArray(x) && x.length === 2 && x.every(s => s === null || whole(s, max));
  if (!d || !text(d.title, 60) || !Array.isArray(d.names) || d.names.length !== 6 || !d.names.every(n => text(n, 18))) return null;
  if (!d.res || typeof d.res !== 'object') return null;
  const res = {};
  for (const [n, r] of Object.entries(d.res)) {
    if (!/^([1-9]|1[01])$/.test(n) || !r) return null;
    if (!Array.isArray(r.p) || r.p.length !== 2 || !r.p.every(p => whole(p, 5))) return null;
    if (!scores(r.t, 16) || !scores(r.b, 8)) return null;
    res[n] = { p: r.p, t: r.t, b: r.b };
    if (whole(r.d, 5)) res[n].d = r.d;
  }
  return { title: d.title, names: d.names, res };
}
