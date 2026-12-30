import { test, type Page } from '@playwright/test';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { SAVE_KEY } from '../../src/game/persistence';
import type { Card, GameState } from '../../src/game/types';
import { virtualClock } from './tutorial-clock';
import { grownCity, lesson } from './tutorial-run';

// Records the tutorial footage. Skipped unless scripts/make-tutorial.py sets DECK_TUTORIAL
// to its work folder, which holds timeline-<locale>.json with the narration times.
const work = process.env.DECK_TUTORIAL;
const FPS = 30;
type Line = { start: number; end: number; words: [number, number][] };
type Timeline = { seed: number; duration: number; scenes: Record<string, [number, number]>; lines: Record<string, Line> };
type Act = { at: number; tap?: string; show?: boolean; run?: (page: Page) => Promise<unknown>; sound?: string };
type Scene = { state: GameState | null; open?: (page: Page) => Promise<unknown>; acts: Act[]; warp?: [number, number][] };

const TRACK: Record<string, string> = {
  target: '.market-target', score: '.score-formula', districts: '.district-bar', toast: '.district-toast',
  hands: '.player-panel .player-resource:nth-child(1)', discards: '.player-panel .player-resource:nth-child(2)',
  hand: '.hand-cards', azah: '.companion-rail', bubble: '.companion-bubble', city: '.table-city', zone: '.play-zone',
  tally: '.score-cascade', math: '.tally-math', chips: '.tally-chips', mult: '.tally-mult', total: '.tally-total',
  six: '.hand-cards .asset-card[aria-label*="Pasar Atas Bukittinggi,"]', six2: '.hand-cards .asset-card[aria-label*="IPAL Kota,"]',
  play: '.play-actions .primary', discard: '.play-actions .secondary', bank: '.bank-early', picked: '.hand-cards .selected',
  flushRow: '.rank-row:nth-child(6)', straightRow: '.rank-row:nth-child(5)', pairRow: '.rank-row:nth-child(2)', patterns: '.rank-list',
  helpers: '.shop-grid', offer: '.tycoon-card:nth-child(1)', enter: '.shop-footer .primary', round: '.round-mark', progress: '.market-progress',
  sky: '.sky-canvas', brand: '.title-lockup', start: '.menu-actions .primary', buddies: '.companion-picker', panel: '.menu-panel',
};
const cardAt = (card: Card) => `.hand-cards .asset-card[aria-label*="${card.name},"]`;

function scenes(t: Timeline): Record<string, Scene> {
  const run = lesson(t.seed);
  const { lines } = t;
  const word = (id: string, i: number) => lines[id].words[i][0];
  const tapPlay = lines.play.end + .12;
  const again = lines.flush.end + .18;
  const pair: [number, number][] = [[tapPlay, 0], [tapPlay + .55, 235], [lines.chips.start + .45, 262], [lines.chips.start + .95, 390],
    [word('times', 1) - .03, 618], [word('times', 1) + .25, 700], [word('times', 3) - .03, 868],
    [word('times', 3) + .35, 1120], [lines.times.end + .1, 1570]];
  const built = lines.city.start + 2.1;
  const five: [number, number][] = [[again, 0], [again + .4, 235], [word('big', 0) - .05, 262], [word('big', 1) + .3, 765],
    [word('big', 3) - .03, 868], [word('big', 3) + .25, 1000], [word('sum', 1) - .03, 1118], [word('sum', 1) + .4, 1380],
    // The new buildings rise at nearly full speed, then the finished city stays up for the explanation.
    [lines.sum.end + .1, 1745], [built, 1745 + 1550], [lines.district.end + .1, 1745 + 1850]];
  // The game's own score beats (GameTable.play), placed on the slowed clock.
  const beats = (warp: [number, number][], cards: number): Act[] => {
    const at = (ms: number) => {
      const i = warp.findIndex(([, game]) => game >= ms);
      const [a, b] = [warp[i - 1], warp[i]];
      return a[0] + (b[0] - a[0]) * (ms - a[1]) / (b[1] - a[1]);
    };
    const multiply = 250 + cards * 125 + (cards < 3 ? 125 : 0);
    return [...Array.from({ length: cards }, (_, i): Act => ({ at: at(250 + i * 125), sound: 'chip' + i })),
      { at: at(multiply), sound: 'multiplier' }, { at: at(multiply + 250), sound: cards === 5 ? 'big' : 'score' }];
  };
  const greet = (page: Page) => page.evaluate(() => (document.querySelectorAll('.companion-picker button')[1] as HTMLElement).click());
  return {
    hello: { state: null, open: greet, acts: [] },
    table: {
      state: run.start,
      acts: [
        ...run.pair.map((card, i): Act => ({ at: word('pair', 2) + .12 + i * .5, tap: cardAt(card), sound: 'select' })),
        { at: tapPlay, tap: '.play-actions .primary', sound: 'play' },
        ...beats(pair, 2),
      ],
      warp: pair,
    },
    guide: {
      state: run.paired,
      open: async page => {
        await page.evaluate(() => (document.querySelector('[aria-label="Open rules"]') as HTMLElement).click());
        await page.evaluate(() => (window as unknown as Clocked).advance(500));
        await page.evaluate(() => document.querySelector('.rank-row:nth-child(5)')!.scrollIntoView({ block: 'center' }));
      },
      acts: [],
    },
    redraw: {
      state: run.paired,
      acts: [
        ...run.loose.map((card, i): Act => ({ at: word('bad', 2) - .05 + i * .21, tap: cardAt(card), sound: 'select' })),
        { at: lines.bad.end + .05, tap: '.play-actions .secondary', sound: 'discard' },
        ...run.flush.map((card, i): Act => ({ at: word('flush', 1) - .1 + i * .19, tap: cardAt(card), sound: 'select' })),
        { at: again, tap: '.play-actions .primary', sound: 'play' },
        ...beats(five, 5),
        { at: lines.sum.end + .15, sound: 'purchase' },
        { at: lines.close.words[4][0] + .12, tap: '.bank-early', sound: 'purchase', show: true },
      ],
      warp: five,
    },
    shop: {
      state: run.shop,
      acts: [
        { at: t.scenes.shop[0] + 1.15, tap: '.tycoon-card:nth-child(1) button', sound: 'purchase' },
        { at: lines.next.start - .1, tap: '.shop-footer .primary', sound: 'draw' },
      ],
    },
    city: {
      state: grownCity(),
      open: async page => {
        await page.evaluate(() => (document.querySelector('.sky-launch') as HTMLElement).click());
        await page.waitForSelector('.sky-canvas canvas', { state: 'attached' });
      },
      acts: [],
    },
    menu: {
      state: null,
      open: greet,
      acts: [{ at: t.duration - .35, tap: '.menu-actions .primary', sound: 'shuffle', show: true }],
    },
  };
}

type Clocked = Window & { advance: (ms: number) => Promise<void> };

if (work) {
  test.describe.configure({ mode: 'parallel' });
  test.use({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 2, trace: 'off' });
  const only = process.env.DECK_TUTORIAL_SCENES?.split(',');
  const sample = Number(process.env.DECK_TUTORIAL_EVERY ?? 1); // Record every nth frame for a quick preview.
  for (const locale of (process.env.DECK_TUTORIAL_LOCALES ?? 'id,en').split(',')) {
    const timeline = JSON.parse(readFileSync(`${work}/timeline-${locale}.json`, 'utf8')) as Timeline;
    for (const name of Object.keys(timeline.scenes)) {
      if (only && !only.includes(name)) continue;
      test(`tutorial ${locale} ${name}`, async ({ page }) => {
        test.setTimeout(900_000);
        const [from, to] = timeline.scenes[name];
        const scene = scenes(timeline)[name];
        const out = `${work}/frames/${locale}/${name}`;
        rmSync(out, { recursive: true, force: true });
        mkdirSync(out, { recursive: true });
        await page.addInitScript(({ key, state, locale }) => {
          localStorage.clear();
          localStorage.setItem('doc-locale', locale);
          localStorage.setItem('deck-of-prosperity-voice', 'off');
          if (state) localStorage.setItem(key, JSON.stringify({ version: 2, state }));
          Object.assign(window, { AudioContext: undefined }); // The mix is made later from the same samples.
        }, { key: SAVE_KEY, state: scene.state, locale });
        await page.addInitScript(virtualClock);
        await page.goto('./');
        await page.evaluate(() => document.fonts.ready);
        // The game's own full screen layout. Real full screen would drop the 2x capture size.
        await page.addStyleTag({ content: `.game-frame { --frame-h: 100dvh !important; --u: calc(min(100dvh, 54.53vw) / 545) !important;
          width: 100vw !important; max-width: none !important; height: 100dvh !important; border-radius: 0; box-shadow: none; }` });
        const advance = (ms: number) => page.evaluate(n => (window as unknown as Clocked).advance(n), ms);
        const warm = async (n: number) => { for (let i = 0; i < n; i++) { await advance(1000 / FPS); await page.waitForTimeout(12); } };
        await warm(5);
        if (scene.state) await page.evaluate(() => (document.querySelector('.menu-actions .secondary') as HTMLElement).click());
        await warm(45);
        await page.waitForLoadState('networkidle');
        await scene.open?.(page);
        await warm(100); // Let entrance animations end and the 3D city load.
        await page.waitForLoadState('networkidle');
        await warm(5);
        const cdp = await page.context().newCDPSession(page);
        const log = { size: [1280, 720], frames: [] as unknown[], taps: [] as unknown[], sounds: [] as unknown[] };
        const acts = [...scene.acts].sort((a, b) => a.at - b.at);
        const warp = scene.warp;
        const gameTime = (t: number) => {
          if (!warp) return t * 1000;
          const last = warp[warp.length - 1];
          if (t <= warp[0][0]) return (t - warp[0][0]) * 1000;
          if (t >= last[0]) return last[1] + (t - last[0]) * 1000;
          const i = warp.findIndex(([at]) => at > t);
          const [a, b] = [warp[i - 1], warp[i]];
          return a[1] + (b[1] - a[1]) * (t - a[0]) / (b[0] - a[0]);
        };
        const first = Math.round(from * FPS), end = Math.round(to * FPS);
        let clock = gameTime(first / FPS);
        for (let frame = first; frame < end; frame++) {
          const t = frame / FPS;
          while (acts.length && acts[0].at <= t) {
            const act = acts.shift()!;
            if (act.tap) {
              const box = await page.evaluate(([selector, show]) => {
                const el = document.querySelector(selector) as HTMLElement;
                const { x, y, width, height } = el.getBoundingClientRect();
                el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
                el.dispatchEvent(new PointerEvent('pointerup', { bubbles: true }));
                if ((el as HTMLButtonElement).disabled) throw new Error('Disabled: ' + selector);
                if (!show) el.click(); // The next scene opens on what this last tap leads to.
                return [x, y, width, height];
              }, [act.tap, act.show ? 'show' : ''] as const);
              log.taps.push({ frame, box });
            }
            if (act.sound) log.sounds.push({ t, name: act.sound });
          }
          const next = gameTime(t);
          await advance(Math.max(0, next - clock));
          clock = next;
          const boxes = await page.evaluate(track => Object.fromEntries(Object.entries(track).flatMap(([key, selector]) => {
            const all = [...document.querySelectorAll(selector)].map(el => el.getBoundingClientRect()).filter(r => r.width && r.height);
            if (!all.length) return [];
            const x = Math.min(...all.map(r => r.left)), y = Math.min(...all.map(r => r.top));
            return [[key, [x, y, Math.max(...all.map(r => r.right)) - x, Math.max(...all.map(r => r.bottom)) - y].map(Math.round)]];
          })), TRACK);
          log.frames.push({ frame, boxes });
          if ((frame - first) % sample === 0) {
            const { data } = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 92, optimizeForSpeed: true });
            writeFileSync(`${out}/${String(frame).padStart(5, '0')}.jpg`, Buffer.from(data, 'base64'));
          }
        }
        if (acts.length) throw new Error('Unplayed taps: ' + acts.length);
        writeFileSync(`${out}/log.json`, JSON.stringify(log));
      });
    }
  }
}
