// Rack dealing by reverse generation: pick the solution first, then deal its letters.
// A rack is NEVER random and hoped to be solvable — it is dealt FROM a pair of
// equal-weight words, so a solution always exists in the player's hand.

import { ROUNDS } from './config.js';
import { wordsOfWeight } from './dictionary.js';
import { pick, shuffle } from './random.js';
import { letterWeight } from './weights.js';

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

/** One rack tile: its letter, its weight, and whether the player has placed it. */
export function makeTile(letter, weight) {
  return { letter, weight, used: false };
}

/**
 * Pick two different dictionary words that both weigh `target`. The pair is the
 * round's guaranteed solution: deal their letters and the player can always balance.
 */
export function pickBalancedPair(target, random) {
  const candidates = wordsOfWeight(target);
  if (candidates.length < 2) return null;
  const first = pick(random, candidates);
  let second = pick(random, candidates);
  let guard = 0;
  while (second === first && guard < 20) {
    second = pick(random, candidates);
    guard += 1;
  }
  if (second === first) return null;
  return [first, second];
}

/**
 * Deal a rack from a solution pair: every letter of both words, shuffled, plus
 * decoy letters to fill the rack. The solution letters are always all there.
 */
export function dealRack(pair, rackSize, random) {
  const letters = (pair[0] + pair[1]).split('');
  while (letters.length < rackSize) {
    letters.push(ALPHABET[Math.floor(random() * ALPHABET.length)]);
  }
  shuffle(random, letters);
  return letters.map((letter) => makeTile(letter, letterWeight(letter)));
}

/** Deal round `roundIndex` (0-based): pick its pair at the round's target, deal the rack. */
export function dealRoundRack(roundIndex, random) {
  const target = ROUNDS[roundIndex].target;
  const pair = pickBalancedPair(target, random);
  if (!pair) return null;
  return { pair, rack: dealRack(pair, ROUNDS[roundIndex].rackSize, random) };
}
