import type { ProjectId } from './game/types';
import { publicAsset } from './publicAsset';

const art: Record<ProjectId, string> = {
  tod: '47-mrt-jakarta', 'kota-15': '36-kota-baru-parahyangan', kampung: '32-kampung-pelangi',
  superblok: '12-scbd', 'pasar-malam': '03-kafe-kota-tua', polder: '41-pdam-jatiluhur',
  cfd: '11-senopati', 'pasar-tumpah': '01-pasar-beringharjo', rusun: '38-rusun-pasar-rumput',
  'ring-road': '52-trans-sumatra', sentra: '06-malioboro', 'kota-baru': '31-komplek-cibubur',
};
export const projectArt = (id: ProjectId) => publicAsset(`assets/cards/${art[id]}.${import.meta.env.PROD ? 'webp' : 'png'}`);
