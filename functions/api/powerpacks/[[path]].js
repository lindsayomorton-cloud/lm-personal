// Morton Power Packs storage: one KV entry per family member.
// Needs, in the Cloudflare Pages project settings:
//   KV namespace binding  POWERPACKS
//   Secret variable       POWERPACKS_CODE  (the family passcode)
const MEMBERS = ['case', 'lindsay', 'van', 'dean'];
const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });

function sameCode(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

export async function onRequest({ request, env, params }) {
  if (!env.POWERPACKS || !env.POWERPACKS_CODE) return json({ error: 'storage not set up' }, 503);
  if (!sameCode(request.headers.get('x-family-code') || '', env.POWERPACKS_CODE)) return json({ error: 'passcode' }, 401);
  const path = params.path || [];
  if (path[0] !== 'family') return json({ error: 'not found' }, 404);

  if (request.method === 'GET' && path.length === 1) {
    const out = {};
    for (const k of MEMBERS) {
      const v = await env.POWERPACKS.get('family:' + k, 'json');
      if (v) out[k] = v;
    }
    return json(out);
  }
  if (request.method === 'PUT' && path.length === 2 && MEMBERS.includes(path[1])) {
    const body = await request.text();
    if (body.length > 100000) return json({ error: 'too big' }, 413);
    let data;
    try { data = JSON.parse(body); } catch (e) { return json({ error: 'bad json' }, 400); }
    if (!data || typeof data !== 'object' || Array.isArray(data)) return json({ error: 'bad data' }, 400);
    await env.POWERPACKS.put('family:' + path[1], JSON.stringify(data));
    return json({ ok: true });
  }
  return json({ error: 'bad request' }, 400);
}
