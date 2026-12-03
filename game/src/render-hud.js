// The HUD: top bar, stat strip, rack tray, feedback banner, caption, buttons,
// popup and particles. Every number comes from game state; the only type that
// survives at thumbnail size is big type, so the smallest HUD text is 18 px
// and the lines that could not survive were deleted, not shrunk (see the
// scorecard): no HOW TO PLAY strip, no counts line in play, no caption on a
// balance (the banner already says it).

import { BUTTONS, CAPTIONS, PALETTE, RACK } from './config.js';
import { leftWeight, leftWord, offBy, rightWeight, rightWord } from './rounds.js';
import { formatTime, panel, roundRectPath, text } from './render-primitives.js';
import { drawTile, rackTileRect } from './render-scale.js';

/** Title left, live score right. Best counts the run in progress too, so a
 * staged shot never shows SCORE 200 next to BEST 0. */
export function drawTopBar(ctx, state, best) {
  const shownBest = Math.max(best, state.score);
  text(ctx, '⚖ WORDSCALE', 28, 24, 24, PALETTE.text, 800, 'left');
  text(ctx, `SCORE ${state.score} · BEST ${shownBest}`, 1252, 24, 21, PALETTE.amber, 800, 'right');
}

/** Eight live cells: round, target, time, streak, score, both pans, OFF BY. */
export function drawStatStrip(ctx, state) {
  panel(ctx, 24, 48, 1232, 46, 'rgba(18, 48, 58, 0.9)', PALETTE.panelEdge);
  const cells = [
    ['ROUND', `${state.roundIndex + 1} / 3`],
    ['TARGET', `${state.target}+`],
    ['TIME', formatTime(state.timeLeft)],
    ['STREAK', `x${state.streak}`],
    ['SCORE', String(state.score)],
    ['LEFT', String(leftWeight(state))],
    ['RIGHT', String(rightWeight(state))],
    ['OFF BY', String(offBy(state))],
  ];
  const cellW = 1232 / cells.length;
  cells.forEach(([label, value], i) => {
    const cx = 24 + cellW * (i + 0.5);
    const hot = (label === 'OFF BY' && offBy(state) > 0) || (label === 'TIME' && state.timeLeft <= 10);
    const done = label === 'OFF BY' && offBy(state) === 0 && leftWord(state).length > 0;
    text(ctx, label, cx, 59, 18, PALETTE.muted, 700);
    text(ctx, value, cx, 80, 26, done ? PALETTE.green : hot ? PALETTE.red : PALETTE.text, 800);
  });
}

/** The rack tray: used tiles stay visible as desaturated tiles, never ghosts. */
export function drawRack(ctx, state) {
  panel(ctx, 150, RACK.y - 30, 980, RACK.tileH + 34, 'rgba(18, 48, 58, 0.85)', PALETTE.panelEdge);
  const left = state.rack.filter((t) => !t.used).length;
  text(ctx, `RACK — ${left} TILE${left === 1 ? '' : 'S'} LEFT · ${state.swapsLeft} SWAP${state.swapsLeft === 1 ? '' : 'S'} LEFT`, 170, RACK.y - 14, 22, PALETTE.muted, 700, 'left');
  state.rack.forEach((tile, i) => {
    const rect = rackTileRect(i);
    drawTile(ctx, rect.x, rect.y, rect.w, rect.h, tile.letter, tile.weight, {
      alpha: tile.used ? 0.62 : 1,
      dimmed: tile.used,
      lift: state.selected === i ? -10 : 0,
      selected: state.selected === i,
    });
  });
}

/** The one-line verdict under the scale: OFF BY n, BALANCED, NOT IN THE DICTIONARY... */
export function drawFeedbackBanner(ctx, state) {
  const fb = state.feedback;
  const colors = {
    balanced: PALETTE.green, 'off-by': PALETTE.red, invalid: PALETTE.red,
    'too-light': PALETTE.amber, 'time-up': PALETTE.red, round: PALETTE.amber, info: PALETTE.text,
  };
  const color = colors[fb.kind] || PALETTE.text;
  const shakeX = state.shake > 0 ? Math.sin(state.time * 55) * 5 * state.shake : 0;
  panel(ctx, 290 + shakeX, 428, 700, 66, 'rgba(18, 48, 58, 0.92)', color);
  text(ctx, fb.text, 640 + shakeX, 450, fb.kind === 'balanced' ? 30 : 26, color, 800);
  text(ctx, fb.sub, 640 + shakeX, 476, 20, PALETTE.text, 600);
}

/**
 * The story caption under the banner — one line, and none at all on a balance:
 * the banner already celebrates it, and a second sentence over the bench was
 * the third voice in shot 3.
 */
export function drawCaption(ctx, state) {
  if (state.feedback.kind === 'balanced') return;
  const caption = state.feedback.kind === 'too-light' ? CAPTIONS.tooLight
    : state.feedback.kind === 'time-up' ? CAPTIONS.timeUp
    : offBy(state) > 0 && offBy(state) <= 2 && leftWord(state).length > 0 ? CAPTIONS.close
    : CAPTIONS.playing;
  text(ctx, caption, 640, 508, 22, PALETTE.muted, 600);
}

/** BALANCE / UNDO / SWAP buttons, plus the one control line, big enough to read. */
export function drawButtons(ctx, state) {
  for (const [key, btn] of Object.entries(BUTTONS)) {
    const disabled = (key === 'swap' && state.swapsLeft <= 0)
      || (key === 'balance' && (leftWord(state).length === 0 || rightWord(state).length === 0));
    const fill = key === 'balance' ? (disabled ? '#2a4a3a' : PALETTE.greenDark) : '#1d4a55';
    roundRectPath(ctx, btn.x, btn.y, btn.w, btn.h, 9);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = key === 'balance' && !disabled ? PALETTE.green : PALETTE.panelEdge;
    ctx.stroke();
    const label = key === 'swap' ? `SWAP  (S) · ${state.swapsLeft} LEFT` : btn.label;
    text(ctx, label, btn.x + btn.w / 2, btn.y + btn.h / 2 + 1, 19, disabled ? '#7fa39a' : PALETTE.text, 800);
  }
  text(ctx, 'CLICK A TILE · CLICK A PAN · ENTER = BALANCE · BKSP = UNDO', 1252, 695, 20, PALETTE.muted, 600, 'right');
}

/** The rising score popup, high above the beam, clear of the pans and their tags. */
export function drawPopup(ctx, state) {
  if (!state.popup) return;
  const rise = state.popup.t * 46;
  const alpha = Math.max(0, 1 - state.popup.t / 1.8);
  ctx.save();
  ctx.globalAlpha = alpha;
  text(ctx, state.popup.text, 640, 160 - rise, 32, PALETTE.amber, 800);
  ctx.restore();
}

/** Gold sparks from the pans when a balance lands (live animation only). */
export function drawParticles(ctx, state) {
  for (const p of state.particles) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, p.life);
    ctx.fillStyle = '#ffd76a';
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}
