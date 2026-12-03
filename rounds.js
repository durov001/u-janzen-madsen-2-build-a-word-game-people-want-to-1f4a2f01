// The round state machine: three rounds, one rack each, one scale to balance.
// Every number the HUD shows comes from this state object — nothing is decorative.
// The renderer reads `state`; only the functions here write it.

import {
  CELEBRATE_SECONDS, MIN_WORD, PERFECT_MULTIPLIER, ROUNDS, ROUND_END_SECONDS,
  SCALE, SCORE_PER_WEIGHT, SWAPS_PER_ROUND,
} from './config.js';
import { isWord } from './dictionary.js';
import { dealRoundRack } from './rack.js';
import { randomInt } from './random.js';
import { difference, letterWeight, wordWeight } from './weights.js';

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

/** The two words sitting on the pans, as plain strings. */
export function leftWord(state) {
  return state.leftTiles.map((tile) => tile.letter).join('');
}

export function rightWord(state) {
  return state.rightTiles.map((tile) => tile.letter).join('');
}

export function leftWeight(state) {
  return wordWeight(leftWord(state));
}

export function rightWeight(state) {
  return wordWeight(rightWord(state));
}

/** How far the pans are from level right now; 0 is balanced. */
export function offBy(state) {
  return Math.abs(difference(leftWord(state), rightWord(state)));
}

/** A fresh game: title screen, no round started, score zero. */
export function createGame(random) {
  const game = {
    random,
    state: {
      screen: 'title',
      paused: false,
      time: 0,
      roundIndex: 0,
      target: ROUNDS[0].target,
      timeLeft: ROUNDS[0].seconds,
      rack: [],
      solutionPair: null,
      selected: null,
      leftTiles: [],
      rightTiles: [],
      history: [],
      swapsLeft: SWAPS_PER_ROUND,
      perfect: true,
      streak: 1,
      score: 0,
      bestBalance: 0,
      failedRounds: 0,
      balancedPairs: [],
      feedback: { kind: 'info', text: 'TWO WORDS. ONE WEIGHT.', sub: 'Build a word on each pan. Equal weight wins the round.' },
      popup: null,
      particles: [],
      celebrate: 0,
      roundEnd: 0,
      shake: 0,
      beam: { angle: 0, vel: 0, flash: 0 },
    },
  };
  // Bound methods, so the input layer and the shot stager call game.selectTile(i)
  // instead of threading the game object through every call site.
  game.selectTile = (rackIndex) => selectTile(game, rackIndex);
  game.selectLetter = (letter) => selectLetter(game, letter);
  game.placeSelected = (side) => placeSelected(game, side);
  game.removePanTile = (side, index) => removePanTile(game, side, index);
  game.undoLast = () => undoLast(game);
  game.swapSelected = () => swapSelected(game);
  game.submitBalance = () => submitBalance(game);
  game.startGame = () => startGame(game);
  game.startRound = (index) => startRound(game, index);
  game.tick = (dt) => tick(game, dt);
  return game;
}

function setFeedback(state, kind, text, sub) {
  state.feedback = { kind, text, sub };
}

/** Deal round `index` and open it: fresh rack, empty pans, full clock, one swap. */
export function startRound(game, index) {
  const state = game.state;
  const dealt = dealRoundRack(index, game.random);
  state.roundIndex = index;
  state.target = ROUNDS[index].target;
  state.timeLeft = ROUNDS[index].seconds;
  state.rack = dealt ? dealt.rack : [];
  state.solutionPair = dealt ? dealt.pair : null;
  state.selected = null;
  state.leftTiles = [];
  state.rightTiles = [];
  state.history = [];
  state.swapsLeft = SWAPS_PER_ROUND;
  state.perfect = true;
  state.celebrate = 0;
  state.roundEnd = 0;
  state.shake = 0;
  state.screen = 'play';
  setFeedback(
    state, 'round',
    `ROUND ${index + 1} OF 3 — BALANCE AT ${state.target} OR MORE`,
    'Click a tile, then a pan — or press L / R. ENTER checks it.',
  );
}

/** Start from the title screen: round 1, streak x1, score kept from last game. */
export function startGame(game) {
  const state = game.state;
  state.score = 0;
  state.streak = 1;
  state.bestBalance = 0;
  state.failedRounds = 0;
  state.balancedPairs = [];
  state.particles = [];
  state.popup = null;
  startRound(game, 0);
}

/** Move on after a round ends in balance or in a timeout: next round, or the tally. */
export function advanceRound(game) {
  const state = game.state;
  if (state.roundIndex + 1 < ROUNDS.length) startRound(game, state.roundIndex + 1);
  else state.screen = 'over';
}

/** Pick a rack tile up (or put it back down). Only unused tiles can be picked. */
export function selectTile(game, rackIndex) {
  const state = game.state;
  if (state.screen !== 'play' || state.celebrate > 0 || state.roundEnd > 0) return;
  const tile = state.rack[rackIndex];
  if (!tile || tile.used) return;
  state.selected = state.selected === rackIndex ? null : rackIndex;
}

/** Pick the first unused rack tile carrying `letter` — the keyboard way to grab a tile. */
export function selectLetter(game, letter) {
  const state = game.state;
  const index = state.rack.findIndex((tile) => !tile.used && tile.letter === letter);
  if (index !== -1) selectTile(game, index);
}

/**
 * Place the selected tile on a pan. The beam tips at once: the pan weights, the
 * OFF BY readout and the beam angle are all computed from the same placed tiles.
 */
export function placeSelected(game, side) {
  const state = game.state;
  if (state.screen !== 'play' || state.celebrate > 0 || state.roundEnd > 0) return false;
  if (state.selected === null) {
    setFeedback(state, 'info', 'PICK A TILE FIRST', 'Click a letter in the rack — then click a pan.');
    return false;
  }
  const tile = state.rack[state.selected];
  if (!tile || tile.used) return false;
  tile.used = true;
  const placed = { letter: tile.letter, weight: tile.weight, rackIndex: state.selected };
  if (side === 'left') state.leftTiles.push(placed);
  else state.rightTiles.push(placed);
  state.history.push({ rackIndex: state.selected, side });
  state.selected = null;
  return true;
}

/** Take one placed tile back off a pan and return it to the rack. */
export function removePanTile(game, side, index) {
  const state = game.state;
  if (state.screen !== 'play' || state.celebrate > 0 || state.roundEnd > 0) return false;
  const pan = side === 'left' ? state.leftTiles : state.rightTiles;
  const placed = pan[index];
  if (!placed) return false;
  pan.splice(index, 1);
  state.rack[placed.rackIndex].used = false;
  const at = state.history.findIndex((step) => step.rackIndex === placed.rackIndex && step.side === side);
  if (at !== -1) state.history.splice(at, 1);
  return true;
}

/** Undo the last placement, whatever pan it went to. */
export function undoLast(game) {
  const state = game.state;
  const last = state.history[state.history.length - 1];
  if (!last) return false;
  const pan = last.side === 'left' ? state.leftTiles : state.rightTiles;
  return removePanTile(game, last.side, pan.length - 1);
}

/**
 * Swap the selected rack tile for a fresh random letter. One swap per round, and
 * using it costs the perfect-balance double — the game says so on screen.
 */
export function swapSelected(game) {
  const state = game.state;
  if (state.screen !== 'play' || state.celebrate > 0 || state.roundEnd > 0) return false;
  if (state.swapsLeft <= 0) {
    setFeedback(state, 'info', 'NO SWAPS LEFT', 'This round’s one free swap is spent.');
    return false;
  }
  if (state.selected === null) {
    setFeedback(state, 'info', 'PICK A TILE TO SWAP', 'Select a rack tile first, then press S.');
    return false;
  }
  const tile = state.rack[state.selected];
  if (!tile || tile.used) return false;
  let letter = ALPHABET[randomInt(game.random, ALPHABET.length)];
  while (letter === tile.letter) letter = ALPHABET[randomInt(game.random, ALPHABET.length)];
  tile.letter = letter;
  tile.weight = letterWeight(letter);
  state.swapsLeft -= 1;
  state.perfect = false;
  state.selected = null;
  setFeedback(state, 'info', `SWAPPED IN ${letter} — WEIGHT ${tile.weight}`, 'Perfect balance is off this round — but it is still winnable.');
  return true;
}

/** A burst of gold sparks from the pans when a balance lands. */
export function spawnBalanceBurst(state) {
  for (let i = 0; i < 42; i += 1) {
    const side = i % 2 === 0 ? SCALE.pivotX - SCALE.beamHalf : SCALE.pivotX + SCALE.beamHalf;
    state.particles.push({
      x: side + (Math.random() - 0.5) * 120,
      y: 300 + (Math.random() - 0.5) * 40,
      vx: (Math.random() - 0.5) * 260,
      vy: -60 - Math.random() * 180,
      life: 0.9 + Math.random() * 0.6,
      size: 3 + Math.random() * 5,
    });
  }
}

// Particles are decoration, never game state, so Math.random is fine for them.

/**
 * The BALANCE check (Enter or the BALANCE button). Equal weight at or above the
 * target wins the round; anything else is readable feedback, never a silent fail.
 */
export function submitBalance(game) {
  const state = game.state;
  if (state.screen !== 'play' || state.celebrate > 0 || state.roundEnd > 0) return 'ignored';
  const left = leftWord(state);
  const right = rightWord(state);
  if (left.length === 0 || right.length === 0) {
    setFeedback(state, 'info', 'BUILD A WORD ON EACH PAN', 'One word left, one word right — both pans must hold a word.');
    return 'empty';
  }
  if (left.length < MIN_WORD || right.length < MIN_WORD) {
    setFeedback(state, 'info', `EACH WORD NEEDS ${MIN_WORD}+ LETTERS`, `"${left}" and "${right}" are too short to weigh.`);
    return 'short';
  }
  if (!isWord(left)) {
    returnTilesToRack(state, 'left');
    setFeedback(state, 'invalid', `NOT IN THE DICTIONARY — ${left}`, 'Its letters are back in the rack.');
    return 'invalid';
  }
  if (!isWord(right)) {
    returnTilesToRack(state, 'right');
    setFeedback(state, 'invalid', `NOT IN THE DICTIONARY — ${right}`, 'Its letters are back in the rack.');
    return 'invalid';
  }
  const lw = wordWeight(left);
  const rw = wordWeight(right);
  const diff = lw - rw;
  if (diff !== 0) {
    state.shake = 0.45;
    const heavy = diff > 0 ? 'LEFT' : 'RIGHT';
    setFeedback(state, 'off-by', `OFF BY ${Math.abs(diff)} — ${heavy} PAN HEAVIER`, 'Swap a letter, or rebuild a word, until both pans read the same.');
    return 'off-by';
  }
  if (lw < state.target) {
    setFeedback(state, 'too-light', `EQUAL — BUT TOO LIGHT AT ${lw}`, `Round ${state.roundIndex + 1} needs a balance of ${state.target} or more. Build heavier words.`);
    return 'too-light';
  }
  let points = lw * SCORE_PER_WEIGHT * state.streak;
  const perfect = state.perfect;
  if (perfect) points *= PERFECT_MULTIPLIER;
  state.score += points;
  state.bestBalance = Math.max(state.bestBalance, lw);
  state.balancedPairs.push({ left, right, weight: lw, points, perfect });
  state.streak = Math.min(state.streak + 1, ROUNDS.length);
  state.beam.flash = 1;
  state.celebrate = CELEBRATE_SECONDS;
  state.popup = { text: `+${points} ${perfect ? 'PERFECT BALANCE' : 'BALANCED'}`, t: 0 };
  spawnBalanceBurst(state);
  setFeedback(
    state, 'balanced',
    `BALANCED ${lw} = ${rw} — +${points} PTS`,
    perfect
      ? `Perfect balance: both words from the dealt rack — double points.`
      : `Streak now x${state.streak}. Next round coming up.`,
  );
  return 'balanced';
}

function returnTilesToRack(state, side) {
  const pan = side === 'left' ? state.leftTiles : state.rightTiles;
  for (const placed of pan) state.rack[placed.rackIndex].used = false;
  state.history = state.history.filter((step) => step.side !== side);
  pan.length = 0;
}

/**
 * Advance the clock and the celebration timers. Returns 'timeout' the moment a
 * round's clock hits zero, so the loop can show the failure and move on.
 */
export function tick(game, dt) {
  const state = game.state;
  state.time += dt;
  if (state.beam.flash > 0) state.beam.flash = Math.max(0, state.beam.flash - dt * 1.4);
  if (state.shake > 0) state.shake = Math.max(0, state.shake - dt);
  if (state.popup) {
    state.popup.t += dt;
    if (state.popup.t > 1.8) state.popup = null;
  }
  for (let i = state.particles.length - 1; i >= 0; i -= 1) {
    const p = state.particles[i];
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 320 * dt;
    if (p.life <= 0) state.particles.splice(i, 1);
  }
  if (state.screen !== 'play' || state.paused) return null;
  if (state.celebrate > 0) {
    state.celebrate -= dt;
    if (state.celebrate <= 0) advanceRound(game);
    return null;
  }
  if (state.roundEnd > 0) {
    state.roundEnd -= dt;
    if (state.roundEnd <= 0) advanceRound(game);
    return null;
  }
  state.timeLeft -= dt;
  if (state.timeLeft <= 0) {
    state.timeLeft = 0;
    state.failedRounds += 1;
    state.streak = 1;
    state.roundEnd = ROUND_END_SECONDS;
    setFeedback(state, 'time-up', 'TIME UP — 0 PTS THIS ROUND', 'The pans were uneven when the clock ran out.');
    return 'timeout';
  }
  return null;
}
