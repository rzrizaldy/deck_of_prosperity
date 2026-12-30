import { readdir, rm } from 'node:fs/promises';
import sharp from 'sharp';
import { fileURLToPath } from 'node:url';

// Only touch Vite's disposable output. Keep the source PNGs for future artwork.
const assets = new URL('../dist/assets/', import.meta.url);
const cards = (await readdir(new URL('cards/', assets))).filter(file => /^\d{2}-.*\.png$/.test(file));
if (cards.length !== 52) throw new Error('Expected the full 52-card illustration set');
async function convertCards() {
  while (cards.length) {
    const name = cards.pop();
    const source = new URL('cards/' + name, assets);
    await sharp(fileURLToPath(source)).resize({ width: 800, withoutEnlargement: true })
      .webp({ quality: 89, effort: 5 }).toFile(fileURLToPath(new URL('cards/' + name.replace(/png$/, 'webp'), assets)));
    await rm(source);
  }
}
await Promise.all(Array.from({ length: 4 }, convertCards));
for (const file of ['generated/prosperity-archipelago.png', 'generated/prosperity-home-pixel.png', 'title-prosperity.png', 'companions/abah.png', 'companions/azah.png',
  'generated/deck-of-capitalist-card-catalog.png', 'generated/bankruptcy-jakarta.webp',
  'generated/victory-jakarta.webp', 'logo-prosperity-emblem-pixel.png', 'logo-prosperity-emblem.png',
  'title.png', 'sfx', 'classes']) {
  await rm(new URL(file, assets), { force: true, recursive: true });
}
// Never distribute the archived noir art in the daylight game.
for (const dir of ['cards', 'companions']) {
  for (const name of await readdir(new URL(dir + '/', assets))) {
    const keep = dir === 'cards' ? /^\d{2}-.*\.webp$/.test(name)
      : ['abah.webp', 'azah.webp'].includes(name);
    if (!keep) await rm(new URL(dir + '/' + name, assets));
  }
}

// The runtime uses two portrait atlases. Omit the archived helper artwork.
await rm(new URL('../dist/assets/tycoons/', import.meta.url), { recursive: true, force: true });
await rm(new URL('../dist/README.md', import.meta.url), { force: true });
