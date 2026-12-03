// A small seeded random number generator (mulberry32): the same seed gives the same
// rack and the same staged screenshot, which is what makes the game repeatable.

export function createRandom(seed) {
  let a = seed | 0;
  return function random() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A random integer in [0, n): the one helper every shuffle and pick goes through. */
export function randomInt(random, n) {
  return Math.floor(random() * n);
}

/** Fisher-Yates shuffle, in place, driven by the seeded generator. */
export function shuffle(random, items) {
  for (let i = items.length - 1; i > 0; i -= 1) {
    const j = randomInt(random, i + 1);
    const held = items[i];
    items[i] = items[j];
    items[j] = held;
  }
  return items;
}

/** One random element of a list, or null when the list is empty. */
export function pick(random, items) {
  if (items.length === 0) return null;
  return items[randomInt(random, items.length)];
}
