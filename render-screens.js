// The three screens, composed from the scene / scale / HUD modules: the title
// poster over a live scale mid-swing, the play screen, and the tally. Each
// screen is one composition job — no drawing primitives live here.

import { PALETTE, SCALE_SHOTS } from './config.js';
import { WORDS } from './dictionary.js';
import { panel, text } from './render-primitives.js';
import { drawBench } from './render-scene.js';
import { drawScale } from './render-scale.js';
import {
  drawButtons, drawCaption, drawFeedbackBanner, drawParticles, drawPopup,
  drawRack, drawStatStrip, drawTopBar,
} from './render-hud.js';

/** The cover: title over the scale, framed big, with the complete rule. */
export function drawTitleScreen(ctx, state, best) {
  // The title sits over a live scale mid-swing: the demo state behind it.
  drawBench(ctx);
  const cover = SCALE_SHOTS.cover;
  drawScale(ctx, state, cover.pivotY, cover.beamHalf, true,
    { panDrop: cover.panDrop, zoom: cover.zoom });
  // Dim the scene behind the title block so the letters stay readable.
  const dim = ctx.createLinearGradient(0, 0, 0, 210);
  dim.addColorStop(0, 'rgba(15, 52, 64, 0.88)');
  dim.addColorStop(1, 'rgba(15, 52, 64, 0)');
  ctx.fillStyle = dim;
  ctx.fillRect(0, 0, 1280, 210);
  text(ctx, 'WORDSCALE', 640, 78, 96, PALETTE.text, 800);
  text(ctx, 'TWO WORDS. ONE WEIGHT. BALANCE THE SCALE.', 640, 148, 26, PALETTE.amber, 800);
  // A best of 0 is a fresh profile, not a number — the counts line drops it.
  const shownBest = Math.max(best, state.score);
  const counts = `${WORDS.length.toLocaleString('en-US')} WORDS · 26 LETTERS · 3 ROUNDS · 1 SCALE`
    + (shownBest > 0 ? ` · BEST ${shownBest}` : '');
  text(ctx, counts, 640, 180, 21, PALETTE.muted, 700);
  // Worked example, with the real numbers from the demo state — and the whole
  // rule in one line: build two words, match the weights, reach the target.
  panel(ctx, 220, 556, 840, 76, 'rgba(18, 48, 58, 0.94)', PALETTE.amber);
  text(ctx, 'WORKED EXAMPLE — CAT 5 vs PIG 6 · OFF BY 1', 640, 578, 22, PALETTE.amber, 800);
  text(ctx, 'Build two valid words from your rack. Match their weights and reach the round target.', 640, 606, 18, PALETTE.text, 600);
  const pulse = 0.65 + 0.35 * Math.sin(state.time * 3.2);
  ctx.save();
  ctx.globalAlpha = pulse;
  text(ctx, 'PRESS SPACE OR CLICK TO PLAY', 640, 668, 26, PALETTE.text, 800);
  ctx.restore();
  text(ctx, 'CLICK A TILE · CLICK A PAN (L / R) · ENTER = BALANCE · BKSP = UNDO · S = SWAP · P = PAUSE', 640, 700, 22, PALETTE.muted, 600);
}

/** Normal play: HUD, scale, banner, rack, buttons. No HOW TO PLAY strip — the
 * buttons and the one control line already say how to play. */
export function drawPlayScreen(ctx, state, best) {
  drawTopBar(ctx, state, best);
  drawStatStrip(ctx, state);
  drawBench(ctx);
  const play = SCALE_SHOTS.play;
  drawScale(ctx, state, play.pivotY, play.beamHalf, true,
    { panDrop: play.panDrop, zoom: play.zoom });
  drawCaption(ctx, state);
  drawFeedbackBanner(ctx, state);
  drawRack(ctx, state);
  drawButtons(ctx, state);
  drawPopup(ctx, state);
  drawParticles(ctx, state);
  if (state.paused) {
    ctx.fillStyle = 'rgba(10, 30, 36, 0.72)';
    ctx.fillRect(0, 0, 1280, 720);
    panel(ctx, 440, 300, 400, 120, PALETTE.panel, PALETTE.panelEdge);
    text(ctx, 'PAUSED', 640, 340, 40, PALETTE.text, 800);
    text(ctx, 'PRESS P OR CLICK TO KEEP PLAYING', 640, 382, 17, PALETTE.muted, 700);
  }
}

/** The tally: the scale at rest with a known brass mass on each pan, and the
 * three balanced pairs. The old duplicate summary line under BEST · TOTAL is
 * gone — it repeated the line above it word for word. */
export function drawTallyScreen(ctx, state, best) {
  drawTopBar(ctx, state, best);
  // The scale at rest, level, behind the results — measuring, with a 22 mass
  // on each pan, not standing empty.
  drawBench(ctx);
  const tally = SCALE_SHOTS.tally;
  drawScale(ctx, state, tally.pivotY, tally.beamHalf, false,
    { panDrop: tally.panDrop, zoom: tally.zoom, counterweight: state.bestBalance || null });
  const balancedCount = state.balancedPairs.length;
  const title = balancedCount === 3 ? 'ALL THREE ROUNDS BALANCED!' : `${balancedCount} OF 3 ROUNDS BALANCED`;
  text(ctx, title, 640, 96, 40, PALETTE.green, 800);
  text(ctx, 'THE SCALE REMEMBERS EVERY BALANCE', 640, 128, 20, PALETTE.muted, 700);
  panel(ctx, 240, 345, 800, 295, 'rgba(18, 48, 58, 0.95)', PALETTE.panelEdge);
  text(ctx, 'BALANCED PAIRS', 640, 375, 20, PALETTE.muted, 800);
  const rows = [
    ['ROUND 1 · 10', state.balancedPairs[0]],
    ['ROUND 2 · 16', state.balancedPairs[1]],
    ['ROUND 3 · 22', state.balancedPairs[2]],
  ];
  rows.forEach(([label, pair], i) => {
    const y = 411 + i * 44;
    text(ctx, label, 270, y, 20, PALETTE.muted, 700, 'left');
    if (pair) {
      text(ctx, `${pair.left} ${pair.weight} = ${pair.right} ${pair.weight}`, 640, y, 22, PALETTE.text, 800);
      text(ctx, `+${pair.points} PTS${pair.perfect ? ' · PERFECT' : ''}`, 1010, y, 20, PALETTE.amber, 800, 'right');
    } else {
      text(ctx, 'NOT BALANCED — 0 PTS', 640, y, 20, PALETTE.red, 700);
    }
  });
  text(ctx, `BEST BALANCE ${state.bestBalance} · TOTAL ${state.score}`, 640, 555, 30, PALETTE.amber, 800);
  const pulse = 0.65 + 0.35 * Math.sin(state.time * 3.2);
  ctx.save();
  ctx.globalAlpha = pulse;
  text(ctx, 'PRESS SPACE OR CLICK TO PLAY AGAIN', 640, 668, 24, PALETTE.text, 800);
  ctx.restore();
}
