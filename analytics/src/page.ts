const style = `
@font-face{font-family:Manrope;src:url(/manrope.woff2) format("woff2");font-weight:200 800;font-display:swap}
@font-face{font-family:"DM Mono";src:url(/dm-mono.woff2) format("woff2");font-display:swap}
:root{color-scheme:dark;--bg:#070a14;--card:#11172a;--ink:#f7f0e2;--soft:#a9a7b4;--dim:#77768a;--line:#262d45;--gold:#f5cd6f;--a:#d28e05;--b:#e24d8b}
*{box-sizing:border-box}html{background:var(--bg)}body{margin:0;color:var(--ink);font:500 15px/1.5 Manrope,system-ui,sans-serif;-webkit-font-smoothing:antialiased}
p{margin:0;color:var(--soft);font-size:14px}h2{font-size:21px;line-height:1.2;letter-spacing:-.02em;font-weight:650;margin:0 0 4px}
.wrap{max-width:1160px;margin:auto;padding:0 24px}
nav{display:flex;align-items:center;gap:11px;height:76px;font-weight:700;font-size:17px;letter-spacing:-.02em}nav img{width:32px;height:32px;border-radius:9px}
.live{margin-left:auto;display:flex;align-items:center;gap:9px;background:#ffffff12;border-radius:99px;padding:9px 16px;font-size:14px;font-weight:600;letter-spacing:0}
.live i{width:8px;height:8px;border-radius:9px;background:#77768a}.live.on i{background:#4ade80;box-shadow:0 0 0 4px #4ade8030}
.hero{position:relative;overflow:hidden;background:radial-gradient(60% 46% at 8% 100%,#c2304f 0,#c2304f00 100%),radial-gradient(56% 50% at 96% 100%,#e2a42f 0,#e2a42f00 100%),radial-gradient(70% 40% at 52% 100%,#8b2f7d 0,#8b2f7d00 100%),linear-gradient(#070a14,#0c1023)}
.hero .wrap{position:relative;z-index:1;min-height:660px}.when{padding-top:44px;font-size:16px;color:var(--soft)}
h1{margin:22px 0 0;max-width:1060px;font-size:clamp(33px,5.6vw,68px);line-height:1.17;letter-spacing:-.045em;font-weight:600;color:#8d8a98;text-wrap:pretty}
h1 b{font-weight:600;color:var(--ink);white-space:nowrap}h1 img{height:.82em;width:.82em;border-radius:24%;vertical-align:-.1em;margin-right:.14em;box-shadow:0 0 0 .035em #fff,0 6px 16px #0008;transform:rotate(-5deg)}
.pick{position:relative;display:inline-block;background:#ffffff17;border-radius:99px;padding:0 .8em 0 .34em;color:var(--gold);white-space:nowrap;line-height:1.14}
.pick:after{content:"";position:absolute;right:.36em;top:.42em;width:.2em;height:.2em;border:solid currentColor;border-width:0 .055em .055em 0;transform:rotate(45deg)}
.pick select{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer;font-size:16px}.pick:focus-within{outline:3px solid var(--gold);outline-offset:2px}.pick:hover{background:#ffffff24}
.note{max-width:440px;margin-top:30px;font-size:16px;color:#c9c5cf}.note b{color:var(--ink)}
.city{position:absolute;inset:auto 0 0;height:200px;width:100%;display:block;margin:0}
.main{padding-top:28px;padding-bottom:70px}.tiles{display:grid;grid-template-columns:repeat(4,1fr);gap:14px;margin-bottom:14px}
.card{background:var(--card);border-radius:28px;padding:24px 26px;min-width:0;box-shadow:0 1px 0 #ffffff0d inset}
.tiles strong{display:block;font-size:34px;letter-spacing:-.04em;line-height:1.15;margin:6px 0 4px;font-weight:650}
.grid{display:grid;grid-template-columns:1fr 1fr;gap:14px}.wide{grid-column:1/-1}
svg.chart{display:block;width:100%;height:auto;margin-top:16px;overflow:visible}svg text{fill:var(--soft);font:500 12px Manrope,sans-serif}svg .v{fill:var(--ink);font-weight:700}
.key{display:flex;gap:18px;font-size:14px;margin-top:12px}.key i{display:inline-block;width:11px;height:11px;border-radius:4px;margin-right:8px}
table{width:100%;border-collapse:collapse;font-size:14px;margin-top:12px}th{text-align:left;color:var(--dim);font:400 12px "DM Mono",monospace;letter-spacing:.02em}td,th{padding:11px 14px 11px 0;border-bottom:1px solid var(--line);white-space:nowrap}tr:last-child td{border:0}td:first-child{font-weight:700;font-variant-numeric:tabular-nums}.n{text-align:right;font-variant-numeric:tabular-nums}.scroll{overflow-x:auto}
summary{cursor:pointer;color:var(--soft);font-size:14px;margin-top:14px;min-height:32px}summary:focus-visible{outline:2px solid var(--gold);border-radius:6px}
#tip{position:fixed;pointer-events:none;background:#f7f0e2;color:#14172a;padding:9px 13px;border-radius:14px;font-size:13px;font-weight:600;white-space:pre;z-index:9;display:none;box-shadow:0 8px 24px #0008}
.hit{fill:transparent}.hit:hover,.hit:focus{fill:#fff;fill-opacity:.06;outline:none}
form.card{max-width:400px;margin:0 auto}.login{min-height:100vh;display:grid;align-items:center;padding:24px}.login img{width:72px;height:72px;border-radius:20px;margin-bottom:18px}
input{width:100%;font:inherit;font-size:16px;padding:14px 18px;margin:18px 0 12px;border:0;border-radius:99px;background:#ffffff12;color:inherit}button{width:100%;font:inherit;font-weight:700;font-size:16px;padding:14px;border:0;border-radius:99px;background:var(--gold);color:#14172a;cursor:pointer}
input:focus-visible,button:focus-visible{outline:3px solid var(--gold);outline-offset:2px}
@media (max-width:760px){.wrap{padding-left:18px;padding-right:18px}.tiles{grid-template-columns:1fr 1fr;gap:10px}.grid{grid-template-columns:1fr;gap:10px}.wide{grid-column:auto}.card{border-radius:22px;padding:18px}.tiles strong{font-size:27px}.hero .wrap{min-height:600px}.when{padding-top:20px}.city{height:150px}}`;

const head = (title: string) => `<!doctype html><html lang="id"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title><link rel="icon" href="/capitalist.png"><meta name="theme-color" content="#070a14"><style>${style}</style>`;

export const login = (wrong: boolean) => `${head('Statistik Deck')}<body class="hero"><div class="login"><form class="card" method="post" action="/login">
<img src="/capitalist.png" alt=""><h2>Mau intip kas?</h2><p>Masukkan kata sandi dashboard.</p><input name="key" type="password" autocomplete="current-password" required autofocus aria-label="Kata sandi" placeholder="Kata sandi">
<button>Masuk</button>${wrong ? '<p role="alert" style="margin-top:14px">Kata sandi salah.</p>' : ''}</form></div></body>`;

function client() {
  const $ = (id: string) => document.getElementById(id)!;
  const esc = (v: unknown) => String(v).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
  const num = (v: number) => Math.round(v || 0).toLocaleString('id-ID');
  const pct = (a: number, b: number) => b ? Math.round(a / b * 100) + '%' : '–';
  const time = (s: number) => s >= 3600 ? `${Math.floor(s / 3600)} j ${Math.round(s % 3600 / 60)} m` : s >= 60 ? `${Math.floor(s / 60)} m ${Math.round(s % 60)} d` : `${Math.round(s || 0)} d`;
  const date = (day: number) => new Date(day * 864e5).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', timeZone: 'UTC' });
  const NAMES: Record<string, string> = { abah: 'Abah', azah: 'Azah', gemoy: 'AntekAsync', soloman: 'Soloman', casual: 'Santai', trader: 'Pasar', tycoon: 'Kelas Berat',
    solo: 'Main sendiri', challenge: 'Tantangan', duel: 'Duel cepat', prosperity: 'Prosperity', capitalist: 'Capitalist', won: 'Menang', lost: 'Kalah', playing: 'Belum selesai' };
  const name = (v: unknown) => esc(NAMES[String(v)] ?? v);
  const state = { game: 'all', days: 30 };
  let changed = true;
  type Row = Record<string, number>;
  const table = (heads: string[], rows: (string | number)[][]) => `<div class="scroll"><table><tr>${heads.map((h, i) => `<th class="${i ? 'n' : ''}">${h}</th>`).join('')}</tr>${rows.map(r =>
    `<tr>${r.map((c, i) => `<td class="${i ? 'n' : ''}">${c}</td>`).join('')}</tr>`).join('')}</table></div>`;
  const hidden = (t: string) => `<details><summary>Lihat tabel</summary>${t}</details>`;
  const top = (v: number) => { const p = 10 ** Math.floor(Math.log10(Math.max(1, v))); return Math.max(4, [1, 2, 4, 5, 10].map(m => m * p).find(m => m >= v)!); };

  /** Stacked columns per day. */
  function columns(days: number[], series: { color: string; label: string; at: (d: number) => number }[], show: (v: number) => string, scale = 1) {
    const W = Math.max(320, Math.min(1000, $('daily').clientWidth || 640)), H = 190, L = 34, B = 20, step = (W - L) / days.length, w = Math.min(24, step * .72);
    const totals = days.map(d => series.reduce((s, x) => s + x.at(d), 0)), max = top(Math.max(...totals) / scale) * scale;
    const y = (v: number) => (H - B) - v / max * (H - B - 14);
    let out = '';
    for (const t of [0, .5, 1]) out += `<line x1="${L}" x2="${W}" y1="${y(max * t)}" y2="${y(max * t)}" stroke="var(--line)"/><text x="${L - 6}" y="${y(max * t) + 4}" text-anchor="end">${num(max * t / scale)}</text>`;
    days.forEach((d, i) => {
      const x = L + step * i + (step - w) / 2;
      let base = 0;
      series.forEach((s, k) => {
        const v = s.at(d);
        if (!v) return;
        const y1 = y(base), y2 = y(base + v), last = !series.slice(k + 1).some(n => n.at(d)), h = Math.max(1, y1 - y2 - (base ? 2 : 0)), r = last ? Math.min(4, h, w / 2) : 0;
        out += `<path fill="${s.color}" d="M${x} ${y2 + h}V${y2 + r}q0 ${-r} ${r} ${-r}h${w - 2 * r}q${r} 0 ${r} ${r}V${y2 + h}z"/>`;
        base += v;
      });
      const each = Math.ceil(days.length / Math.floor((W - L) / 58));
      if ((days.length - 1 - i) % each === 0) out += `<text x="${x + w / 2}" y="${H - 4}" text-anchor="middle">${date(d)}</text>`;
      const tip = date(d) + '\n' + series.map(s => `${s.label}: ${show(s.at(d))}`).join('\n');
      out += `<rect class="hit" tabindex="0" x="${L + step * i}" y="0" width="${step}" height="${H - B}" data-tip="${esc(tip)}" aria-label="${esc(tip)}"/>`;
    });
    return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img">${out}</svg>`;
  }
  function bars(rows: { label: string; v: number; text: string; tip?: string }[], max = Math.max(1, ...rows.map(r => r.v))) {
    const W = Math.min(440, $('daily').clientWidth - 30 || 440), L = 112, R = 58, h = 30;
    return `<svg class="chart" viewBox="0 0 ${W} ${rows.length * h}" role="img">${rows.map((r, i) => {
      const w = r.v / max * (W - L - R), y = i * h + 6, c = Math.min(4, w), tip = r.tip ?? `${r.label}: ${r.text}`;
      return `<text x="0" y="${y + 13}">${esc(r.label)}</text>${w > 0 ? `<path fill="var(--a)" d="M${L} ${y}h${w - c}q${c} 0 ${c} ${c}v${18 - 2 * c}q0 ${c} ${-c} ${c}h${c - w}z"/>` : ''}
        <text class="v" x="${L + w + 8}" y="${y + 13}">${r.text}</text><rect class="hit" tabindex="0" x="0" y="${y - 6}" width="${W}" height="${h}" data-tip="${esc(tip)}" aria-label="${esc(tip)}"/>`;
    }).join('')}</svg>`;
  }
  const card = (title: string, note: string, body: string, wide = false) => `<section class="card${wide ? ' wide' : ''}"><h2>${title}</h2><p>${note}</p>${body}</section>`;

  /** The night city: one lit window per visitor, or per group of them once the city is full. */
  function skyline(people: number) {
    const W = innerWidth, H = W < 760 ? 150 : 200;
    let seed = 7, out = '', x = -8;
    const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    const windows: string[] = [];
    while (x < W) {
      const w = 34 + Math.floor(random() * 5) * 11, h = 46 + Math.floor(random() ** 1.6 * (H - 62)), top = H - h;
      out += `<path fill="#090d1c" d="M${x} ${H}V${top}h${w}V${H}z"/>`;
      if (random() > .72) out += `<path stroke="#090d1c" stroke-width="3" d="M${x + w / 2} ${top}v-14"/>`;
      for (let y = top + 10; y < H - 8; y += 12) for (let c = x + 8; c < x + w - 8; c += 11) windows.push(`M${c} ${y}h5v6h-5z`);
      x += w + 3;
    }
    for (let i = windows.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [windows[i], windows[j]] = [windows[j], windows[i]]; }
    const each = Math.max(1, Math.ceil(people / windows.length)), lit = Math.ceil(people / each);
    $('city').setAttribute('viewBox', `0 0 ${W} ${H}`);
    $('city').innerHTML = out + `<path fill="#1b2138" d="${windows.slice(lit).join('')}"/><path fill="#ffd772" d="${windows.slice(0, lit).join('')}"/>`;
    return each;
  }

  async function load() {
    const response = await fetch(`/data?game=${state.game}&days=${state.days}`);
    if (response.status === 401) return location.reload();
    const d = await response.json();
    const days = Array.from({ length: d.end - d.from + 1 }, (_, i) => d.from + i);
    const by = (rows: Row[], key: string) => { const m = new Map(rows.map(r => [r.day, r[key]])); return (day: number) => m.get(day) ?? 0; };
    const people = by(d.byDay, 'people'), fresh = by(d.byDay, 'fresh'), visits = by(d.daily, 'visits'), active = by(d.daily, 'active');
    const keep = Object.fromEntries(d.retention.map((r: Row) => [r.n, r]));
    const back = (n: number) => pct(keep[n]?.back, keep[n]?.base);
    const tile = (label: string, value: string, note: string) => `<div class="card"><p>${label}</p><strong>${value}</strong><p>${note}</p></div>`;
    const pickers = (key: string, options: [string | number, string][]) => `<span class="pick">${options.find(o => o[0] === state[key as 'game'])![1]}<select data-k="${key}" aria-label="${key === 'game' ? 'Pilih game' : 'Pilih rentang waktu'}">${options.map(([v, l]) =>
      `<option value="${v}"${v === state[key as 'game'] ? ' selected' : ''}>${l}</option>`).join('')}</select></span>`;
    const range = pickers('days', [[7, '7 hari'], [30, '30 hari'], [90, '90 hari']]);
    const which = pickers('game', [['all', 'dua game'], ['prosperity', 'Prosperity'], ['capitalist', 'Capitalist']]);
    const face = state.game === 'prosperity' ? 'prosperity' : 'capitalist';
    if (!(document.activeElement instanceof HTMLSelectElement) || changed) $('says').innerHTML = `Dalam ${range} terakhir, ` + (d.players ?
      `<b><img src="/${face}.png" alt="">${num(d.players)} orang</b> main ${which}. Sekali main betah <b>${d.median < 90 ? Math.round(d.median) + ' detik' : Math.round(d.median / 60) + ' menit'}</b>` + (keep[1]?.base ? `, dan <b>${back(1)}</b> balik besoknya.` : '.') : `belum ada yang main ${which}.`);
    changed = false;
    const each = skyline(d.people);
    $('note').innerHTML = d.best ? `Rekor sejauh ini <b>${num(d.best)} poin</b>. ${d.people ? `Tiap jendela kuning di bawah itu ${each === 1 ? 'satu' : num(each)} pengunjung.` : ''}` : 'Kotanya masih gelap. Jendelanya menyala satu per satu tiap ada pengunjung baru.';
    $('live').className = 'live' + (d.live ? ' on' : ''); $('live').innerHTML = `<i></i>${d.live ? num(d.live) + ' lagi main' : 'Lagi sepi'}`;
    $('tiles').innerHTML = tile('Pemain', num(d.players), `dari ${num(d.people)} pengunjung (${pct(d.players, d.people)})`) +
      tile('Kunjungan', num(d.visits), `${(d.visits / (d.people || 1)).toLocaleString('id-ID', { maximumFractionDigits: 1 })} per orang`) +
      tile('Skor tertinggi', num(d.best), 'tanpa duel cepat') + tile('Lama main', time(d.median), 'median per kunjungan yang main') +
      tile('Balik besoknya', back(1), keep[1]?.base ? `${num(keep[1].back)} dari ${num(keep[1].base)} orang` : 'belum cukup data') +
      tile('Balik hari ke-7', back(7), keep[7]?.base ? `${num(keep[7].back)} dari ${num(keep[7].base)} orang` : 'belum cukup data') +
      tile('Permainan', num(d.runs), `${num(d.finished)} selesai, ${pct(d.won, d.finished)} menang`) + tile('Total waktu', time(d.active), 'gabungan semua orang');
    if (!d.visits) { $('charts').innerHTML = ''; return; }
    const LEN = ['< 1 menit', '1–3 menit', '3–10 menit', '10–20 menit', '> 20 menit'], len = new Map(d.lengths.map((r: Row) => [r.k, r.n]));
    const at = new Map<number, number>(d.rounds.map((r: Row) => [r.k, r.n]));
    const reached = Array.from({ length: 8 }, (_, i) => [...at].reduce((s, [k, n]) => s + (k > i ? n : 0), 0));
    const split = (rows: { kind: string; name: string; n: number }[], kind: string) => rows.filter(r => r.kind === kind).sort((a, b) => b.n - a.n).map(r => ({ label: NAMES[r.name] ?? r.name, v: r.n, text: num(r.n) }));
    $('charts').innerHTML =
      card('Orang per hari', 'Baru = pertama kali datang di game yang dipilih', `<div class="key"><span><i style="background:var(--a)"></i>Baru</span><span><i style="background:var(--b)"></i>Balik lagi</span></div>` +
        columns(days, [{ color: 'var(--a)', label: 'Baru', at: fresh }, { color: 'var(--b)', label: 'Balik lagi', at: x => people(x) - fresh(x) }], num) +
        hidden(table(['Hari', 'Baru', 'Balik lagi', 'Kunjungan', 'Menit main'], [...days].reverse().map(x => [date(x), num(fresh(x)), num(people(x) - fresh(x)), num(visits(x)), num(active(x) / 60)]))), true) +
      card('Menit main per hari', 'Hanya saat layar terbuka dan dipakai', columns(days, [{ color: 'var(--a)', label: 'Menit', at: x => active(x) / 60 }], num), true) +
      card('Retensi', 'Persen orang baru yang datang lagi di hari itu', bars(d.retention.map((r: Row) => ({ label: `Hari ke-${r.n}`, v: r.base ? r.back / r.base : 0, text: pct(r.back, r.base),
        tip: r.base ? `Hari ke-${r.n}: ${r.back} dari ${r.base} orang` : `Hari ke-${r.n}: belum cukup data` })), 1)) +
      card('Lama per kunjungan', 'Jumlah kunjungan', bars(LEN.map((label, k) => ({ label, v: Number(len.get(k) ?? 0), text: num(Number(len.get(k) ?? 0)) })))) +
      card('Sampai ronde berapa', 'Persen permainan yang mencapai ronde itu', bars(reached.map((n, i) => ({ label: `Ronde ${i + 1}`, v: n, text: pct(n, reached[0]), tip: `Ronde ${i + 1}: ${num(n)} permainan` })), Math.max(1, reached[0]))) +
      card('Yang dilakukan orang', 'Persen dari semua pengunjung', bars([['Main', d.players], ['Buka tutorial', d.lesson], ['Bagikan skor', d.shared], ['Dari layar utama', d.installed], ['Pakai HP', d.touch]]
        .map(([label, n]) => ({ label, v: n, text: pct(n, d.people), tip: `${label}: ${num(n)} orang` })), Math.max(1, d.people))) +
      card('10 skor tertinggi', 'Dikirim dari HP pemain, jadi bisa saja dicurangi', table(['Skor', 'Game', 'Ronde', 'Hasil', 'Tingkat', 'Teman', 'Pemain', 'Tanggal'], d.top.map((r: Record<string, string>) =>
        [num(+r.score), name(r.game), r.round, name(r.outcome), name(r.difficulty), name(r.companion), '#' + esc(r.who), date(Math.floor((+r.last + 252e5) / 864e5))])), true) +
      card('Teman main', 'Jumlah permainan', bars(split(d.splits, 'companion'))) + card('Tingkat kesulitan', 'Jumlah permainan', bars(split(d.splits, 'difficulty'))) +
      card('Mode', 'Jumlah permainan', bars(split(d.splits, 'mode'))) + card('Datang dari', 'Jumlah kunjungan', bars(split(d.sources, 'ref'))) + card('Negara', 'Jumlah kunjungan', bars(split(d.sources, 'country')));
  }
  document.addEventListener('change', event => {
    const select = event.target as HTMLSelectElement;
    if (!select.dataset?.k) return;
    if (select.dataset.k === 'days') state.days = Number(select.value); else state.game = select.value;
    changed = true;
    void load().then(() => document.querySelector<HTMLSelectElement>(`[data-k=${select.dataset.k}]`)?.focus());
  });
  const tip = $('tip');
  const show = (event: Event) => {
    const text = (event.target as Element).getAttribute?.('data-tip');
    if (!text) { tip.style.display = 'none'; return; }
    tip.textContent = text; tip.style.display = 'block';
    const box = (event.target as Element).getBoundingClientRect(), x = (event as PointerEvent).clientX ?? box.x + box.width / 2, y = (event as PointerEvent).clientY ?? box.y;
    tip.style.left = Math.max(6, Math.min(innerWidth - tip.offsetWidth - 6, x + 12)) + 'px'; tip.style.top = Math.max(6, y - tip.offsetHeight - 10) + 'px';
  };
  document.addEventListener('pointermove', show); document.addEventListener('focusin', show);
  void load(); setInterval(() => { if (!document.hidden) void load(); }, 60_000);
}

const now = () => new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Asia/Jakarta' });
export const page = () => `${head('Statistik Deck')}<body><div class="hero"><div class="wrap"><nav><img src="/capitalist.png" alt="">Statistik Deck<span id="live" class="live"></span></nav>
<p class="when">${now()}</p><h1 id="says">Lagi hitung kas…</h1><p id="note" class="note"></p></div><svg id="city" class="city" preserveAspectRatio="xMidYMax slice" aria-hidden="true"></svg></div>
<main class="wrap main"><div id="tiles" class="tiles"></div><div id="daily"></div><div id="charts" class="grid"></div>
<p style="margin-top:22px">Hari dihitung pakai jam Jakarta. Diperbarui tiap menit.</p></main><div id="tip" role="status"></div><script>(${client.toString()})()</script></body>`;
