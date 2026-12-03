// Screenshot staging behind ?shot=cover|proofs|signature|progression.
// Every scene is played forward through the REAL rules — real racks dealt from real
// solution pairs, real placements, the real BALANCE check — never a hand-placed
// mock-up. The same seed always gives the same frame.

import { dealRack } from './rack.js';
import { advanceRound, leftWeight, rightWeight, startGame, startRound } from './rounds.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { beamTargetAngle } from './scale.js';

/** Place a whole word on a pan, letter by letter, through the real placement path. */
function placeWord(game, word, side) {
  const state = game.state;
  for (const letter of word) {
    const index = state.rack.findIndex((tile) => !tile.used && tile.letter === letter);
    if (index === -1) throw new Error(`staging: rack has no ${letter} for ${word}`);
    game.selectTile(index);
    if (!game.placeSelected(side)) throw new Error(`staging: could not place ${letter} on ${side}`);
  }
}

/** Play one round to a real balance from a forced solution pair, and advance past it. */
function playBalancedRound(game, roundIndex, left, right) {
  const state = game.state;
  startRound(game, roundIndex);
  state.rack = dealRack([left, right], 14, game.random);
  state.solutionPair = [left, right];
  placeWord(game, left, 'left');
  placeWord(game, right, 'right');
  const result = game.submitBalance();
  if (result !== 'balanced') throw new Error(`staging: ${left}/${right} did not balance (${result})`);
  state.celebrate = 0;
  advanceRound(game);
}

/**
 * The title screen's demo: CAT 5 vs PIG 6, one letter from level, the beam tipped
 * toward the heavier pan. A real rack, real placements, the real angle function.
 */
export function stageCoverDemo(game) {
  const state = game.state;
  startRound(game, 0);
  state.rack = dealRack(['CAT', 'PIG'], 14, game.random);
  state.solutionPair = ['CAT', 'PIG'];
  placeWord(game, 'CAT', 'left');
  placeWord(game, 'PIG', 'right');
  state.beam.angle = beamTargetAngle(leftWeight(state), rightWeight(state));
  state.time = 8;
  state.feedback = {
    kind: 'off-by',
    text: 'OFF BY 1 — RIGHT PAN HEAVIER',
    sub: 'Build two valid words from your rack. Match their weights and reach the round target.',
  };
  state.screen = 'title';
}

/**
 * Set `game` to the named scene and return the screen to draw over it and the best
 * score to show. Names: cover | proofs | signature | progression (anything else
 * is the cover).
 */
export function stageShot(name, game) {
  const state = game.state;
  if (name === 'proofs') {
    startGame(game);
    playBalancedRound(game, 0, 'FISH', 'WOLF');
    // Round 2, mid-word: KAYA 11 on the left pan, JUMBO 16 on the right — OFF BY 5.
    startRound(game, 1);
    state.rack = dealRack(['KAYAK', 'JUMBO'], 14, game.random);
    state.solutionPair = ['KAYAK', 'JUMBO'];
    placeWord(game, 'KAYA', 'left');
    placeWord(game, 'JUMBO', 'right');
    state.timeLeft = 23;
    state.time = 31;
    state.beam.angle = beamTargetAngle(leftWeight(state), rightWeight(state));
    // The popup names the round-1 award AND the current board in one line, so it
    // can never contradict the banner below it: +200 was round 1, OFF BY 5 is now.
    // Short enough to clear the high left-pan tag when the beam tips.
    state.popup = { text: '+200 · OFF BY 5', t: 0.4 };
    // Frozen celebration sparks would read as clutter on a still frame.
    state.particles = [];
    state.feedback = {
      kind: 'off-by',
      text: 'OFF BY 5 — RIGHT PAN HEAVIER',
      sub: 'One more letter on the left pan — or rebuild the right word.',
    };
    return { screen: SCREEN_PLAY, best: state.score };
  }
  if (name === 'signature') {
    startGame(game);
    playBalancedRound(game, 0, 'FISH', 'WOLF');
    playBalancedRound(game, 1, 'KAYAK', 'JUMBO');
    // Round 3, the instant of balance: JACKPOT 22 = HIJACK 22, streak x3, perfect.
    startRound(game, 2);
    state.rack = dealRack(['JACKPOT', 'HIJACK'], 14, game.random);
    state.solutionPair = ['JACKPOT', 'HIJACK'];
    placeWord(game, 'JACKPOT', 'left');
    placeWord(game, 'HIJACK', 'right');
    const result = game.submitBalance();
    if (result !== 'balanced') throw new Error(`staging: signature did not balance (${result})`);
    state.beam.angle = 0;
    state.time = 47;
    // A balance 23 seconds into the round, not at t=0: the clock shows real play.
    state.timeLeft = 37;
    // One celebration only: the banner carries the balance. The popup would be
    // a second voice saying the same thing, and the caption a third.
    state.popup = null;
    // Frozen celebration sparks would read as clutter on a still frame.
    state.particles = [];
    return { screen: SCREEN_PLAY, best: state.score };
  }
  if (name === 'progression') {
    startGame(game);
    playBalancedRound(game, 0, 'FISH', 'WOLF');
    playBalancedRound(game, 1, 'KAYAK', 'JUMBO');
    playBalancedRound(game, 2, 'JACKPOT', 'HIJACK');
    state.time = 63;
    return { screen: SCREEN_OVER, best: state.score };
  }
  // Cover (default): the title screen over the live scale mid-swing.
  stageCoverDemo(game);
  return { screen: SCREEN_TITLE, best: 0 };
}
