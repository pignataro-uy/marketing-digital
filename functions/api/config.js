/**
 * Cloudflare Pages Function: /api/config
 *
 * Bindings needed (configure in Cloudflare Pages dashboard):
 *   KV namespace  → binding name: CONFIG
 *   Environment variable → ADMIN_PASSWORD  (set in Pages > Settings > Environment variables)
 *
 * GET  /api/config        → returns current module state (public)
 * POST /api/config        → updates module state (requires Authorization: Bearer <ADMIN_PASSWORD>)
 */

const DEFAULT_CONFIG = {
  '1':'available','2':'available','3':'active-now',
  '4':'locked','5':'locked','6':'locked','7':'locked',
  '8':'locked','9':'locked','10':'locked','11':'locked','12':'locked','13':'locked',
};

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

export async function onRequest({ request, env }) {
  // Preflight
  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: CORS });
  }

  if (request.method === 'GET') {
    let config = DEFAULT_CONFIG;
    try {
      const stored = await env.CONFIG.get('modules', { type: 'json' });
      if (stored) config = stored;
    } catch { /* KV not configured yet — return defaults */ }

    return Response.json(config, { headers: CORS });
  }

  if (request.method === 'POST') {
    // Verify password
    const auth = request.headers.get('Authorization') || '';
    const token = auth.replace(/^Bearer\s+/i, '');
    const expected = env.ADMIN_PASSWORD || '';

    if (!expected || token !== expected) {
      return new Response('Unauthorized', { status: 401, headers: CORS });
    }

    let body;
    try { body = await request.json(); }
    catch { return new Response('Bad Request', { status: 400, headers: CORS }); }

    // Validate — only known module ids, only known states
    const VALID_IDS = new Set(['1','2','3','4','5','6','7','8','9','10','11','12','13']);
    const VALID_STATES = new Set(['locked','available','active-now']);
    const sanitized = {};
    for (const [k, v] of Object.entries(body)) {
      if (VALID_IDS.has(k) && VALID_STATES.has(v)) sanitized[k] = v;
    }

    try {
      await env.CONFIG.put('modules', JSON.stringify(sanitized));
    } catch {
      return new Response('KV write failed', { status: 500, headers: CORS });
    }

    return Response.json({ ok: true, updatedAt: new Date().toISOString() }, { headers: CORS });
  }

  return new Response('Method Not Allowed', { status: 405, headers: CORS });
}
