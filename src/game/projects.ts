import { CARD_TEMPLATES, GROUPS } from './data';
import { shuffle } from './rng';
import type { CityProject, GroupKey, Lot, ProjectId } from './types';

const groups = Object.keys(GROUPS) as GroupKey[];
const assetGroups = new Map(CARD_TEMPLATES.map(card => [card.id, card.group]));
export const DISTRICT_STEPS: readonly number[] = [3, 6, 10];

type District = { built: number; level: number; next: number | null; chips: number };

export function districtLevels(city: Lot[] = []): Record<GroupKey, District> {
  const districts = {} as Record<GroupKey, District>;
  for (const group of groups) {
    districts[group] = { built: 0, level: 0, next: DISTRICT_STEPS[0], chips: 0 };
  }
  // A retitled deed still occupies its original plot on the map.
  for (const id of new Set(city.map(lot => lot.id))) {
    const group = assetGroups.get(id);
    if (!group) continue;
    const district = districts[group];
    district.built++;
    if (district.built === district.next) {
      district.level++;
      district.chips += 5;
      district.next = DISTRICT_STEPS[district.level] ?? null;
    }
  }
  return districts;
}

export const PROJECTS: CityProject[] = [
  {
    id: 'tod', name: 'Kawasan TOD', description: 'Mainkan Hunian bareng Infrastruktur buat +2 pengali.',
    en: { name: 'Transit Village', description: 'Play Housing and Infrastructure together for +2 mult.' },
    effect: ({ cards }) => cards.some(c => c.group === 'RESIDENTIAL') && cards.some(c => c.group === 'INFRASTRUCTURE')
      ? { mult: 2 } : undefined,
  },
  {
    id: 'kota-15', name: 'Kota 15 Menit', description: 'Lengkapi semua warna dalam satu tangan buat ×1,8.',
    en: { name: '15 Minute City', description: 'Play every color in one hand for ×1.8.' },
    effect: ({ cards }) => new Set(cards.map(c => c.group)).size === groups.length ? { xmult: 1.8 } : undefined,
  },
  {
    id: 'kampung', name: 'Kampung Wisata', description: 'Tiap kartu angka 2 sampai 5 dapat +30 chip.',
    en: { name: 'Tourism Village', description: 'Each card from 2 to 5 adds 30 chips.' },
    effect: ({ cards }) => {
      const count = cards.filter(c => c.rank <= 4).length;
      return count ? { chips: count * 30 } : undefined;
    },
  },
  {
    id: 'superblok', name: 'Superblok', description: 'Mainkan aset lama. Tiap pembangunan sebelumnya kasih +8 chip.',
    en: { name: 'Superblock', description: 'Each card adds 8 chips per previous build of that asset.' },
    effect: ({ cards, city }) => {
      const builds = cards.reduce((n, card) => n + (city.find(lot => lot.id === card.id)?.builds ?? 0), 0);
      return builds ? { chips: builds * 8 } : undefined;
    },
  },
  {
    id: 'pasar-malam', name: 'Pasar Malam', description: 'Tangan terakhir di tiap pasar dapat ×2.',
    en: { name: 'Night Market', description: 'Score ×2 on the last hand of each market.' },
    effect: ({ handsLeft }) => handsLeft === 1 ? { xmult: 2 } : undefined,
  },
  {
    id: 'polder', name: 'Kolam Retensi', description: 'Chip yang dipotong event pasar balik semua.',
    en: { name: 'Retention Pond', description: 'Recover all chips lost to market events.' },
    effect: ({ lostChips }) => lostChips ? { chips: lostChips } : undefined,
  },
  {
    id: 'cfd', name: 'Car Free Day', description: 'Tanpa kartu Infrastruktur, skormu ×1,5.',
    en: { name: 'Car Free Day', description: 'Score ×1.5 without Infrastructure cards.' },
    effect: ({ cards }) => cards.every(c => c.group !== 'INFRASTRUCTURE') ? { xmult: 1.5 } : undefined,
  },
  {
    id: 'pasar-tumpah', name: 'Pasar Tumpah', description: 'Mainkan paling banyak 3 kartu buat +4 pengali.',
    en: { name: 'Street Market', description: 'Play 3 cards or fewer for +4 mult.' },
    effect: ({ cards }) => cards.length <= 3 ? { mult: 4 } : undefined,
  },
  {
    id: 'rusun', name: 'Rumah Susun', description: 'Dua pasang kartu atau Full House dapat +100 chip.',
    en: { name: 'Apartment Blocks', description: 'Two Pair and Full House add 100 chips.' },
    effect: ({ hand }) => hand === 'TWO_PAIRS' || hand === 'FULL_HOUSE' ? { chips: 100 } : undefined,
  },
  {
    id: 'ring-road', name: 'Jalan Lingkar', description: 'Lima angka berurutan dapat ×2, apa pun warnanya.',
    en: { name: 'Ring Road', description: 'Score ×2 for five consecutive ranks of any color.' },
    effect: ({ hand }) => hand === 'STRAIGHT' || hand === 'STRAIGHT_FLUSH' ? { xmult: 2 } : undefined,
  },
  {
    id: 'sentra', name: 'Sentra Kerajinan', description: 'Mainkan minimal 3 kartu sewarna buat +2 pengali.',
    en: { name: 'Craft District', description: 'Play at least 3 cards of one color for +2 mult.' },
    effect: ({ cards }) => groups.some(group => cards.filter(c => c.group === group).length >= 3)
      ? { mult: 2 } : undefined,
  },
  {
    id: 'kota-baru', name: 'Kota Baru', description: 'Tiap kartu yang belum ada di kotamu dapat +35 chip.',
    en: { name: 'New Town', description: 'Each card missing from your city adds 35 chips.' },
    effect: ({ cards, city }) => {
      const count = cards.filter(c => !city.some(lot => lot.id === c.id)).length;
      return count ? { chips: count * 35 } : undefined;
    },
  },
];

const catalogue = new Map<string, CityProject>(PROJECTS.map(project => [project.id, project]));
export function projectById(id: string): CityProject | undefined {
  return catalogue.get(id);
}

export const PROJECT_ROUNDS = [1, 3, 5] as const;

export function offerProjects(seed: number, round: number, owned: ProjectId[] = []): ProjectId[] | undefined {
  if (!PROJECT_ROUNDS.some(r => r === round)) return;
  const pool = PROJECTS.map(project => project.id).filter(id => !owned.includes(id));
  // Keep deals, rerolls and events independent of the project draft.
  return shuffle(pool, seed ^ Math.imul(round, 0x9e3779b1)).items.slice(0, 3);
}
