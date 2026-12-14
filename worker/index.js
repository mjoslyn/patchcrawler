// Patch Crawler server: the daily-run leaderboard under /api/. Everything else is static assets.
const CHARS = ['patcher', 'monk', 'kid', 'purist'];
const MAX_SCORE = 6000;

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });

const utcDay = offset => new Date(Date.now() + offset * 864e5).toISOString().slice(0, 10);
const validDay = d => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d);
// Accept today and yesterday (UTC), so a run that crosses midnight still counts for the day it started.
const openDay = d => d === utcDay(0) || d === utcDay(-1);
const cleanName = n => String(n || '').replace(/[^A-Za-z0-9 _.-]/g, '').trim().slice(0, 16);

async function top(env, day, pid) {
  const rows = (await env.DB.prepare(
    'SELECT name, score, char, floor, win FROM daily_scores WHERE day = ? ORDER BY score DESC, at ASC LIMIT 10'
  ).bind(day).all()).results;
  const total = (await env.DB.prepare('SELECT COUNT(*) AS n FROM daily_scores WHERE day = ?').bind(day).first()).n;
  let me = null;
  if (pid) {
    const mine = await env.DB.prepare('SELECT score, at FROM daily_scores WHERE day = ? AND pid = ?').bind(day, pid).first();
    if (mine) {
      const better = (await env.DB.prepare(
        'SELECT COUNT(*) AS n FROM daily_scores WHERE day = ? AND (score > ? OR (score = ? AND at < ?))'
      ).bind(day, mine.score, mine.score, mine.at).first()).n;
      me = { rank: better + 1, score: mine.score };
    }
  }
  return { day, total, top: rows, me };
}

async function submit(request, env) {
  let b;
  try { b = await request.json(); } catch { return json({ error: 'Bad JSON' }, 400); }
  const day = b.day, pid = String(b.pid || ''), name = cleanName(b.name);
  const score = Math.floor(Number(b.score)), floor = Math.floor(Number(b.floor));
  if (!validDay(day) || !openDay(day)) return json({ error: 'That daily run is closed' }, 400);
  if (!/^[a-z0-9]{12,40}$/.test(pid)) return json({ error: 'Bad player id' }, 400);
  if (!name) return json({ error: 'Pick a name' }, 400);
  if (!CHARS.includes(b.char)) return json({ error: 'Bad patcher' }, 400);
  if (!(score >= 0 && score <= MAX_SCORE) || !(floor >= 0 && floor <= 16)) return json({ error: 'Bad score' }, 400);
  await env.DB.prepare(
    `INSERT INTO daily_scores (day, pid, name, score, char, floor, win, at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT (day, pid) DO UPDATE SET
       name = excluded.name,
       score = MAX(daily_scores.score, excluded.score),
       char = CASE WHEN excluded.score > daily_scores.score THEN excluded.char ELSE daily_scores.char END,
       floor = CASE WHEN excluded.score > daily_scores.score THEN excluded.floor ELSE daily_scores.floor END,
       win = CASE WHEN excluded.score > daily_scores.score THEN excluded.win ELSE daily_scores.win END,
       at = CASE WHEN excluded.score > daily_scores.score THEN excluded.at ELSE daily_scores.at END`
  ).bind(day, pid, name, score, b.char, floor, b.win ? 1 : 0, Date.now()).run();
  return json(await top(env, day, pid));
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/api/daily') {
      try {
        if (request.method === 'POST') return await submit(request, env);
        if (request.method === 'GET') {
          const day = url.searchParams.get('day') || utcDay(0);
          if (!validDay(day)) return json({ error: 'Bad day' }, 400);
          return json(await top(env, day, url.searchParams.get('pid')));
        }
        return json({ error: 'Method not allowed' }, 405);
      } catch (e) {
        return json({ error: 'Server error' }, 500);
      }
    }
    if (url.pathname.startsWith('/api/')) return json({ error: 'Not found' }, 404);
    return env.ASSETS.fetch(request);
  }
};
