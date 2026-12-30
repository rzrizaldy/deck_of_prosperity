import { page, login } from './page';

interface Env {
  DB: D1Database;
  LIMIT: { limit(options: { key: string }): Promise<{ success: boolean }> };
  /** Dashboard password: npx wrangler secret put DASHBOARD_KEY */
  DASHBOARD_KEY: string;
}

const ID = /^[0-9a-f-]{36}$/;
const HOSTS = /^https:\/\/(deck-of-(prosperity|capitalist)\.allrize\.tech|[\w-]+\.itch\.zone)$/;
const DAY = 86_400_000;
export const today = (now = Date.now()) => Math.floor((now + 7 * 3_600_000) / DAY);
const int = (value: unknown, max: number) => Math.min(max, Math.max(0, Math.floor(Number(value) || 0)));
const pick = <T extends string>(value: unknown, options: readonly T[], fallback: T) => options.find(o => o === value) ?? fallback;

async function collect(request: Request, env: Env) {
  if (!HOSTS.test(request.headers.get('origin') ?? '')) return new Response(null, { status: 403 });
  if (!(await env.LIMIT.limit({ key: request.headers.get('cf-connecting-ip') ?? '' })).success) return new Response(null, { status: 429 });
  const text = await request.text();
  if (text.length > 2000) return new Response(null, { status: 413 });
  let b: Record<string, unknown>;
  try { b = JSON.parse(text); } catch { return new Response(null, { status: 400 }); }
  if (!b || !ID.test(String(b.sid)) || !ID.test(String(b.pid))) return new Response(null, { status: 400 });
  const now = Date.now();
  const game = pick(b.game, ['prosperity', 'capitalist'], 'prosperity');
  const ref = typeof b.ref === 'string' && /^[\w.-]{1,80}$/.test(b.ref) ? b.ref : null;
  const country = (request as { cf?: { country?: string } }).cf?.country ?? null;
  // Every message carries running totals, so a lost or repeated one does no harm.
  const work = [env.DB.prepare(`INSERT INTO sessions (sid,pid,game,start,last,day,active,hands,lesson,shared,installed,touch,lang,country,ref)
    VALUES (?1,?2,?3,?4,?4,?5,?6,?7,?8,?9,?10,?11,?12,?13,?14)
    ON CONFLICT(sid) DO UPDATE SET last=?4, active=max(active,?6), hands=max(hands,?7), lesson=max(lesson,?8),
      shared=max(shared,?9), installed=max(installed,?10), lang=?12 WHERE pid=?2`)
    .bind(b.sid, b.pid, game, now, today(now), int(b.active, 86400), int(b.hands, 5000), b.lesson ? 1 : 0, b.shared ? 1 : 0,
      b.installed ? 1 : 0, b.touch ? 1 : 0, pick(b.lang, ['id', 'en'], 'id'), country, ref)];
  const r = b.run as Record<string, unknown> | undefined;
  if (r && ID.test(String(r.rid)) && int(r.hands, 1000) > 0) {
    work.push(env.DB.prepare(`INSERT INTO runs (rid,pid,game,start,last,day,mode,difficulty,companion,round,score,hands,outcome)
      VALUES (?1,?2,?3,?4,?4,?5,?6,?7,?8,?9,?10,?11,?12)
      ON CONFLICT(rid) DO UPDATE SET last=?4, round=max(round,?9), score=max(score,?10), hands=max(hands,?11),
        outcome=CASE WHEN outcome='playing' THEN ?12 ELSE outcome END WHERE pid=?2`)
      .bind(r.rid, b.pid, game, now, today(now), pick(r.mode, ['solo', 'challenge', 'duel'], 'solo'),
        pick(r.difficulty, ['casual', 'trader', 'tycoon'], 'trader'), pick(r.companion, ['abah', 'azah', 'gemoy', 'soloman'], 'azah'),
        int(r.round, 8), int(r.score, 1e9), int(r.hands, 1000), pick(r.outcome, ['playing', 'won', 'lost'], 'playing')));
  }
  await env.DB.batch(work);
  return new Response(null, { status: 204 });
}

async function report(url: URL, env: Env) {
  const game = pick(url.searchParams.get('game'), ['all', 'prosperity', 'capitalist'], 'all');
  const days = [7, 30, 90].find(d => d === Number(url.searchParams.get('days'))) ?? 30;
  const end = today(), from = end - days + 1;
  // ?1 = game, ?2 = first day shown, ?3 = today
  const run = (sql: string) => env.DB.prepare(sql).bind(game, from, end);
  const G = `(?1='all' OR game=?1)`, IN = `${G} AND day BETWEEN ?2 AND ?3`;
  const FIRST = `WITH d AS (SELECT DISTINCT pid, day FROM sessions WHERE ${G}), f AS (SELECT pid, min(day) first FROM d GROUP BY pid)`;
  const q = await env.DB.batch<Record<string, number | string | null>>([
    run(`SELECT count(*) visits, count(DISTINCT pid) people, count(DISTINCT CASE WHEN hands>0 THEN pid END) players,
      sum(active) active, sum(hands) hands, count(DISTINCT CASE WHEN lesson=1 THEN pid END) lesson,
      count(DISTINCT CASE WHEN shared=1 THEN pid END) shared, count(DISTINCT CASE WHEN installed=1 THEN pid END) installed,
      count(DISTINCT CASE WHEN touch=1 THEN pid END) touch FROM sessions WHERE ${IN}`),
    run(`SELECT count(*) runs, sum(outcome!='playing') finished, sum(outcome='won') won, max(CASE WHEN mode!='duel' THEN score END) best FROM runs WHERE ${IN}`),
    // Median time in the game, over visits where somebody actually played.
    run(`SELECT avg(active) median FROM (SELECT active, row_number() OVER (ORDER BY active) n, count(*) OVER () c FROM sessions
      WHERE ${IN} AND hands>0) WHERE n IN ((c+1)/2,(c+2)/2)`),
    env.DB.prepare(`SELECT count(DISTINCT pid) live FROM sessions WHERE (?1='all' OR game=?1) AND last>?2`).bind(game, Date.now() - 150_000),
    run(`${FIRST} SELECT d.day, count(*) people, sum(f.first=d.day) fresh FROM d JOIN f USING(pid) WHERE d.day BETWEEN ?2 AND ?3 GROUP BY d.day ORDER BY d.day`),
    run(`SELECT day, count(*) visits, sum(active) active FROM sessions WHERE ${IN} GROUP BY day ORDER BY day`),
    // Only players whose return day is already over count towards a rate.
    run(`${FIRST}, r(n) AS (VALUES (1),(3),(7),(14),(30)) SELECT r.n, sum(f.first+r.n<?3) base,
      sum(f.first+r.n<?3 AND EXISTS (SELECT 1 FROM d WHERE d.pid=f.pid AND d.day=f.first+r.n)) back
      FROM f, r WHERE f.first BETWEEN ?2 AND ?3 GROUP BY r.n ORDER BY r.n`),
    run(`SELECT CASE WHEN active<60 THEN 0 WHEN active<180 THEN 1 WHEN active<600 THEN 2 WHEN active<1200 THEN 3 ELSE 4 END k, count(*) n
      FROM sessions WHERE ${IN} GROUP BY k`),
    run(`SELECT round k, count(*) n FROM runs WHERE ${IN} AND mode!='duel' GROUP BY round`),
    run(`SELECT game, score, round, difficulty, companion, mode, outcome, last, substr(pid,1,4) who FROM runs WHERE ${IN} AND mode!='duel' ORDER BY score DESC LIMIT 10`),
    run(`SELECT 'companion' kind, companion name, count(*) n FROM runs WHERE ${IN} GROUP BY companion
      UNION ALL SELECT 'difficulty', difficulty, count(*) FROM runs WHERE ${IN} GROUP BY difficulty
      UNION ALL SELECT 'mode', mode, count(*) FROM runs WHERE ${IN} GROUP BY mode`),
    run(`SELECT * FROM (SELECT 'ref' kind, coalesce(ref,'langsung') name, count(*) n FROM sessions WHERE ${IN} GROUP BY 2 ORDER BY n DESC LIMIT 6)
      UNION ALL SELECT * FROM (SELECT 'country', coalesce(country,'?'), count(*) n FROM sessions WHERE ${IN} GROUP BY 2 ORDER BY n DESC LIMIT 6)`),
  ]);
  const [people, runs, session, live, byDay, daily, retention, lengths, rounds, top, splits, sources] = q.map(result => result.results);
  return Response.json({ game, days, from, end, ...people[0], ...runs[0], ...session[0], ...live[0], byDay, daily, retention, lengths, rounds, top, splits, sources },
    { headers: { 'cache-control': 'no-store' } });
}

async function same(a: string, b: string) {
  const digest = async (v: string) => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(v)));
  const [x, y] = [await digest(a), await digest(b)];
  return x.reduce((diff, byte, i) => diff | (byte ^ y[i]), 0) === 0;
}

const SAFE = { 'content-type': 'text/html;charset=utf-8', 'cache-control': 'no-store', 'referrer-policy': 'no-referrer', 'x-robots-tag': 'noindex',
  'x-frame-options': 'DENY', 'content-security-policy': "default-src 'self'; img-src 'self' data:; style-src 'unsafe-inline'; script-src 'unsafe-inline'; frame-ancestors 'none'" };

export default {
  async fetch(request: Request, env: Env) {
    const url = new URL(request.url);
    if (url.pathname === '/e') return request.method === 'POST' ? collect(request, env) : new Response(null, { status: 405 });
    if (!env.DASHBOARD_KEY) return new Response('DASHBOARD_KEY is not set', { status: 503 });
    if (url.pathname === '/login' && request.method === 'POST') {
      if (!(await env.LIMIT.limit({ key: 'login' + request.headers.get('cf-connecting-ip') })).success) return new Response('Coba lagi sebentar.', { status: 429 });
      const key = String((await request.formData()).get('key') ?? '').trim();
      if (!(await same(key, env.DASHBOARD_KEY))) return new Response(login(true), { status: 401, headers: SAFE });
      return new Response(null, { status: 303, headers: { location: '/', 'set-cookie': `key=${encodeURIComponent(key)}; Path=/; Max-Age=31536000; HttpOnly; Secure; SameSite=Strict` } });
    }
    const cookie = /(?:^|; )key=([^;]+)/.exec(request.headers.get('cookie') ?? '')?.[1];
    const inside = cookie ? await same(decodeURIComponent(cookie), env.DASHBOARD_KEY) : false;
    if (url.pathname === '/data') return inside ? report(url, env) : new Response(null, { status: 401 });
    if (url.pathname !== '/') return new Response('Not found', { status: 404 });
    return new Response(inside ? page() : login(false), { headers: SAFE });
  },
};
