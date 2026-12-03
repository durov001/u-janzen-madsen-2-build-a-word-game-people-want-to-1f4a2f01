// Shared Canvas 2D helpers: the only drawing primitives the other render
// modules use. No game state lives here — just paths, text and panels.

import { FONT } from './config.js';

/** A rounded-rectangle path, left open for the caller to fill or stroke. */
export function roundRectPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** One line of text: size in logical pixels, weight 700 bold by default. */
export function text(ctx, str, x, y, size, color, weight = 700, align = 'center', font = FONT) {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

/** A clock reading: 60 seconds left prints as 1:00, 23 as 0:23. */
export function formatTime(seconds) {
  const total = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}

/** A dark rounded panel with a teal edge — the HUD's one container shape. */
export function panel(ctx, x, y, w, h, fill, edge) {
  roundRectPath(ctx, x, y, w, h, 12);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = edge;
  ctx.stroke();
}

/** Deterministic speckle: the same dots every frame, no Math.random in the painter. */
export function speckle(ctx, seed, count, x0, y0, x1, y1, alpha, size) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < count; i += 1) {
    const h = (seed * 2654435761 + i * 40503) >>> 0;
    const x = x0 + ((h % 1000) / 1000) * (x1 - x0);
    const y = y0 + (((h >>> 10) % 1000) / 1000) * (y1 - y0);
    ctx.fillRect(x, y, size, size);
  }
  ctx.restore();
}
