/**
 * Bi-cathlon bracket — Cloudflare Worker (tournament store)
 *
 * Backs /tools/bicathlon so a bracket follows its link across devices and
 * several phones can score the same tournament.
 *
 * Each tournament has a random 12-character code, carried in the page link.
 * Anyone with that link can read AND edit that tournament. There is no route
 * that lists tournaments. Contents are first names and scores.
 *
 * KV can return an old copy for up to a minute and has no locking, so two
 * phones saving together could wipe each other's scores. To avoid that, every
 * field is stored as [value, timestamp] and the newest timestamp wins, both
 * here and in the page. If a save is lost, the phone that made it notices and
 * sends it again.
 *
 * ── Setup ──────────────────────────────────────────────────────────────────
 *   Worker "bicathlon", with a KV namespace binding:
 *     Variable name = BICATHLON_KV    KV namespace = bicathlon
 *   The page expects https://bicathlon.blakestringer.workers.dev
 *
 * Routes:
 *   GET /        → { ok:true } when KV is connected
 *   GET /t/CODE  → { field: [value, timestamp], … }, {} if nothing is saved
 *   PUT /t/CODE  → merges the fields sent and returns the merged result
 *
 * Fields: title, n0–n5 (names), and for match M: M.p (who is playing),
 * M.t0 M.t1 (table tennis), M.b0 M.b1 (pool), M.d (who the players chose).
 */

const ALLOWED_ORIGINS = [
  'https://www.blakestringer.com',
  'https://blakestringer.com',
];
const MAX_BYTES = 10000;

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin') || '';
    const allowed = ALLOWED_ORIGINS.includes(origin);
    const headers = {
      'Access-Control-Allow-Origin': allowed ? origin : ALLOWED_ORIGINS[0],
      'Access-Control-Allow-Methods': 'GET, PUT, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Access-Control-Max-Age': '86400',
      'Vary': 'Origin',
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
    };
    const json = (obj, status = 200) => new Response(JSON.stringify(obj), { status, headers });

    if (request.method === 'OPTIONS') return new Response(null, { headers });
    if (!env.BICATHLON_KV) return json({ error: 'KV not bound. Bind BICATHLON_KV in Worker settings.' }, 500);

    const path = new URL(request.url).pathname;
    if (path === '/') return json({ ok: true });
    const code = (path.match(/^\/t\/([a-z2-7]{12})$/) || [])[1];
    if (!code) return json({ error: 'Not found.' }, 404);

    try {
      const load = async () => (await env.BICATHLON_KV.get(code, { type: 'json', cacheTtl: 30 })) || {};
      if (request.method === 'GET') return json(await load());
      if (request.method !== 'PUT') return json({ error: 'Method not allowed.' }, 405);
      if (!allowed) return json({ error: 'Not allowed.' }, 403);

      const body = await request.text();
      if (body.length > MAX_BYTES) return json({ error: 'Too large.' }, 413);
      let sent;
      try { sent = JSON.parse(body); } catch { return json({ error: 'Body is not valid JSON.' }, 400); }
      if (!sent || typeof sent !== 'object' || !Object.entries(sent).every(validField)) return json({ error: 'Not a valid tournament.' }, 400);

      const saved = await load();
      let changed = false;
      for (const [key, field] of Object.entries(sent)) {
        if (newer(field, saved[key])) { saved[key] = field; changed = true; }
      }
      if (changed) await env.BICATHLON_KV.put(code, JSON.stringify(saved));
      return json(saved);
    } catch (e) {
      console.error(e);
      return json({ error: 'Storage error.' }, 500);
    }
  },
};

/* Same rule as the page: latest wins, and an exact tie is settled by value */
function newer(a, b) {
  return !b || a[1] > b[1] || (a[1] === b[1] && JSON.stringify(a[0]) > JSON.stringify(b[0]));
}

function validField([key, field]) {
  if (!Array.isArray(field) || field.length !== 2) return false;
  const [x, at] = field;
  // Refuse far-future times, which could never be overwritten
  if (!Number.isInteger(at) || at < 0 || at > Date.now() + 864e5) return false;
  if (key === 'title') return typeof x === 'string' && x.length <= 60;
  if (/^n[0-5]$/.test(key)) return typeof x === 'string' && x.length <= 18;
  const kind = (key.match(/^(?:[1-9]|1[01])\.(p|t|b|d)(?:(?<=[tb])[01])?$/) || [])[1];
  if (!kind) return false;
  if (x === null) return true;
  if (kind === 'p') return typeof x === 'string' && /^[0-5],[0-5]$/.test(x);
  return Number.isInteger(x) && x >= 0 && x <= { t: 16, b: 8, d: 5 }[kind];
}
