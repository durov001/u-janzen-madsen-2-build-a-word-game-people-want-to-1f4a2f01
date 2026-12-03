// Letter and word arithmetic: the whole game is addition. Pure functions, no state,
// so the rack generator, the round scorer and the scale physics all agree on a number.

import { LETTER_WEIGHTS } from './config.js';

/** The weight printed on one tile: A=1, B=3, ... Q=10, Z=10 (Scrabble-style values). */
export function letterWeight(letter) {
  return LETTER_WEIGHTS[letter.toUpperCase()] ?? 0;
}

/** The weight of a whole word: the sum of its letters' weights. CAT is 3+1+3 = 7. */
export function wordWeight(word) {
  let total = 0;
  for (const letter of word.toUpperCase()) total += letterWeight(letter);
  return total;
}

/** How far apart the two pans are: left minus right. Zero means the scale balances. */
export function difference(leftWord, rightWord) {
  return wordWeight(leftWord) - wordWeight(rightWord);
}

/** True when both pans hold words of the same weight (and neither pan is empty). */
export function pansBalance(leftWord, rightWord) {
  return leftWord.length > 0 && rightWord.length > 0 && difference(leftWord, rightWord) === 0;
}
