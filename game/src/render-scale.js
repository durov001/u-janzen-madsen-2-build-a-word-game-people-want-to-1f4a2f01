// The subject: the balance scale, its pans and bowls, and the letter tiles
// sitting on them. Geometry comes from config SCALE_SHOTS (one framing per
// screen); the input layer hit-tests against the same rects this module draws,
// through the play framing as its default.

import {
  BENCH_Y, FONT, PALETTE, PAN_DROP, RACK, SCALE, SCALE_SHOTS,
} from './config.js';
import {
  leftWeight, leftWord, offBy, rightWeight, rightWord,
} from './rounds.js';
import { roundRectPath, text } from './render-primitives.js';

/** Rack tile rectangle for rack index `i` — the same rect input hit-tests. */
export function rackTileRect(i) {
  return {
    x: RACK.x0 + i * (RACK.tileW + RACK.gap),
    y: RACK.y,
    w: RACK.tileW,
    h: RACK.tileH,
  };
}

/** Screen position of a pan bowl, from the beam angle and the pivot. */
export function panEnd(state, side, pivotY = SCALE_SHOTS.play.pivotY,
  beamHalf = SCALE_SHOTS.play.beamHalf, panDrop = SCALE_SHOTS.play.panDrop) {
  const dir = side === 'left' ? -1 : 1;
  const angle = state.beam.angle;
  const endX = SCALE.pivotX + dir * Math.cos(angle) * beamHalf;
  const endY = pivotY + dir * Math.sin(angle) * beamHalf;
  return { x: endX, y: endY + panDrop };
}

/** Rectangles of the word tiles sitting on one pan — the same rects input hit-tests. */
export function panTileRects(state, side, pivotY = SCALE_SHOTS.play.pivotY,
  beamHalf = SCALE_SHOTS.play.beamHalf, panDrop = SCALE_SHOTS.play.panDrop,
  zoom = SCALE_SHOTS.play.zoom) {
  const tiles = side === 'left' ? state.leftTiles : state.rightTiles;
  const end = panEnd(state, side, pivotY, beamHalf, panDrop);
  const w = 40 * zoom;
  const gap = 5 * zoom;
  const total = tiles.length * w + Math.max(0, tiles.length - 1) * gap;
  const y = end.y - 56 * zoom;
  return tiles.map((tile, i) => ({
    x: end.x - total / 2 + i * (w + gap),
    y,
    w,
    h: 48 * zoom,
  }));
}

/** One letter tile: a curved, gradient-shaded tile with a bevel edge and a soft shadow. */
export function drawTile(ctx, x, y, w, h, letter, weight, opts = {}) {
  const lift = opts.lift || 0;
  const alpha = opts.alpha ?? 1;
  const selected = opts.selected || false;
  const dimmed = opts.dimmed || false;
  ctx.save();
  ctx.globalAlpha = alpha;
  // Soft drop shadow.
  ctx.fillStyle = 'rgba(20, 16, 8, 0.35)';
  roundRectPath(ctx, x + 3, y + 5 + lift * 0.4, w, h, 12);
  ctx.fill();
  // Face: warm gradient with a darker bevel edge. A used (dimmed) tile keeps a
  // desaturated face and a readable letter instead of fading to the background —
  // the rack must read as stocked, not half-empty.
  const face = ctx.createLinearGradient(x, y + lift, x, y + h + lift);
  if (dimmed) {
    face.addColorStop(0, '#ddd5bd');
    face.addColorStop(1, '#b3a888');
  } else {
    face.addColorStop(0, selected ? PALETTE.tileSelected : PALETTE.tileFaceTop);
    face.addColorStop(1, PALETTE.tileFaceBottom);
  }
  roundRectPath(ctx, x, y + lift, w, h, 12);
  ctx.fillStyle = face;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = dimmed ? '#8a7a55' : PALETTE.tileEdge;
  ctx.stroke();
  // Rim light along the top edge (skipped on dimmed tiles: they sit lower in the light).
  if (!dimmed) {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + 10, y + 3 + lift);
    ctx.lineTo(x + w - 10, y + 3 + lift);
    ctx.stroke();
  }
  const letterSize = Math.min(40, w * 0.62);
  text(ctx, letter, x + w / 2, y + h / 2 - 6 + lift, letterSize,
    dimmed ? '#6f675a' : PALETTE.tileInk, 800);
  text(ctx, String(weight), x + w - 10, y + h - 12 + lift, 18,
    dimmed ? '#8a7a55' : '#7a5a1e', 800);
  if (selected) {
    ctx.lineWidth = 4;
    ctx.strokeStyle = PALETTE.amber;
    roundRectPath(ctx, x - 2, y + lift - 2, w + 4, h + 4, 14);
    ctx.stroke();
  }
  ctx.restore();
}

/** A known brass mass sitting in a pan, stamped with its weight: the tally's
 * scale is measuring, not missing. `value` comes from state (best balance). */
export function drawCounterweight(ctx, end, value, zoom) {
  const z = zoom;
  // Knob on top.
  const knob = ctx.createRadialGradient(end.x - 3, end.y - 46 * z, 2, end.x, end.y - 42 * z, 10 * z);
  knob.addColorStop(0, '#ffe9a8');
  knob.addColorStop(1, PALETTE.brassDark);
  ctx.fillStyle = knob;
  ctx.beginPath();
  ctx.arc(end.x, end.y - 42 * z, 9 * z, 0, Math.PI * 2);
  ctx.fill();
  // Body: a brass disc with a bright top edge, stamped with its weight.
  const body = ctx.createLinearGradient(end.x - 48 * z, end.y - 36 * z, end.x + 48 * z, end.y + 4 * z);
  body.addColorStop(0, '#e8b64c');
  body.addColorStop(0.5, PALETTE.brass);
  body.addColorStop(1, PALETTE.brassDark);
  roundRectPath(ctx, end.x - 48 * z, end.y - 36 * z, 96 * z, 40 * z, 10 * z);
  ctx.fillStyle = body;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(255, 240, 190, 0.6)';
  ctx.stroke();
  ctx.save();
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(90, 50, 10, 0.65)';
  ctx.font = `800 ${Math.round(26 * z)}px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.strokeText(String(value), end.x, end.y - 16 * z);
  ctx.fillStyle = '#fff6e0';
  ctx.fillText(String(value), end.x, end.y - 16 * z);
  ctx.restore();
}

/**
 * The scale itself: post, bezier beam, chains, pans, words on the pans, pan
 * weights. `opts.panDrop` / `opts.zoom` re-frame it per screen (see
 * SCALE_SHOTS); `opts.counterweight` (a weight number) fills empty pans with a
 * known mass instead of leaving them blank.
 */
export function drawScale(ctx, state, pivotY = SCALE_SHOTS.play.pivotY,
  beamHalf = SCALE_SHOTS.play.beamHalf, showWords = true, opts = {}) {
  const pivotX = SCALE.pivotX;
  const angle = state.beam.angle;
  const panDrop = opts.panDrop ?? SCALE_SHOTS.play.panDrop;
  const zoom = opts.zoom ?? SCALE_SHOTS.play.zoom;
  // Contact shadow under the post.
  ctx.save();
  ctx.fillStyle = 'rgba(20, 20, 10, 0.4)';
  ctx.beginPath();
  ctx.ellipse(pivotX, BENCH_Y + 4, 90, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Post: a tapered bezier column with a brass gradient and a rim light.
  const post = ctx.createLinearGradient(pivotX - 16, 0, pivotX + 16, 0);
  post.addColorStop(0, PALETTE.brassDark);
  post.addColorStop(0.45, PALETTE.brass);
  post.addColorStop(1, PALETTE.brassDark);
  ctx.fillStyle = post;
  ctx.beginPath();
  ctx.moveTo(pivotX - 13, BENCH_Y);
  ctx.bezierCurveTo(pivotX - 17, pivotY + 120, pivotX - 9, pivotY + 60, pivotX - 7, pivotY + 12);
  ctx.lineTo(pivotX + 7, pivotY + 12);
  ctx.bezierCurveTo(pivotX + 9, pivotY + 60, pivotX + 17, pivotY + 120, pivotX + 13, BENCH_Y);
  ctx.closePath();
  ctx.fill();
  // Base plinth.
  roundRectPath(ctx, pivotX - 52, BENCH_Y - 12, 104, 16, 7);
  ctx.fillStyle = PALETTE.brassDark;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(255, 240, 190, 0.5)';
  ctx.stroke();
  // Finial ball above the pivot.
  const ball = ctx.createRadialGradient(pivotX - 5, pivotY - 24, 2, pivotX, pivotY - 18, 14);
  ball.addColorStop(0, '#ffe9a8');
  ball.addColorStop(1, PALETTE.brassDark);
  ctx.fillStyle = ball;
  ctx.beginPath();
  ctx.arc(pivotX, pivotY - 18, 12, 0, Math.PI * 2);
  ctx.fill();

  // Beam: a curved bezier silhouette, brass gradient, rim light on top.
  const left = { x: pivotX - Math.cos(angle) * beamHalf, y: pivotY - Math.sin(angle) * beamHalf };
  const right = { x: pivotX + Math.cos(angle) * beamHalf, y: pivotY + Math.sin(angle) * beamHalf };
  const beamGrad = ctx.createLinearGradient(left.x, left.y - 12, right.x, right.y + 12);
  beamGrad.addColorStop(0, '#e8b64c');
  beamGrad.addColorStop(0.5, PALETTE.brass);
  beamGrad.addColorStop(1, '#c98f2e');
  ctx.fillStyle = beamGrad;
  ctx.beginPath();
  ctx.moveTo(left.x, left.y - 7);
  ctx.quadraticCurveTo(pivotX, pivotY - 22, right.x, right.y - 7);
  ctx.lineTo(right.x, right.y + 7);
  ctx.quadraticCurveTo(pivotX, pivotY - 6, left.x, left.y + 7);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 240, 190, 0.7)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(left.x + 6, left.y - 6);
  ctx.quadraticCurveTo(pivotX, pivotY - 20, right.x - 6, right.y - 6);
  ctx.stroke();
  // Pivot cap.
  ctx.fillStyle = PALETTE.brassDark;
  ctx.beginPath();
  ctx.arc(pivotX, pivotY, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath();
  ctx.arc(pivotX, pivotY, 5, 0, Math.PI * 2);
  ctx.fill();

  // Level flash: a soft green glow over the whole scale when the beam is level.
  if (state.beam.flash > 0) {
    ctx.save();
    ctx.globalAlpha = state.beam.flash * 0.35;
    const flash = ctx.createRadialGradient(pivotX, pivotY + 60, 20, pivotX, pivotY + 60, 380);
    flash.addColorStop(0, '#37c978');
    flash.addColorStop(1, 'rgba(55, 201, 120, 0)');
    ctx.fillStyle = flash;
    ctx.fillRect(pivotX - 420, pivotY - 120, 840, 420);
    ctx.restore();
  }

  for (const side of ['left', 'right']) {
    const end = panEnd(state, side, pivotY, beamHalf, panDrop);
    // Chains: two curved lines from the beam end to the bowl rim.
    ctx.strokeStyle = PALETTE.chain;
    ctx.lineWidth = 3;
    for (const dx of [-46 * zoom, 46 * zoom]) {
      ctx.beginPath();
      ctx.moveTo(side === 'left' ? left.x : right.x, side === 'left' ? left.y : right.y);
      ctx.quadraticCurveTo(end.x + dx * 0.7, end.y - 60 * zoom, end.x + dx, end.y - 6);
      ctx.stroke();
    }
    // Chain links as small dots along each chain.
    ctx.fillStyle = '#8a6420';
    for (const dx of [-46 * zoom, 46 * zoom]) {
      for (let i = 1; i <= 4; i += 1) {
        const t = i / 5;
        const cx = (side === 'left' ? left.x : right.x) * (1 - t) + (end.x + dx) * t;
        const cy = (side === 'left' ? left.y : right.y) * (1 - t) + (end.y - 6) * t;
        ctx.beginPath();
        ctx.arc(cx, cy, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // Pan bowl: a bezier bowl, copper gradient, bright rim.
    const halfW = 62 * zoom;
    const depth = 36 * zoom;
    const bowl = ctx.createLinearGradient(end.x - halfW, end.y, end.x + halfW, end.y + depth);
    bowl.addColorStop(0, '#e08a3c');
    bowl.addColorStop(0.5, PALETTE.copper);
    bowl.addColorStop(1, PALETTE.copperDark);
    ctx.fillStyle = bowl;
    ctx.beginPath();
    ctx.moveTo(end.x - halfW, end.y);
    ctx.bezierCurveTo(end.x - halfW + 4, end.y + depth * 0.78, end.x - 30 * zoom, end.y + depth, end.x, end.y + depth);
    ctx.bezierCurveTo(end.x + 30 * zoom, end.y + depth, end.x + halfW - 4, end.y + depth * 0.78, end.x + halfW, end.y);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 220, 160, 0.8)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(end.x - halfW, end.y);
    ctx.lineTo(end.x + halfW, end.y);
    ctx.stroke();
    // Pan contact shadow on the bench below.
    ctx.save();
    ctx.fillStyle = 'rgba(20, 20, 10, 0.22)';
    ctx.beginPath();
    ctx.ellipse(end.x, BENCH_Y + 8, 70, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    if (showWords) {
      // Floating tag above the pan's word.
      const word = side === 'left' ? leftWord(state) : rightWord(state);
      const weight = side === 'left' ? leftWeight(state) : rightWeight(state);
      text(ctx, side === 'left' ? '◀ LEFT PAN' : 'RIGHT PAN ▶', end.x, end.y - 78 * zoom, 22, PALETTE.muted, 800);
      // The word's tiles, sitting in the pan.
      const rects = panTileRects(state, side, pivotY, beamHalf, panDrop, zoom);
      const tiles = side === 'left' ? state.leftTiles : state.rightTiles;
      rects.forEach((rect, i) => drawTile(ctx, rect.x, rect.y, rect.w, rect.h, tiles[i].letter, tiles[i].weight));
      // The pan's weight as a big number ON the bowl, where it rides with the pan
      // and can never slide behind the feedback banner.
      const balanced = word.length > 0 && offBy(state) === 0;
      const color = word.length === 0 ? 'rgba(255, 246, 224, 0.55)' : balanced ? '#b8ffce' : '#fff6e0';
      ctx.save();
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(90, 50, 10, 0.65)';
      ctx.font = `800 ${Math.round(30 * zoom)}px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.strokeText(word.length === 0 ? '—' : String(weight), end.x, end.y + 17 * zoom);
      ctx.fillStyle = color;
      ctx.fillText(word.length === 0 ? '—' : String(weight), end.x, end.y + 17 * zoom);
      ctx.restore();
      // No separate word label under the bowl: the tiles above it already spell
      // the word, and the label would slide behind the feedback banner when the
      // beam tips. The bowl's number is the pan's whole story.
    } else if (opts.counterweight) {
      drawCounterweight(ctx, end, opts.counterweight, zoom);
    }
  }
}
