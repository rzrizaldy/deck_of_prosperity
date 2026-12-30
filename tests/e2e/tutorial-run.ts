import { gameTarget, identifyHand, scoreHand } from '../../src/game/engine';
import { createRun, gameReducer } from '../../src/game/reducer';
import type { Card, GameState } from '../../src/game/types';

// Real runs for the tutorial recording. Every state comes out of the game's own reducer.
const ids = (cards: Card[]) => cards.map(card => card.instanceId);
const select = (state: GameState, cards: Card[]) => ({ ...state, selectedIds: ids(cards) });

const order = ['RESIDENTIAL', 'COMMERCIAL', 'INNOVATION', 'INFRASTRUCTURE'];
/** Left to right, as the table sorts a hand. */
const shown = (cards: Card[]) => [...cards].sort((a, b) => order.indexOf(a.group) - order.indexOf(b.group) || a.rank - b.rank);

/** The lesson: play a pair, discard five loose cards, then clear the market with a flush. */
export function lesson(seed: number) {
  const start = createRun('trader', seed, false, 'azah');
  const pair = start.player.hand.filter(card => start.player.hand.some(other => other !== card && other.rank === card.rank));
  const paired = gameReducer(select(start, pair), { type: 'PLAYER_PLAY' });
  const count = (group: Card['group']) => paired.player.hand.filter(card => card.group === group).length;
  const keep = paired.player.hand.map(card => card.group).sort((a, b) => count(b) - count(a))[0];
  const loose = shown(paired.player.hand.filter(card => card.group !== keep));
  const redrawn = gameReducer(select(paired, loose), { type: 'PLAYER_DISCARD' });
  const flush = shown(redrawn.player.hand.filter(card => card.group === keep));
  const cleared = gameReducer(select(redrawn, flush), { type: 'PLAYER_PLAY' });
  if (pair.length !== 2 || loose.length !== 5 || identifyHand(flush) !== 'FLUSH' ||
      cleared.player.score < gameTarget(cleared)) throw new Error('This seed no longer teaches the lesson');
  const banked = gameReducer(cleared, { type: 'BANK' });
  const shop = gameReducer(banked, { type: 'CHOOSE_PROJECT', projectId: banked.projectOffer![0] });
  return { start, pair, paired, loose, redrawn, flush, cleared, shop };
}

function hands(cards: Card[]) {
  const all: Card[][] = [];
  for (let mask = 1; mask < 1 << cards.length; mask++) {
    const pick = cards.filter((_, i) => mask & 1 << i);
    if (pick.length <= 5) all.push(pick);
  }
  return all;
}

/** Plays whole runs with a simple greedy player until one city reaches the last market. */
export function grownCity(): GameState {
  for (let seed = 1; seed < 400; seed++) {
    let state = createRun('casual', seed, false, 'azah');
    while (state.phase === 'playing' || state.phase === 'shop') {
      if (state.round === 8) return state;
      if (state.phase === 'shop') {
        if (state.projectOffer) state = gameReducer(state, { type: 'CHOOSE_PROJECT', projectId: state.projectOffer[0] });
        for (const { id } of state.shop!.tycoons) state = gameReducer(state, { type: 'BUY_TYCOON', tycoonId: id });
        state = gameReducer(state, { type: 'NEXT_ROUND' });
        continue;
      }
      const now = state;
      const total = (cards: Card[]) => scoreHand(cards, now.player.tycoons, now).total;
      const best = hands(now.player.hand).reduce((a, b) => total(b) > total(a) ? b : a);
      const needed = (gameTarget(now) - now.player.score) / now.player.handsLeft;
      if (total(best) < needed && now.player.discardsLeft) {
        const group = now.player.hand.map(card => card.group).sort((a, b) =>
          now.player.hand.filter(c => c.group === b).length - now.player.hand.filter(c => c.group === a).length)[0];
        const loose = now.player.hand.filter(card => card.group !== group).slice(0, 5);
        if (loose.length) { state = gameReducer(select(now, loose), { type: 'PLAYER_DISCARD' }); continue; }
      }
      state = gameReducer(select(now, best), { type: 'PLAYER_PLAY' });
    }
  }
  throw new Error('No run reached the last market');
}
