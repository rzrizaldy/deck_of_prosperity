import type { CompanionId } from './types';

export type CalloutEvent =
  | 'start'
  | 'nice'
  | 'big'
  | 'cleared'
  | 'zero'
  | 'last'
  | 'close'
  | 'district'
  | 'project'
  | 'contract'
  | 'shop'
  | 'win'
  | 'lose';

export type CalloutLocale = 'id' | 'en';

export interface Callout {
  id: string;
  text: string;
}

export interface CalloutEntry extends Callout {
  event: CalloutEvent;
  clip: string;
}

export const CALLOUT_EVENTS: readonly CalloutEvent[] = [
  'start',
  'nice',
  'big',
  'cleared',
  'zero',
  'last',
  'close',
  'district',
  'project',
  'contract',
  'shop',
  'win',
  'lose',
];

export const TARGET_CALLOUT_EVENTS: ReadonlySet<CalloutEvent> = new Set([
  'cleared',
  'win',
  'lose',
  'district',
  'project',
]);

type ScriptBank = Record<CompanionId, Record<CalloutLocale, Record<CalloutEvent, readonly [string, string]>>>;

export const CALLOUT_SCRIPT: ScriptBank = {
  abah: {
    id: {
      start: ['Kopi aman, gas, Nak!', 'Ayo, pelan-pelan tapi pasti!'],
      nice: ['Nah, cakep tuh, Nak!', 'Lumayan buat beli kopi!'],
      big: ['Wih, rezeki nomplok nih!', 'Mantap betul, pecah telur!'],
      cleared: ['Beres! Target lewat, Nak!', 'Tembus juga akhirnya, mantap!'],
      zero: ['Waduh, zonk, ngopi dulu!', 'Kosong melompong, sabar ya!'],
      last: ['Giliran terakhir, fokus, Nak!', 'Tarik napas, habisin sekarang!'],
      close: ['Dikit lagi tuh, tanggung!', 'Nanggung amat, dorong lagi!'],
      district: ['Kampung makin ramai, alhamdulillah!', 'Wilayah beres, warga senang!'],
      project: ['Proyek jadi, mantap jiwa!', 'Bangunan berdiri, kopi tambah!'],
      contract: ['Kontrak kelar, rapi jali!', 'Sah! Janji ditepati, Nak!'],
      shop: ['Belanja dulu, jangan kalap!', 'Cek pasar, cari promo!'],
      win: ['Menang telak! Traktir kopi!', 'Juara kampung! Abah bangga!'],
      lose: ['Santai, besok balas lagi!', 'Belum rezeki, seduh kopi!'],
    },
    en: {
      start: ["Coffee's hot, let's roll!", "Easy now, deal 'em!"],
      nice: ['Hey, tidy little hand!', "Now that's good business!"],
      big: ['Whoa, look at that!', 'Jackpot! Hold my mug!'],
      cleared: ['Target cleared, smooth sailing!', 'Boom, right over it!'],
      zero: ['Oof, empty cup there.', 'Nothing? Sip and breathe.'],
      last: ['Final hand, stay sharp!', 'Last shot, make it count!'],
      close: ['Oh, just a whisker short!', 'So close, push through!'],
      district: ["Whole block's waking up!", 'Lovely neighbourhood we built!'],
      project: ['Brand new landmark, nice!', 'Built solid, smells like success!'],
      contract: ['Deal signed, clean work!', 'Contract done, handshakes all round!'],
      shop: ['Shop smart, save for coffee!', 'Ooh, fresh market goodies!'],
      win: ["We did it! Coffee's on me!", 'Top of the block, kiddo!'],
      lose: ['Tough luck, fresh pot tomorrow.', "Ah well, we'll bounce back."],
    },
  },
  azah: {
    id: {
      start: ['Gas pol, siap hitung!', 'Yuk, kita acak pasar!'],
      nice: ['Wih, cuan masuk nih!', 'Pas banget hitungannya!'],
      big: ['Gila, skornya meledak!', 'Wah, pecah banget nih!'],
      cleared: ['Tembus! Gampang banget sih!', 'Yes, target lewat jauh!'],
      zero: ['Yah, zonk total...', 'Lah, kok kosong sih?'],
      last: ['Kartu terakhir, jangan panik!', 'Sisa penghabisan, ayo fokus!'],
      close: ['Dikit lagi, sumpah!', 'Ya ampun, tipis banget!'],
      district: ['Distrik aman, makin rame!', 'Asyik, kawasan ini nyala!'],
      project: ['Proyek kelar, keren parah!', 'Mantap, ikon baru berdiri!'],
      contract: ['Kontrak cair, cuan dobel!', 'Beres! Bonus masuk kantong!'],
      shop: ['Saatnya borong di pasar!', 'Pilih pintar, biar makin ngebut!'],
      win: ['Menang dong! Hitunganku jitu!', 'Yeay, kita kuasai kota!'],
      lose: ['Aduh, meleset dikit! Ulang yuk!', 'Gapapa, nanti kita sikat!'],
    },
    en: {
      start: ["Let's crunch these numbers!", 'Ready? Watch this combo!'],
      nice: ['Ooh, clean math!', 'Sweet! Right on track!'],
      big: ['Whoa, massive multiplier!', 'Boom! Off the charts!'],
      cleared: ['Cleared it! Easy peasy!', 'Target smashed, called it!'],
      zero: ['Wait, big fat goose egg?!', 'Yikes, total whiff!'],
      last: ['Last hand, crunch time!', 'Final turn, clutch up!'],
      close: ['Ugh, barely missed it!', 'So close, I swear!'],
      district: ['District unlocked, love it!', 'Look at that skyline!'],
      project: ['Project done, total glow-up!', 'Landmark built, nailed it!'],
      contract: ['Contract sealed, bonus time!', 'Checked off, pure profit!'],
      shop: ['Ooh, upgrade shopping spree!', "Let's grab the good stuff!"],
      win: ['We won! Math never lies!', 'Victory! Best team ever!'],
      lose: ['Aww, rematch right now!', "No worries, next run's ours!"],
    },
  },
};

export function calloutEventOf(id: string): CalloutEvent | null {
  const dash = id.lastIndexOf('-');
  const candidate = (dash > 0 ? id.slice(0, dash) : id) as CalloutEvent;
  return (CALLOUT_EVENTS as readonly string[]).includes(candidate) ? candidate : null;
}

export function isTargetCallout(id: string): boolean {
  const event = calloutEventOf(id);
  return event !== null && TARGET_CALLOUT_EVENTS.has(event);
}

export function calloutClipPath(companion: CompanionId, locale: CalloutLocale, id: string): string {
  return `assets/audio/voice/${companion}/${locale}/${id}.mp3`;
}

export function getCallouts(companion: CompanionId, locale: CalloutLocale): CalloutEntry[] {
  const table = CALLOUT_SCRIPT[companion][locale];
  const entries: CalloutEntry[] = [];
  for (const event of CALLOUT_EVENTS) {
    const lines = table[event];
    lines.forEach((text, index) => {
      const id = `${event}-${index + 1}`;
      entries.push({ id, text, event, clip: calloutClipPath(companion, locale, id) });
    });
  }
  return entries;
}

// Local-only rotation state; never touches the game's seeded RNG.
const lastPicked = new Map<string, number>();

export function pickCallout(
  companion: CompanionId,
  locale: CalloutLocale,
  event: CalloutEvent,
  avoid?: string,
): Callout {
  const variants = CALLOUT_SCRIPT[companion][locale][event];
  const options: Callout[] = variants.map((text, index) => ({
    id: `${event}-${index + 1}`,
    text,
  }));

  const filtered = avoid ? options.filter((item) => item.id !== avoid) : options;
  const pool = filtered.length > 0 ? filtered : options;

  const key = `${companion}:${locale}:${event}`;
  const prevIndex = lastPicked.get(key);

  let chosen: Callout;
  if (pool.length === 1) {
    chosen = pool[0];
  } else if (prevIndex !== undefined) {
    const nextIdx = (prevIndex + 1) % pool.length;
    chosen = pool[nextIdx];
  } else {
    const idx = Math.floor(Math.random() * pool.length);
    chosen = pool[idx];
  }

  const chosenIndex = options.findIndex((item) => item.id === chosen.id);
  lastPicked.set(key, chosenIndex >= 0 ? chosenIndex : 0);
  return chosen;
}
