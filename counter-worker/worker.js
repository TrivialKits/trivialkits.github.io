// TrivialKits counter. Cloudflare Worker + D1.
// Stores five numbers: files, saved (bytes), pdf, image, tasks. Nothing else.
// "tasks" is one completed action (a download, copy or export). Every valid /count adds 1.

const ALLOWED_ORIGINS = ['https://trivialkits.github.io'];
// File tools report sizes and count toward files, saved and their own total.
// Task tools (no files, no sizes) only add to tasks.
const TOOLS = {
  'pdf-merge': 'pdf', 'pdf-compress': 'pdf', 'image-compress': 'image',
  'qr': 'task', 'timezone': 'task', 'text-compare': 'task',
};
const MAX_FILES = 200;               // per request
const MAX_BYTES = 5 * 1024 ** 3;     // per request, before size

function cors(origin) {
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Vary': 'Origin',
  };
}

function json(body, status, origin, extra) {
  return new Response(JSON.stringify(body), {
    status: status || 200,
    headers: Object.assign({ 'Content-Type': 'application/json' }, cors(origin), extra || {}),
  });
}

async function totals(db) {
  const { results } = await db.prepare('SELECT name, value FROM counters').all();
  const out = { files: 0, saved: 0, pdf: 0, image: 0, tasks: 0 };
  for (const r of results) if (r.name in out) out[r.name] = r.value;
  return out;
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin') || '';
    if (!ALLOWED_ORIGINS.includes(origin)) {
      return new Response('Not allowed', { status: 403 });
    }
    const url = new URL(request.url);

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: cors(origin) });
    }

    if (request.method === 'GET' && url.pathname === '/stats') {
      return json(await totals(env.DB), 200, origin, { 'Cache-Control': 'public, max-age=60' });
    }

    if (request.method === 'POST' && url.pathname === '/count') {
      let body;
      try { body = JSON.parse(await request.text()); } catch (e) { return json({ error: 'bad json' }, 400, origin); }

      const kind = TOOLS[body.tool];
      if (!kind) return json({ error: 'bad input' }, 400, origin);

      // Creates the row on first use, so no separate migration is needed.
      const bump = (name, n) => env.DB
        .prepare('INSERT INTO counters (name, value) VALUES (?, ?) ON CONFLICT(name) DO UPDATE SET value = value + excluded.value')
        .bind(name, n);

      if (kind === 'task') {
        await env.DB.batch([bump('tasks', 1)]);
      } else {
        const files = body.files, before = body.before, after = body.after;
        const ok = Number.isInteger(files) && files >= 1 && files <= MAX_FILES
          && Number.isFinite(before) && before >= 0 && before <= MAX_BYTES
          && Number.isFinite(after) && after >= 0 && after <= MAX_BYTES;
        if (!ok) return json({ error: 'bad input' }, 400, origin);
        const saved = Math.max(0, Math.round(before - after));
        await env.DB.batch([bump('files', files), bump('saved', saved), bump(kind, files), bump('tasks', 1)]);
      }
      return json(await totals(env.DB), 200, origin);
    }

    return json({ error: 'not found' }, 404, origin);
  },
};
