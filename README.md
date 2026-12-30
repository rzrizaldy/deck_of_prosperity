# Deck of Prosperity

A bright Indonesian property-card roguelike about building value together. Play poker-style hands with real Indonesian places, and every card that scores becomes part of a live 3D city that feeds back into your score.

## Play

**[Play Deck of Prosperity](https://deck-of-prosperity.allrize.tech)**

The game is solo: select one to five deed cards, make scoring portfolios, clear eight escalating market targets, then improve the persistent deck at the Community Market.

## Rules

Every market gives an independently shuffled copy of the persistent deck, an eight-card hand, four scoring plays, and three discard actions. Market difficulty only changes published target scores. Scoring is:

`(card chips + chip bonuses) × (base multiplier + multiplier bonuses) × multiplicative effects`

After clearing a target, invite Community Partners, acquire deeds, renovate one deed, curate one deed while the deck remains above the minimum, or reroll the offers.

### City rules

Assets that score are built in the city shown on the table. Three, six and ten different assets of one group raise that district to levels 1, 2 and 3, adding 5, 10 and 15 chips to each scoring card of that group. After markets 1, 3 and 5 the player picks one of three free city projects (`src/game/projects.ts`). Quick duels skip both systems, so existing duel codes score exactly as before.

## Development

```bash
npm install
npm run check
npm run test:e2e
```

The project uses React, TypeScript, Vite, Vitest, and Playwright. Saves are local to the browser; there is no backend, account system, analytics, or online leaderboard.

## Tutorial video

First-time players see **Learn to play** on the menu. The same narrated lesson (under a minute, Indonesian and English, with captions) sits at the top of How to play. Files live in `public/assets/tutorial/`.

## Deployment

`.do/app.yaml` defines a DigitalOcean App Platform static site. It builds with `npm ci && npm run build`, publishes `dist`, and falls back to `index.html` for client-side navigation.

The app reads a plain Git clone URL, so pushing to `main` does not deploy by itself. Release with:

```bash
doctl apps create-deployment 31c6a780-6e84-4400-9365-4b1fe56d6199 --wait
```

## Artwork and audio

The published edition uses new ImageGen-created light prosperity illustration families for all deed cards, Community Partner cards, companions, and the landing backdrop. All interface composition remains code-native for clarity and responsive play. Music and table sounds are recorded files played through Web Audio. Abah and Azah speak with synthetic voices rendered locally by `scripts/render-voice.py`; the lines live in `src/game/callouts.ts`.
