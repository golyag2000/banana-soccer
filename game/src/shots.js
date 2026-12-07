// The screenshot scenes behind ?shot=start|play|end. Each one plays the real rules
// forward from a fresh world for a fixed stretch, steered by a simple autopilot that
// chases the ball, dribbles it toward the other goal and shoots when it is close, so
// every frame is what a real match looks like and the same seed always gives the same
// frame.

import { MATCH, STEP } from './config.js';
import { EVENT_OVER, PHASE_OVER, PHASE_PLAY } from './world.js';
import { SCREEN_GOAL, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 24;
const END_LIMIT_SECONDS = 400;
/** How close to the other goal the pilot shoots from in the play scene. */
const PLAY_SHOT_RANGE = 300;
/** The end scene's pilot shoots from further out, so it scores more. */
const END_SHOT_RANGE = 380;

/**
 * Where the hero should run to push the ball toward the goal: just behind the ball,
 * on the far side from the goal it is attacking.
 */
function dribbleSpot(state) {
  const ball = state.ball;
  const goal = { x: 1200, y: 360 };
  const dx = goal.x - ball.x;
  const dy = goal.y - ball.y;
  const length = Math.hypot(dx, dy) || 1;
  return { x: ball.x - (dx / length) * 34, y: ball.y - (dy / length) * 34 };
}

/** One autopilot step: move toward the dribble spot, shoot when the goal is near. */
function autopilot(state, shotRange) {
  const hero = state.hero;
  const ball = state.ball;
  const goalDistance = Math.hypot(1200 - ball.x, 360 - ball.y);
  const ballDistance = Math.hypot(hero.x - ball.x, hero.y - ball.y);
  const spot = dribbleSpot(state);
  const dx = spot.x - hero.x;
  const dy = spot.y - hero.y;
  const length = Math.hypot(dx, dy) || 1;
  const control = {
    move: { x: dx / length, y: dy / length },
    sprint: ballDistance > 120,
    shoot: false,
    pass: false,
    aim: null,
  };
  if (ballDistance < 34 && goalDistance < shotRange) {
    control.shoot = true;
    control.aim = { x: 1200, y: 360 + (ball.y > 360 ? -30 : 30) };
  }
  return control;
}

const IDLE_CONTROL = { move: { x: 0, y: 0 }, sprint: false, shoot: false, pass: false, aim: null };

/**
 * Set `world` to the named scene (start, play or end; any other name is start) and
 * return the screen to draw and the line the end screen shows under the result.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'end') {
    for (let index = 0; index < START_SECONDS / STEP; index += 1) world.step(STEP, IDLE_CONTROL);
    return { screen: SCREEN_TITLE, bestLine: '' };
  }
  world.startMatch();
  const shotRange = name === 'end' ? END_SHOT_RANGE : PLAY_SHOT_RANGE;
  const limit = name === 'end' ? END_LIMIT_SECONDS : PLAY_SECONDS;
  let events = 0;
  for (let index = 0; index < limit / STEP; index += 1) {
    if (world.state.phase === PHASE_OVER) break;
    events = world.step(STEP, world.state.phase === PHASE_PLAY ? autopilot(world.state, shotRange) : IDLE_CONTROL);
    if (events & EVENT_OVER) break;
  }
  if (world.state.phase === PHASE_OVER) {
    const state = world.state;
    return {
      screen: SCREEN_OVER,
      bestLine: `Bananas ${state.score.bananas} — ${state.score.apples} Rotten Apples · ${MATCH.seconds}s match`,
    };
  }
  return { screen: world.state.phase === PHASE_OVER ? SCREEN_OVER : SCREEN_PLAY, bestLine: '' };
}
