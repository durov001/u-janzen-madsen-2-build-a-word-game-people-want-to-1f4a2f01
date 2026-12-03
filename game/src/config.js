// WORDSCALE — every tuning number, colour and layout constant in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Scrabble-style letter weights: the number printed on every tile, and the whole game. */
export const LETTER_WEIGHTS = {
  A: 1, B: 3, C: 3, D: 2, E: 1, F: 4, G: 2, H: 4, I: 1, J: 8, K: 5, L: 1, M: 3,
  N: 1, O: 1, P: 3, Q: 10, R: 1, S: 1, T: 1, U: 1, V: 4, W: 4, X: 8, Y: 4, Z: 10,
};

/** The three rounds: target weight to balance at (or above), seconds on the clock, rack size. */
export const ROUNDS = [
  { target: 10, seconds: 60, rackSize: 14 },
  { target: 16, seconds: 60, rackSize: 14 },
  { target: 22, seconds: 60, rackSize: 14 },
];

/** A word must be at least this long to count on a pan. */
export const MIN_WORD = 3;

/** Score for a balanced round: balanced weight x 10 x streak multiplier. */
export const SCORE_PER_WEIGHT = 10;

/** Perfect balance (no tile swap used this round) doubles the round score. */
export const PERFECT_MULTIPLIER = 2;

/** One free tile swap per round. */
export const SWAPS_PER_ROUND = 1;

/** How long the balance celebration holds before the next round starts (seconds). */
export const CELEBRATE_SECONDS = 1.6;

/** How long a failed round's message holds before the next round starts (seconds). */
export const ROUND_END_SECONDS = 1.4;

/** The scale: pivot, beam half-length, and how far the beam swings per unit of difference. */
export const SCALE = {
  pivotX: 640,
  pivotY: 218,
  beamHalf: 285,
  radiansPerUnit: 0.055,
  maxRadians: 0.42,
  swayAmplitude: 0.018,
};

/** The rack tray: 14 tiles in a row, each with its letter huge and its weight in the corner. */
export const RACK = { x0: 181, y: 586, tileW: 60, tileH: 78, gap: 6 };

/** Scale framing per screen: pivot, beam half-length, pan drop and bowl/tile zoom.
 * The cover frames the scale big (finial to bowl bottom clears a third of the
 * 720 px frame); play keeps the tipped left bowl clear of the feedback banner;
 * the tally keeps the bowls clear of the results panel. */
export const SCALE_SHOTS = {
  cover: { pivotY: 235, beamHalf: 350, panDrop: 150, zoom: 1.2 },
  play: { pivotY: 205, beamHalf: 300, panDrop: 96, zoom: 1.1 },
  tally: { pivotY: 185, beamHalf: 300, panDrop: 110, zoom: 1.15 },
};

/** On-screen buttons, in logical coordinates (input and render share these). */
export const BUTTONS = {
  balance: { x: 48, y: 678, w: 190, h: 34, label: 'BALANCE  (Enter)' },
  undo: { x: 250, y: 678, w: 130, h: 34, label: 'UNDO  (Bksp)' },
  swap: { x: 392, y: 678, w: 185, h: 34, label: 'SWAP  (S)' },
};

/** The bench the scale stands on, and the pan bowls. */
export const BENCH_Y = 522;
export const PAN_DROP = 96;

export const PALETTE = {
  skyTop: '#0f3440',
  skyMid: '#1d5c57',
  skyLow: '#e8b64c',
  glow: '#f2c94c',
  shelf: '#14343c',
  benchTop: '#8a5c33',
  benchSide: '#5a3a20',
  benchLine: '#4a2f18',
  brass: '#d9a441',
  brassDark: '#8a6420',
  copper: '#c97b2e',
  copperDark: '#7e4a16',
  chain: '#e8d9a8',
  tileFaceTop: '#fff6da',
  tileFaceBottom: '#f0cf8a',
  tileEdge: '#a87c2e',
  tileInk: '#2b2118',
  tileSelected: '#ffe9a8',
  panel: '#12303a',
  panelEdge: '#2a6b63',
  text: '#fff6e0',
  muted: '#b9d3c9',
  ink: '#2b2118',
  green: '#37c978',
  greenDark: '#1d7a45',
  red: '#e5534b',
  redDark: '#8f2b24',
  amber: '#f2c94c',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'wordscale.best';

/** Story caption lines, one per situation; the renderer picks by state, never decorates. */
export const CAPTIONS = {
  title: 'The scale holds its breath — one letter will tip it.',
  playing: 'Build TWO words that weigh the same — the beam tells you how close you are.',
  close: 'Nearly level! One letter tips it — swap a tile or rebuild a word.',
  balanced: 'The beam hangs level. Perfect balance!',
  tooLight: 'Equal — but lighter than the target. Build heavier words.',
  timeUp: 'The clock ran out with the pans uneven.',
};
