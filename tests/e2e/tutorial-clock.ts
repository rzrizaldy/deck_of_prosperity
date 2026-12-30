// Runs the page on a virtual clock so a slow renderer still records a smooth 30 fps.
// Timers, animation frames, CSS transitions and Web Animations only move when the
// recorder calls advance(ms). Game code and scores are untouched. Test use only.
export function virtualClock() {
  const real = { timeout: window.setTimeout.bind(window) };
  type Job = { id: number; at: number; every: number; run: () => void };
  let now = 1000, serial = 1, jobs: Job[] = [];
  let frames = new Map<number, FrameRequestCallback>();
  const epoch = Date.now() - now;
  const played = new Map<Animation, number>();
  const add = (run: TimerHandler, wait: number | undefined, args: unknown[], repeat: boolean) => {
    const delay = Math.max(0, Number(wait) || 0);
    jobs.push({ id: ++serial, at: now + delay, every: repeat ? Math.max(4, delay) : 0,
      run: () => { if (typeof run === 'function') run(...args); } });
    return serial;
  };
  const drop = (id?: number) => { jobs = jobs.filter(job => job.id !== id); };
  performance.now = () => now;
  Date.now = () => Math.round(epoch + now);
  Object.assign(window, {
    setTimeout: (run: TimerHandler, wait?: number, ...args: unknown[]) => add(run, wait, args, false),
    setInterval: (run: TimerHandler, wait?: number, ...args: unknown[]) => add(run, wait, args, true),
    clearTimeout: drop, clearInterval: drop,
    requestAnimationFrame: (run: FrameRequestCallback) => { frames.set(++serial, run); return serial; },
    cancelAnimationFrame: (id: number) => { frames.delete(id); },
  });
  const settle = (ms: number) => {
    for (const animation of document.getAnimations()) {
      if (animation.playState === 'finished' || animation.playState === 'idle') continue;
      const before = played.get(animation);
      const time = before === undefined ? 0 : before + ms;
      const end = Number(animation.effect?.getComputedTiming().endTime ?? 0);
      played.set(animation, time);
      if (time >= end) { animation.finish(); played.delete(animation); continue; }
      if (before === undefined) animation.pause();
      animation.currentTime = time;
    }
  };
  // React commits on a real task, so let it finish before styling the frame.
  const commit = () => new Promise<void>(done => real.timeout(() => real.timeout(done, 0), 0));
  Object.assign(window, { advance: async (ms: number) => {
    now += ms;
    for (;;) {
      const next = jobs.filter(job => job.at <= now).sort((a, b) => a.at - b.at || a.id - b.id)[0];
      if (!next) break;
      if (next.every) next.at += next.every; else drop(next.id);
      next.run();
    }
    const due = frames;
    frames = new Map();
    due.forEach(run => run(now));
    settle(ms);
    await commit();
    settle(0);
  } });
}
