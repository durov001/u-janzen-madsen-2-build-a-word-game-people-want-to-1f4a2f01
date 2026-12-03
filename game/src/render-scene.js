// The room the scale stands in: gradient backdrop with glow, far shelf
// silhouettes, the wooden bench and table front, and the finishing vignette.
// Nothing here reads game state except the clock (for the hanging tiles' sway).

import { BENCH_Y, FIELD, PALETTE } from './config.js';
import { roundRectPath, speckle, text } from './render-primitives.js';

/** Sky, glow, giant watermark letters, shelves, hanging tiles, grain. */
export function drawBackdrop(ctx, state) {
  const sky = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  sky.addColorStop(0, PALETTE.skyTop);
  sky.addColorStop(0.55, PALETTE.skyMid);
  sky.addColorStop(1, PALETTE.skyLow);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  // Warm glow behind the scale.
  const glow = ctx.createRadialGradient(640, 260, 40, 640, 260, 420);
  glow.addColorStop(0, 'rgba(242, 201, 76, 0.34)');
  glow.addColorStop(1, 'rgba(242, 201, 76, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  // Giant faint letters drifting in the backdrop — the subject is words.
  ctx.save();
  ctx.globalAlpha = 0.06;
  text(ctx, 'W', 120, 300, 260, '#fff6e0', 800);
  text(ctx, 'S', 1160, 320, 260, '#fff6e0', 800);
  text(ctx, 'A', 1080, 130, 150, '#fff6e0', 800);
  ctx.restore();
  // Far silhouettes: workshop shelves with books, left and right.
  ctx.fillStyle = PALETTE.shelf;
  ctx.fillRect(28, 150, 190, 10);
  ctx.fillRect(28, 230, 190, 10);
  ctx.fillRect(1062, 150, 190, 10);
  ctx.fillRect(1062, 230, 190, 10);
  for (let i = 0; i < 9; i += 1) {
    const w = 14 + ((i * 37) % 12);
    ctx.fillRect(36 + i * 21, 150 - 34 - ((i * 13) % 18), w, 34 + ((i * 13) % 18));
    ctx.fillRect(1070 + i * 21, 150 - 30 - ((i * 17) % 20), w, 30 + ((i * 17) % 20));
  }
  for (let i = 0; i < 7; i += 1) {
    const w = 14 + ((i * 29) % 12);
    ctx.fillRect(40 + i * 26, 230 - 30 - ((i * 11) % 16), w, 30 + ((i * 11) % 16));
    ctx.fillRect(1074 + i * 26, 230 - 34 - ((i * 19) % 18), w, 34 + ((i * 19) % 18));
  }
  // Hanging letter tiles on strings, top corners.
  for (const [x, letter, len] of [[250, 'E', 46], [290, 'Q', 70], [1030, 'Z', 62], [990, 'J', 40]]) {
    ctx.strokeStyle = 'rgba(232, 217, 168, 0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, len);
    ctx.stroke();
    ctx.save();
    ctx.translate(x, len + 18);
    ctx.rotate(Math.sin(state.time * 0.8 + x) * 0.06);
    roundRectPath(ctx, -15, -15, 30, 30, 6);
    ctx.fillStyle = 'rgba(255, 246, 218, 0.16)';
    ctx.fill();
    text(ctx, letter, 0, 1, 20, 'rgba(255, 246, 218, 0.5)', 800);
    ctx.restore();
  }
  speckle(ctx, 7, 260, 0, 0, FIELD.width, 520, 0.05, 2);
}

/** The bench the scale stands on, and the table front down to the frame's bottom. */
export function drawBench(ctx) {
  // Contact shadow under the whole bench.
  ctx.save();
  ctx.fillStyle = 'rgba(20, 20, 10, 0.35)';
  ctx.beginPath();
  ctx.ellipse(640, 560, 560, 16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  const wood = ctx.createLinearGradient(0, BENCH_Y, 0, 560);
  wood.addColorStop(0, PALETTE.benchTop);
  wood.addColorStop(1, PALETTE.benchSide);
  ctx.fillStyle = wood;
  ctx.fillRect(0, BENCH_Y, FIELD.width, 38);
  ctx.fillStyle = PALETTE.benchLine;
  for (const y of [534, 546]) ctx.fillRect(0, y, FIELD.width, 2);
  // Grain lines, wavy by design.
  ctx.strokeStyle = 'rgba(74, 47, 24, 0.55)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 7; i += 1) {
    const y = BENCH_Y + 6 + i * 5;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(320, y + 3, 700, y - 3, 1280, y + 2);
    ctx.stroke();
  }
  speckle(ctx, 21, 180, 0, BENCH_Y, FIELD.width, 560, 0.08, 2);
  // The table front fills the frame to the bottom: no empty band under the bench.
  const front = ctx.createLinearGradient(0, 560, 0, FIELD.height);
  front.addColorStop(0, '#6b4423');
  front.addColorStop(1, '#4a2c14');
  ctx.fillStyle = front;
  ctx.fillRect(0, 560, FIELD.width, FIELD.height - 560);
  ctx.fillStyle = 'rgba(40, 24, 10, 0.6)';
  for (let x = 160; x < FIELD.width; x += 160) ctx.fillRect(x, 560, 2, FIELD.height - 560);
  ctx.strokeStyle = 'rgba(74, 47, 24, 0.4)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 5; i += 1) {
    const y = 590 + i * 26;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(320, y + 3, 700, y - 3, 1280, y + 2);
    ctx.stroke();
  }
  speckle(ctx, 33, 220, 0, 560, FIELD.width, FIELD.height, 0.06, 2);
}

/** Soft dark corners and grain over the scene — never over UI text. */
export function drawVignette(ctx) {
  const vig = ctx.createRadialGradient(640, 360, 300, 640, 360, 780);
  vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
  vig.addColorStop(1, 'rgba(0, 0, 0, 0.28)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  speckle(ctx, 99, 500, 0, 0, FIELD.width, FIELD.height, 0.03, 1);
}
