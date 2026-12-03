// WORDSCALE renderer — orchestration only. The drawing lives in single-job
// modules: render-primitives (paths/text/panels), render-scene (room, bench,
// vignette), render-scale (the scale, pans and tiles), render-hud (top bar,
// stat strip, rack, banner, caption, buttons, popup, particles) and
// render-screens (the three screen compositions). This file only owns the
// canvas transform, the screen switch and the shared screen constants, and
// re-exports the two rect helpers the input layer hit-tests against.

import { FIELD } from './config.js';
import { drawBackdrop, drawVignette } from './render-scene.js';
import { drawPlayScreen, drawTallyScreen, drawTitleScreen } from './render-screens.js';

export { panTileRects, rackTileRect } from './render-scale.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';
export const SCREEN_PAUSED = 'paused';

/** Create the renderer for a canvas: scales the fixed 1280x720 field to the window. */
export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.floor(canvas.clientWidth * dpr);
    const h = Math.floor(canvas.clientHeight * dpr);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
  }

  function draw(state, screen, best) {
    resize();
    const scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
    const ox = (canvas.width - FIELD.width * scale) / 2;
    const oy = (canvas.height - FIELD.height * scale) / 2;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#0a1e24';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(scale, 0, 0, scale, ox, oy);
    if (state.shake > 0) {
      ctx.translate(Math.sin(state.time * 55) * 4 * state.shake, 0);
    }
    drawBackdrop(ctx, state);
    if (screen === SCREEN_TITLE) drawTitleScreen(ctx, state, best);
    else if (screen === SCREEN_OVER) drawTallyScreen(ctx, state, best);
    else drawPlayScreen(ctx, state, best);
    drawVignette(ctx);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }

  return { draw };
}
