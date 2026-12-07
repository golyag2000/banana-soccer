// Keyboard and mouse, read as the banana striker's intent: a move direction, whether
// the player is sprinting, and the edge-triggered actions shoot, pass and confirm.

import { PITCH } from './config.js';

export const ACTION_SHOOT = 1;
export const ACTION_PASS = 2;
export const ACTION_CONFIRM = 4;
export const ACTION_PAUSE = 8;

/** Keys that move the striker: WASD and the arrow keys, both. */
const MOVE_KEYS = {
  KeyW: [0, -1],
  ArrowUp: [0, -1],
  KeyS: [0, 1],
  ArrowDown: [0, 1],
  KeyA: [-1, 0],
  ArrowLeft: [-1, 0],
  KeyD: [1, 0],
  ArrowRight: [1, 0],
};

/** Build the input reader for `canvas`; it listens on the window and the canvas. */
export function createInput(canvas) {
  const held = new Set();
  let queued = 0;
  let clickAim = null;
  let mouse = { x: (PITCH.left + PITCH.right) / 2, y: (PITCH.top + PITCH.bottom) / 2 };

  function noteKey(code, down) {
    if (MOVE_KEYS[code] !== undefined || code === 'ShiftLeft' || code === 'ShiftRight') {
      if (down) held.add(code);
      else held.delete(code);
    }
    if (!down) return;
    if (code === 'Space') queued |= ACTION_SHOOT;
    else if (code === 'KeyX') queued |= ACTION_PASS;
    else if (code === 'Enter') queued |= ACTION_CONFIRM;
    else if (code === 'KeyP' || code === 'Escape') queued |= ACTION_PAUSE;
  }

  window.addEventListener('keydown', (event) => {
    if (event.code === 'Space' || event.code.startsWith('Arrow')) event.preventDefault();
    if (!event.repeat) noteKey(event.code, true);
  });
  window.addEventListener('keyup', (event) => noteKey(event.code, false));
  window.addEventListener('blur', () => held.clear());

  function canvasPoint(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * 1280,
      y: ((event.clientY - rect.top) / rect.height) * 720,
    };
  }

  canvas.addEventListener('pointermove', (event) => {
    mouse = canvasPoint(event);
  });
  canvas.addEventListener('pointerdown', (event) => {
    mouse = canvasPoint(event);
    clickAim = { ...mouse };
    queued |= ACTION_SHOOT;
  });

  return {
    /** The move direction right now, a unit vector (or 0, 0 when still). */
    direction() {
      let x = 0;
      let y = 0;
      for (const code of held) {
        const step = MOVE_KEYS[code];
        if (step === undefined) continue;
        x += step[0];
        y += step[1];
      }
      if (x === 0 && y === 0) return { x: 0, y: 0 };
      const length = Math.hypot(x, y);
      return { x: x / length, y: y / length };
    },
    /** True while either Shift key is held, for sprinting. */
    sprinting() {
      return held.has('ShiftLeft') || held.has('ShiftRight');
    },
    /** Where the pointer is, in logical pitch coordinates. */
    pointer() {
      return { ...mouse };
    },
    /** Actions queued since the last call; calling clears them. */
    takeActions() {
      const actions = queued;
      queued = 0;
      return actions;
    },
    /**
     * The point the last click aimed at, if one arrived since the last call;
     * cleared on read, so a click shoots once.
     */
    takeClickAim() {
      const aim = clickAim;
      clickAim = null;
      return aim;
    },
    /** For scripted play: pretend these keys are held, for the screenshot scenes. */
    drive(direction, sprint) {
      held.clear();
      if (direction.x < -0.3) held.add('KeyA');
      if (direction.x > 0.3) held.add('KeyD');
      if (direction.y < -0.3) held.add('KeyW');
      if (direction.y > 0.3) held.add('KeyS');
      if (sprint) held.add('ShiftLeft');
      else held.delete('ShiftLeft');
    },
    /** For scripted play: queue a shot, as if Space had been pressed. */
    queueShot() {
      queued |= ACTION_SHOOT;
    },
  };
}
