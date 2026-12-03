// Keyboard and pointer input. One-shot presses (start, balance, undo, swap, pause)
// are queued as bit flags and taken once by the loop, so a press between two frames
// is never lost and never counted twice. Pointer clicks are hit-tested in logical
// coordinates against the rack tiles, the pan tiles, the pans and the buttons.

import { BUTTONS, FIELD } from './config.js';
import { panTileRects, rackTileRect } from './render.js';

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_BALANCE = 4;
export const ACTION_UNDO = 8;
export const ACTION_SWAP = 16;

const CONFIRM = new Set(['Space', 'Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);
const UNDO = new Set(['Backspace', 'Delete']);
const SWAP = new Set(['KeyS']);
const PLACE_LEFT = new Set(['KeyL', 'ArrowLeft']);
const PLACE_RIGHT = new Set(['KeyR', 'ArrowRight']);

function inRect(x, y, rect) {
  return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}

export function createInput(canvas, game) {
  let actions = 0;
  let placeSide = null;

  /** Logical (1280x720) coordinates of a pointer event on the canvas. */
  function toLogical(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * FIELD.width,
      y: ((event.clientY - rect.top) / rect.height) * FIELD.height,
    };
  }

  window.addEventListener('keydown', (event) => {
    if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else if (UNDO.has(event.code)) {
      if (!event.repeat) actions |= ACTION_UNDO;
    } else if (SWAP.has(event.code)) {
      if (!event.repeat) actions |= ACTION_SWAP;
    } else if (PLACE_LEFT.has(event.code)) {
      if (!event.repeat) placeSide = 'left';
    } else if (PLACE_RIGHT.has(event.code)) {
      if (!event.repeat) placeSide = 'right';
    } else if (event.code.startsWith('Key') && event.code.length === 4) {
      if (!event.repeat) game.selectLetter(event.code.slice(3));
    } else {
      return;
    }
    event.preventDefault();
  });

  canvas.addEventListener('pointerdown', (event) => {
    const { x, y } = toLogical(event);
    const state = game.state;
    // Buttons first: they are always on top.
    if (inRect(x, y, BUTTONS.balance)) { actions |= ACTION_BALANCE; return; }
    if (inRect(x, y, BUTTONS.undo)) { actions |= ACTION_UNDO; return; }
    if (inRect(x, y, BUTTONS.swap)) { actions |= ACTION_SWAP; return; }
    // Title and tally screens: any click is a confirm (start / play again).
    if (state.screen !== 'play') { actions |= ACTION_CONFIRM; return; }
    // A placed tile on a pan: click it to take it back to the rack.
    for (const side of ['left', 'right']) {
      const rects = panTileRects(state, side);
      for (let i = 0; i < rects.length; i += 1) {
        if (inRect(x, y, rects[i])) { game.removePanTile(side, i); return; }
      }
    }
    // A rack tile: select it (or deselect it).
    for (let i = 0; i < state.rack.length; i += 1) {
      if (inRect(x, y, rackTileRect(i))) { game.selectTile(i); return; }
    }
    // A pan itself: place the selected tile there.
    const leftPan = { x: 280, y: 250, w: 280, h: 220 };
    const rightPan = { x: 720, y: 250, w: 280, h: 220 };
    if (inRect(x, y, leftPan)) { placeSide = 'left'; return; }
    if (inRect(x, y, rightPan)) { placeSide = 'right'; return; }
    // A stray click in play does nothing — it must never submit a balance by accident.
  });

  return {
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** 'left' | 'right' | null: a pan chosen by key or by clicking a pan, once. */
    takePlaceSide() {
      const taken = placeSide;
      placeSide = null;
      return taken;
    },
  };
}
