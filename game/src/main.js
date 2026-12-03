// Boot and the one loop: input is read every frame, the game advances in fixed
// 1/60 s steps (several in a slow frame, none in a fast one), and the renderer
// paints what is there. The game moves between three screens: title, play and
// the tally. The title screen is the cover scene live: the scale mid-swing with
// CAT 5 vs PIG 6, OFF BY 1.
//
// ?seed=N fixes the dealt racks. ?shot=cover|proofs|signature|progression (with
// &seed=N) stages that scene instead of running the loop, paints it twice and
// sets window.__shotReady for a screenshot. ?autotest=1 plays the whole game
// through the real rules and writes PASS/FAIL into the document title.

import { BEST_KEY, SCALE, STEP } from './config.js';
import { createRandom } from './random.js';
import { createGame, leftWeight, rightWeight } from './rounds.js';
import { updateBeam } from './scale.js';
import {
  ACTION_BALANCE, ACTION_CONFIRM, ACTION_PAUSE, ACTION_SWAP, ACTION_UNDO, createInput,
} from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageCoverDemo, stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);
const autotest = params.get('autotest') === '1';

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const game = createGame(createRandom(seed));
const renderer = createRenderer(canvas);

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, game);
  let painted = 0;
  function paint() {
    renderer.draw(game.state, scene.screen, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

/** Drive a whole game through the real rules and report PASS/FAIL in the title. */
function runAutotest() {
  const notes = [];
  const check = (label, ok) => {
    notes.push(`${ok ? 'PASS' : 'FAIL'} ${label}`);
    if (!ok) throw new Error(label);
  };
  try {
    // Round 1: rack dealt, solution pair present, balance pays.
    game.startGame();
    check('round 1 rack has 14 tiles', game.state.rack.length === 14);
    const [left1, right1] = game.state.solutionPair;
    for (const letter of left1) game.selectLetter(letter), game.placeSelected('left');
    for (const letter of right1) game.selectLetter(letter), game.placeSelected('right');
    check('round 1 balances', game.submitBalance() === 'balanced');
    check('round 1 scored', game.state.score === 200);
    game.state.celebrate = 0;
    // Round 2: off-by first, then undo, swap, and a real balance.
    game.startRound(1);
    const [left2, right2] = game.state.solutionPair;
    game.selectLetter(left2[0]);
    game.placeSelected('left');
    check('off-by when one pan empty', game.submitBalance() === 'empty');
    check('undo returns the tile', game.undoLast() && game.state.rack.filter((t) => !t.used).length === 14);
    // Swap a decoy tile, never a solution letter, so the round stays winnable.
    const decoy = game.state.rack.findIndex((t) => !t.used && !(left2 + right2).includes(t.letter));
    check('a decoy tile exists to swap', decoy !== -1);
    game.selectTile(decoy);
    check('swap spends the one swap', game.swapSelected() && game.state.swapsLeft === 0);
    for (const letter of left2) game.selectLetter(letter), game.placeSelected('left');
    for (const letter of right2) game.selectLetter(letter), game.placeSelected('right');
    check('round 2 balances after a swap', game.submitBalance() === 'balanced');
    check('swap costs the perfect double', game.state.score === 200 + 320);
    game.state.celebrate = 0;
    // Round 3: the clock runs out with uneven pans — the game still finishes.
    game.startRound(2);
    game.state.timeLeft = 0.4;
    for (let i = 0; i < 60; i += 1) game.tick(STEP);
    check('timeout ends the round at 0 pts', game.state.failedRounds === 1 && game.state.score === 520);
    game.state.roundEnd = 0.01;
    game.tick(STEP);
    check('tally screen after round 3', game.state.screen === 'over');
    check('tally lists two balanced pairs', game.state.balancedPairs.length === 2);
    check('best balance is 16', game.state.bestBalance === 16);
    document.title = `AUTOTEST PASS — ${notes.length} checks`;
    document.body.setAttribute('data-autotest', notes.join(' | '));
  } catch (err) {
    document.title = `AUTOTEST FAIL — ${err.message} — ${notes.join(' | ')}`;
    document.body.setAttribute('data-autotest', notes.join(' | '));
  }
  window.__shotReady = true;
}

function runGame() {
  const input = createInput(canvas, game);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  // The title screen is the cover scene, live: CAT vs PIG, OFF BY 1.
  stageCoverDemo(game);

  // Screen readers (and anyone watching the page's text) hear the screen changes.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    game.startGame();
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce(`Playing round 1. Balance at ${game.state.target} or more.`);
  }

  function endGame() {
    screen = SCREEN_OVER;
    if (game.state.score > best) {
      best = game.state.score;
      saveBest(best);
    }
    announce(`Tally. Total ${game.state.score}. Best ${best}.`);
  }

  function handleActions() {
    const actions = input.takeActions();
    const side = input.takePlaceSide();
    if (side && screen === SCREEN_PLAY && !game.state.paused) game.placeSelected(side);
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) startGame();
    else if (actions & ACTION_CONFIRM && screen === SCREEN_PAUSED) {
      game.state.paused = false;
      screen = SCREEN_PLAY;
      announce('Playing.');
    } else if (actions & ACTION_CONFIRM && screen === SCREEN_PLAY && !game.state.paused) {
      const result = game.submitBalance();
      if (result === 'balanced') announce(`Balanced. Score ${game.state.score}.`);
      else if (result === 'off-by') announce(`Off by ${Math.abs(leftWeight(game.state) - rightWeight(game.state))}.`);
    } else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      game.state.paused = true;
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (actions & ACTION_PAUSE && screen === SCREEN_PAUSED) {
      game.state.paused = false;
      screen = SCREEN_PLAY;
      announce('Playing.');
    }
    if (screen === SCREEN_PLAY && !game.state.paused) {
      if (actions & ACTION_BALANCE) {
        const result = game.submitBalance();
        if (result === 'balanced') announce(`Balanced. Score ${game.state.score}.`);
        else if (result === 'off-by') announce(`Off by ${Math.abs(leftWeight(game.state) - rightWeight(game.state))}.`);
      }
      if (actions & ACTION_UNDO) game.undoLast();
      if (actions & ACTION_SWAP) game.swapSelected();
    }
  }

  function step() {
    const state = game.state;
    if (screen === SCREEN_TITLE) {
      // The cover scale sways gently behind the title.
      updateBeam(state.beam, leftWeight(state), rightWeight(state), STEP, 0, state.time);
      state.time += STEP;
      return;
    }
    if (screen === SCREEN_PAUSED) return;
    const sway = state.roundIndex === 2 ? SCALE.swayAmplitude : 0;
    updateBeam(state.beam, leftWeight(state), rightWeight(state), STEP, sway, state.time);
    game.tick(STEP);
    if (state.screen === 'over') endGame();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(game.state, screen, best);
  }

  // Leaving the tab pauses a running game rather than letting the clock run unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      game.state.paused = true;
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Wordscale. Two words, one weight. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (autotest) runAutotest();
else if (shot) runShot(shot);
else runGame();
