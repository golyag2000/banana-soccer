// Banana Soccer boot and the one loop: input is read every frame, the world advances
// in fixed 1/60 s steps (several in a slow frame, none in a fast one), and the renderer
// paints what is there. The match moves between five screens: title, play, goal,
// paused and full time.
//
// ?seed=N fixes the match. ?shot=start|play|end (with &seed=N) stages that scene
// instead of running the loop, paints it twice and sets window.__shotReady for a
// screenshot.

import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_GOAL, EVENT_KICK, EVENT_OVER, EVENT_PASS, EVENT_SAVE, PHASE_GOAL, PHASE_OVER, PHASE_PLAY, PHASE_TITLE } from './world.js';
import { ACTION_CONFIRM, ACTION_PASS, ACTION_PAUSE, ACTION_SHOOT, createInput } from './input.js';
import { createSounds } from './audio.js';
import { createRenderer, SCREEN_GOAL, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const sounds = createSounds();

/** The most goals the Bananas have scored in one match on this browser, or 0. */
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
    // Storage can be off (private windows): the best then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.screen === SCREEN_OVER ? scene.bestLine : readBest());
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else {
      window.__shotReady = true;
      window.__bananaSoccer = { state: world.state, screen: scene.screen };
    }
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  // Screen readers (and anyone watching the page's text) hear the screen changes.
  function announce(message) {
    status.textContent = message;
  }

  function startMatch() {
    sounds.unlock();
    world.startMatch();
    accumulator = 0;
    screen = SCREEN_PLAY;
    sounds.whistle(1);
    announce(`Kickoff! Bananas versus Rotten Apples. First to 3 goals, or best after 90 seconds.`);
  }

  function endMatch() {
    screen = SCREEN_OVER;
    sounds.whistle(3);
    const state = world.state;
    if (state.score.bananas > best) {
      best = state.score.bananas;
      saveBest(best);
    }
    const result = state.score.bananas > state.score.apples
      ? `Bananas win ${state.score.bananas} to ${state.score.apples}.`
      : state.score.apples > state.score.bananas
        ? `Rotten Apples win ${state.score.apples} to ${state.score.bananas}.`
        : `A draw, ${state.score.bananas} all.`;
    announce(`Full time. ${result} Best: ${best} goals in a match.`);
  }

  let pendingActions = 0;

  function handleActions(actions) {
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) startMatch();
    else if (actions & ACTION_SHOOT && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) startMatch();
    else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
    }
  }

  function step() {
    const actions = pendingActions;
    pendingActions = 0;
    const control = {
      move: input.direction(),
      sprint: input.sprinting(),
      shoot: Boolean(actions & ACTION_SHOOT),
      pass: Boolean(actions & ACTION_PASS),
      aim: input.takeClickAim(),
    };
    const events = world.step(STEP, control);
    if (events & EVENT_KICK) sounds.kick();
    if (events & EVENT_PASS) sounds.pass();
    if (events & EVENT_SAVE) sounds.kick();
    if (events & EVENT_GOAL) {
      sounds.goalCheer();
      announce(`Goal! Bananas ${world.state.score.bananas}, Rotten Apples ${world.state.score.apples}.`);
    }
    if (events & EVENT_OVER) endMatch();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    pendingActions |= input.takeActions();
    handleActions(pendingActions);
    if (screen === SCREEN_PLAY) {
      while (accumulator >= STEP && screen === SCREEN_PLAY) {
        step();
        accumulator -= STEP;
      }
    } else if (screen === SCREEN_TITLE) {
      while (accumulator >= STEP) {
        world.step(STEP, { move: { x: 0, y: 0 }, sprint: false, shoot: false, pass: false, aim: null });
        accumulator -= STEP;
      }
    } else if (world.state.phase === PHASE_GOAL) {
      while (accumulator >= STEP) {
        world.step(STEP, { move: { x: 0, y: 0 }, sprint: false, shoot: false, pass: false, aim: null });
        accumulator -= STEP;
      }
      if (world.state.phase === PHASE_PLAY) screen = SCREEN_PLAY;
    } else {
      accumulator = 0;
    }
    const drawScreen = screen === SCREEN_PLAY && world.state.phase === PHASE_GOAL ? SCREEN_GOAL : screen;
    const bestLine = screen === SCREEN_OVER
      ? `Bananas ${world.state.score.bananas} — ${world.state.score.apples} Rotten Apples · best ${best} goals in a match`
      : best;
    renderer.draw(world.state, drawScreen, bestLine);
  }

  // Leaving the tab pauses a running match rather than letting the clock run unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  window.__bananaSoccer = { state: world.state, get screen() { return screen; } };
  announce('Banana Soccer. Press Space or click to kick off.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
