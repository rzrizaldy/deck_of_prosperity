import type { CardTemplate, Consumable, GroupKey, HandKey, MarketModifier, Tycoon } from './types';

export const GROUPS: Record<GroupKey, { label: string; setSize: number; color: string; ink: string }> = {
  RESIDENTIAL: { label: 'Hunian', setSize: 13, color: '#b85d5a', ink: '#fff3df' },
  COMMERCIAL: { label: 'Komersial', setSize: 13, color: '#ca8d2d', ink: '#241604' },
  INNOVATION: { label: 'Industri & Inovasi', setSize: 13, color: '#7858b7', ink: '#f4efff' },
  INFRASTRUCTURE: { label: 'Infrastruktur Publik', setSize: 13, color: '#319b76', ink: '#021c12' },
};

export const HANDS: Record<HandKey, { name: string; multiplier: number; description: string }> = {
  HIGH_ASSET: { name: 'High Card', multiplier: 1, description: 'Tanpa pola khusus. Semua chip tetap dihitung.' },
  PAIR: { name: 'Pair', multiplier: 2, description: 'Dua kartu bernilai sama.' },
  TWO_PAIRS: { name: 'Two Pair', multiplier: 3, description: 'Dua pasang dengan nilai berbeda.' },
  THREE_KIND: { name: 'Three of a Kind', multiplier: 4, description: 'Tiga kartu bernilai sama.' },
  STRAIGHT: { name: 'Straight', multiplier: 6, description: 'Lima kartu berurutan, warna bebas.' },
  FLUSH: { name: 'Flush', multiplier: 7, description: 'Lima kartu sewarna.' },
  FULL_HOUSE: { name: 'Full House', multiplier: 9, description: 'Tiga kartu senilai dan sepasang kartu lain.' },
  FOUR_KIND: { name: 'Four of a Kind', multiplier: 12, description: 'Empat kartu bernilai sama.' },
  STRAIGHT_FLUSH: { name: 'Straight Flush', multiplier: 16, description: 'Lima kartu berurutan dan sewarna.' },
};

/** Internal ranks stay 1–13 for scoring; the published deck reads like poker, 2 through Ace. */
export const CARD_RANK_LABELS = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'] as const;
export const rankLabel = (rank: number) => CARD_RANK_LABELS[rank - 1] ?? String(rank);

/** Market events are public constraints, not surprise punishments. */
export const MARKET_MODIFIERS: MarketModifier[] = [
  { id: 'BANJIR', name: 'Musim Hujan', summary: 'Kartu Hunian bernilai 0 chip.', art: 'banjir' },
  { id: 'MACET', name: 'Jam Sibuk', summary: 'Chip Infrastruktur tinggal separuh.', art: 'macet' },
  { id: 'MATI_LAMPU', name: 'Perawatan Jaringan', summary: 'Kartu Infrastruktur bernilai 0 chip.', art: 'mati-lampu' },
  { id: 'GANJIL_GENAP', name: 'Rute Bergilir', summary: 'Hanya kartu berchip ganjil yang dihitung.', art: 'ganjil-genap', parity: 'odd' },
  { id: 'SIDAK', name: 'Audit Terbuka', summary: 'Mitra tak memberi bonus ronde ini.', art: 'sidak' },
  { id: 'MUSIM_KAWIN', name: 'Festival Pasar', summary: 'Chip Komersial ×2. Sisanya turun 20%.', art: 'musim-kawin' },
  { id: 'REKLAMASI', name: 'Penataan Kawasan', summary: 'Tiga kartu acak absen satu ronde.', art: 'reklamasi' },
];

export const CONSUMABLES: Consumable[] = [
  { id: 'SERTIFIKAT', name: 'Sertifikat', description: 'Pindahkan satu kartu ke kelas berikutnya.', cost: 3, art: 'sertifikat' },
  { id: 'NOTARIS', name: 'Notaris', description: 'Buat satu salinan di tumpukan buangan.', cost: 4, art: 'notaris' },
  { id: 'PUNGLI', name: 'Musyawarah', description: 'Ganti kondisi pasar. Penataan Kawasan tak ikut diundi.', cost: 3, art: 'pungli' },
  { id: 'UANG_PELICIN', name: 'Gotong Royong', description: 'Tambah satu giliran di ronde ini.', cost: 4, art: 'uang-pelicin' },
  { id: 'SITA', name: 'Kurasi', description: 'Hapus 3 kartu permanen. Sisakan minimal 32.', cost: 4, art: 'sita' },
];

const ASSET_CLASSES: Array<{ group: GroupKey; assets: Array<{ name: string; artId?: string }> }> = [
  { group: 'COMMERCIAL', assets: [
    { name: 'Warung Tegal', artId: '02-warung-tegal' }, { name: 'Pasar Terapung', artId: '09-pasar-terapung' }, { name: 'Kafe Kota Tua', artId: '03-kafe-kota-tua' }, { name: 'Pasar Beringharjo', artId: '01-pasar-beringharjo' }, { name: 'Pasar Atas Bukittinggi', artId: '05-pasar-atas-bukittinggi' },
    { name: 'Ruko Cibubur', artId: '04-ruko-cibubur' }, { name: 'Malioboro', artId: '06-malioboro' }, { name: 'Braga Bandung', artId: '08-braga-bandung' }, { name: 'Blok M', artId: '07-blok-m' }, { name: 'Senopati', artId: '11-senopati' }, { name: 'Kuningan', artId: '10-kuningan' }, { name: 'PIK', artId: '13-pik' }, { name: 'SCBD', artId: '12-scbd' },
  ] },
  { group: 'INNOVATION', assets: [
    { name: 'Kawasan Industri Kendal', artId: '17-kawasan-kendal' }, { name: 'Pabrik Cikarang', artId: '14-pabrik-cikarang' }, { name: 'Kawasan Karawang', artId: '15-kawasan-karawang' }, { name: 'Morowali', artId: '18-morowali' }, { name: 'Batam Tech Hub', artId: '16-batam-tech-hub' }, { name: 'Bandung Tech Hub', artId: '19-bandung-tech-hub' }, { name: 'BRIN Serpong', artId: '20-brin-serpong' },
    { name: 'PENS Surabaya', artId: '24-pens' }, { name: 'Universitas Airlangga', artId: '25-unair' }, { name: 'Universitas Hasanuddin', artId: '26-unhas' }, { name: 'Universitas Indonesia', artId: '23-ui' }, { name: 'Universitas Gadjah Mada', artId: '21-ugm' }, { name: 'Institut Teknologi Bandung', artId: '22-itb' },
  ] },
  { group: 'RESIDENTIAL', assets: [
    { name: 'Kampung Code', artId: '39-kampung-code' }, { name: 'Kampung Naga', artId: '27-kampung-naga' }, { name: 'Kampung Pelangi Semarang', artId: '32-kampung-pelangi' }, { name: 'Rusun Tanah Abang', artId: '28-rusun-tanah-abang' }, { name: 'Rusun Pasar Rumput', artId: '38-rusun-pasar-rumput' }, { name: 'Kontrakan Cipinang', artId: '29-kontrakan-cipinang' }, { name: 'Perumahan Bekasi', artId: '30-perumahan-bekasi' },
    { name: 'Komplek Cibubur', artId: '31-komplek-cibubur' }, { name: 'Kota Baru Parahyangan', artId: '36-kota-baru-parahyangan' }, { name: 'Kemang Townhouse', artId: '33-kemang-townhouse' }, { name: 'Pantai Indah Kapuk', artId: '37-pik-residential' }, { name: 'Pondok Indah', artId: '34-pondok-indah' }, { name: 'Menteng', artId: '35-menteng' },
  ] },
  { group: 'INFRASTRUCTURE', assets: [
    { name: 'Sumur Kampung', artId: '40-sumur-kampung' }, { name: 'Gardu PLN', artId: '42-gardu-pln' }, { name: 'Menara BTS', artId: '43-menara-bts' }, { name: 'PDAM Jatiluhur', artId: '41-pdam-jatiluhur' }, { name: 'IPAL Kota', artId: '44-ipal-kota' }, { name: 'Stasiun Gambir', artId: '48-stasiun-gambir' }, { name: 'Pelabuhan Merak', artId: '49-pelabuhan-merak' },
    { name: 'PLTA Cirata', artId: '45-plta-cirata' }, { name: 'Jaringan Serat Nusantara', artId: '46-jaringan-serat' }, { name: 'MRT Jakarta', artId: '47-mrt-jakarta' }, { name: 'Whoosh', artId: '51-whoosh' }, { name: 'Bandara Soekarno-Hatta', artId: '50-bandara-soetta' }, { name: 'Trans-Sumatra', artId: '52-trans-sumatra' },
  ] },
];

export const CARD_TEMPLATES: CardTemplate[] = ASSET_CLASSES.flatMap(({ group, assets }) =>
  Array.from({ length: 13 }, (_, index) => {
    const rank = index + 1;
    const asset = assets[index];
    return { id: `${group.toLowerCase()}-${rank}`, name: asset.name, artId: asset.artId, chips: rank * 5, rank, group };
  }),
);
export const STARTING_DUPLICATES: string[] = [];

const TYCOON_ROSTER: Tycoon[] = [
  { id: 'pak-notaris', name: 'Pak Notaris', description: '×1.5 pengali. Dokumennya rapi.', cost: 8, effect: { kind: 'xmult_flat', amount: 1.5 } },
  { id: 'makelar-tanah', artId: 'red-baron', name: 'Bu Rani Hunian', description: '+3 pengali untuk tiap aset Hunian.', cost: 5, effect: { kind: 'mult_per_group', group: 'RESIDENTIAL', amount: 3 } },
  { id: 'oknum', artId: 'insider', name: 'Kak Dimas Data', description: '×1.35 pengali. Hitungan dingin.', cost: 9, effect: { kind: 'xmult_flat', amount: 1.35 } },
  { id: 'anak-pejabat', artId: 'banker', name: 'Bu Sinta Koperasi', description: 'Semua harga Pasar Bersama 40% lebih murah.', cost: 7, effect: { kind: 'shop_discount', amount: 0.6 } },
  { id: 'bos-proyek', artId: 'power-player', name: 'Mas Arif Karya', description: '+25 chip untuk tiap aset Industri & Inovasi.', cost: 6, effect: { kind: 'chips_per_group', group: 'INNOVATION', amount: 25 } },
  { id: 'juragan-kos', artId: 'heritage-trust', name: 'Ibu Mira Hunian', description: '+20 chip untuk tiap aset Hunian.', cost: 6, effect: { kind: 'chips_per_group', group: 'RESIDENTIAL', amount: 20 } },
  { id: 'sultan-andara', artId: 'blue-chip', name: 'Kak Naya Niaga', description: '×2 untuk setiap aset Komersial.', cost: 10, effect: { kind: 'xmult_per_group', group: 'COMMERCIAL', amount: 2 } },
  { id: 'tukang-palak', artId: 'lone-wolf', name: 'Pak Joko Usaha', description: '+4 pengali untuk tiap aset Komersial.', cost: 6, effect: { kind: 'mult_per_group', group: 'COMMERCIAL', amount: 4 } },
  { id: 'pak-rt', artId: 'green-corridor', name: 'Pak RT', description: 'Batas bunga naik menjadi $10.', cost: 5, effect: { kind: 'interest_cap', amount: 10 } },
  { id: 'investor-bodong', artId: 'diversifier', name: 'Bu Laras Strategi', description: '×2.25 pada Straight Flush.', cost: 8, effect: { kind: 'xmult_per_hand', hand: 'STRAIGHT_FLUSH', amount: 2.25 } },
  { id: 'raja-kavling', artId: 'red-baron', name: 'Pak Wira Kawasan', description: '×1.35 pengali untuk tiap aset Hunian.', cost: 8, effect: { kind: 'xmult_per_group', group: 'RESIDENTIAL', amount: 1.35 } },
  { id: 'ibu-ibu-arisan', artId: 'heritage-trust', name: 'Ibu-Ibu Arisan', description: '+70 chip pada Pair.', cost: 5, effect: { kind: 'chips_for_hand', hand: 'PAIR', amount: 70 } },
  { id: 'mafia-parkir', artId: 'lone-wolf', name: 'Mbak Rosi Mobilitas', description: '×1.8 pengali saat hanya memainkan satu kartu.', cost: 5, effect: { kind: 'xmult_hand_size', size: 1, amount: 1.8 } },
  { id: 'bandar-tol', artId: 'rail-magnate', name: 'Pak Adi Transit', description: '+3 pengali untuk tiap aset Infrastruktur.', cost: 7, effect: { kind: 'mult_per_group', group: 'INFRASTRUCTURE', amount: 3 } },
  { id: 'pengusaha-kafe', artId: 'green-corridor', name: 'Pengusaha Kafe', description: '+22 chip untuk tiap aset Komersial.', cost: 6, effect: { kind: 'chips_per_group', group: 'COMMERCIAL', amount: 22 } },
  { id: 'penguasa-sudirman', artId: 'green-corridor', name: 'Penguasa Sudirman', description: '+4 pengali untuk tiap aset Komersial.', cost: 7, effect: { kind: 'mult_per_group', group: 'COMMERCIAL', amount: 4 } },
  { id: 'tuan-tanah', artId: 'blue-chip', name: 'Bu Tania Tata Ruang', description: '×2 pengali pada Full House.', cost: 9, effect: { kind: 'xmult_per_hand', hand: 'FULL_HOUSE', amount: 2 } },
  { id: 'pialang-saham', artId: 'banker', name: 'Pak Bayu Finansial', description: '×1.6 pengali.', cost: 8, effect: { kind: 'xmult_flat', amount: 1.6 } },
  { id: 'bos-pelabuhan', artId: 'rail-magnate', name: 'Kak Raka Pelabuhan', description: '+30 chip untuk tiap aset Infrastruktur.', cost: 7, effect: { kind: 'chips_per_group', group: 'INFRASTRUCTURE', amount: 30 } },
  { id: 'sultan-kontainer', artId: 'power-player', name: 'Mbak Sasa Energi', description: '+45 chip untuk tiap aset Infrastruktur.', cost: 6, effect: { kind: 'chips_per_group', group: 'INFRASTRUCTURE', amount: 45 } },
  { id: 'ibu-cosplay', artId: 'diversifier', name: 'Ibu Cosplay', description: '×1.9 pengali pada Flush.', cost: 8, effect: { kind: 'xmult_per_hand', hand: 'FLUSH', amount: 1.9 } },
  { id: 'raja-petak', artId: 'red-baron', name: 'Raja Petak', description: '+90 chip pada Two Pair.', cost: 6, effect: { kind: 'chips_for_hand', hand: 'TWO_PAIRS', amount: 90 } },
  { id: 'kolektor-ruko', artId: 'blue-chip', name: 'Kolektor Ruko', description: '×1.5 pengali untuk tiap aset Komersial.', cost: 9, effect: { kind: 'xmult_per_group', group: 'COMMERCIAL', amount: 1.5 } },
  { id: 'juragan-bali', artId: 'green-corridor', name: 'Juragan Bali', description: '+24 chip untuk tiap aset Hunian.', cost: 6, effect: { kind: 'chips_per_group', group: 'RESIDENTIAL', amount: 24 } },
];

/**
 * A contract is always a meaningful investment. Conditional effects form the
 * build; the visible core multiplier makes buying into it compound over a run.
 */
const TYCOON_CORE_MULTIPLIER = 1.39;

export const TYCOONS: Tycoon[] = TYCOON_ROSTER.map((tycoon) => ({
  ...tycoon,
  cost: Math.max(3, Math.floor(tycoon.cost * 0.6)),
  xmult: tycoon.xmult ?? TYCOON_CORE_MULTIPLIER,
  description: `${tycoon.description} Bonus tetap ×${TYCOON_CORE_MULTIPLIER}.`,
}));
