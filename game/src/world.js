// The match itself: players, ball, goals, clock and the AI that plays both sides.
// One fixed step moves everything; the renderer only paints what this module holds.

import { BALL, KEEPER_HOLD, MATCH, PITCH, PLAYER, TEAMS, TOUCH } from './config.js';
import { randomBetween } from './random.js';

export const EVENT_GOAL = 1;
export const EVENT_OVER = 2;
export const EVENT_KICK = 4;
export const EVENT_PASS = 8;
export const EVENT_SAVE = 16;

export const PHASE_TITLE = 'title';
export const PHASE_PLAY = 'play';
export const PHASE_GOAL = 'goal';
export const PHASE_OVER = 'over';

const CENTRE = { x: (PITCH.left + PITCH.right) / 2, y: (PITCH.top + PITCH.bottom) / 2 };

/** Where each shirt starts at kickoff, bananas attacking the right-hand goal. */
function formation(team) {
  const left = team === 'bananas';
  const keeperX = left ? PITCH.left + 34 : PITCH.right - 34;
  const defenceX = left ? 430 : 850;
  const strikerX = left ? 620 : 660;
  return [
    { role: 'keeper', x: keeperX, y: CENTRE.y },
    { role: 'defender', x: defenceX, y: 215 },
    { role: 'defender', x: defenceX, y: 505 },
    { role: 'striker', x: strikerX, y: CENTRE.y },
  ];
}

function makePlayer(team, index, spot, random) {
  return {
    team,
    role: spot.role,
    number: index + 1,
    x: spot.x,
    y: spot.y,
    vx: 0,
    vy: 0,
    home: { x: spot.x, y: spot.y },
    stamina: PLAYER.staminaMax,
    /** Seconds a keeper still holds the ball after a save. */
    hold: 0,
    /** Seconds until this player may shoot or pass again: one touch, one strike. */
    shotCooldown: 0,
    passCooldown: 0,
    wobble: random() * Math.PI * 2,
  };
}

/** A fresh match, ball at the centre spot, clock full, nobody scored yet. */
export function createWorld(random) {
  const players = [];
  for (const team of ['bananas', 'apples']) {
    formation(team).forEach((spot, index) => players.push(makePlayer(team, index, spot, random)));
  }

  const state = {
    players,
    ball: { x: CENTRE.x, y: CENTRE.y, vx: 0, vy: 0 },
    score: { bananas: 0, apples: 0 },
    clock: MATCH.seconds,
    phase: PHASE_TITLE,
    goalTeam: null,
    goalTimer: 0,
    crowd: 0,
    lastTouch: 'bananas',
    shots: { bananas: 0, apples: 0 },
    /** Who kicks off next: the side that just conceded. */
    kickoffTeam: 'bananas',
    /** The banana striker the human controls (players[3]). */
    hero: players[3],
  };

  function placeForKickoff() {
    for (const player of state.players) {
      player.x = player.home.x;
      player.y = player.home.y;
      player.vx = 0;
      player.vy = 0;
      player.hold = 0;
      player.stamina = PLAYER.staminaMax;
    }
    state.ball.x = CENTRE.x;
    state.ball.y = CENTRE.y;
    state.ball.vx = 0;
    state.ball.vy = 0;
    const kicker = state.players.find((p) => p.team === state.kickoffTeam && p.role === 'striker');
    kicker.x = CENTRE.x + (state.kickoffTeam === 'bananas' ? -46 : 46);
    kicker.y = CENTRE.y;
  }

  function reset() {
    state.score.bananas = 0;
    state.score.apples = 0;
    state.clock = MATCH.seconds;
    state.phase = PHASE_TITLE;
    state.goalTeam = null;
    state.goalTimer = 0;
    state.crowd = 0;
    state.lastTouch = 'bananas';
    state.shots.bananas = 0;
    state.shots.apples = 0;
    state.kickoffTeam = 'bananas';
    placeForKickoff();
  }

  function startMatch() {
    reset();
    state.phase = PHASE_PLAY;
  }

  function goalLine(team) {
    return team === 'bananas' ? PITCH.right : PITCH.left;
  }

  function opponentGoal(team) {
    return team === 'bananas' ? { x: PITCH.right, y: CENTRE.y } : { x: PITCH.left, y: CENTRE.y };
  }

  /** Steer `player` toward `target` at up to `topSpeed`, with acceleration. */
  function steer(player, target, topSpeed, dt) {
    const dx = target.x - player.x;
    const dy = target.y - player.y;
    const distance = Math.hypot(dx, dy);
    if (distance < 4) {
      player.vx *= 0.8;
      player.vy *= 0.8;
      return;
    }
    const wantX = (dx / distance) * topSpeed;
    const wantY = (dy / distance) * topSpeed;
    player.vx += Math.max(-PLAYER.accel * dt, Math.min(PLAYER.accel * dt, wantX - player.vx));
    player.vy += Math.max(-PLAYER.accel * dt, Math.min(PLAYER.accel * dt, wantY - player.vy));
  }

  /** Where an outfield player should stand: home, pulled toward the ball. */
  function supportSpot(player) {
    const ball = state.ball;
    const pull = 0.42;
    return {
      x: player.home.x + (ball.x - player.home.x) * pull * 0.55,
      y: player.home.y + (ball.y - player.home.y) * pull,
    };
  }

  /** The closest player of `team` to the ball, or null when the team has nobody. */
  function nearestToBall(team) {
    let best = null;
    let bestDistance = Infinity;
    for (const player of state.players) {
      if (player.team !== team) continue;
      const distance = Math.hypot(player.x - state.ball.x, player.y - state.ball.y);
      if (distance < bestDistance) {
        bestDistance = distance;
        best = player;
      }
    }
    return best;
  }

  /** Kick the ball from `player` toward `aim` at `speed`, and count the shot. */
  function strikeBall(player, aim, speed) {
    const dx = aim.x - state.ball.x;
    const dy = aim.y - state.ball.y;
    const length = Math.hypot(dx, dy) || 1;
    state.ball.vx = (dx / length) * speed;
    state.ball.vy = (dy / length) * speed;
    state.lastTouch = player.team;
    state.shots[player.team] += 1;
  }

  /** The teammate `player` should pass to: furthest upfield, and not crowded. */
  function bestPassTarget(player) {
    const forward = player.team === 'bananas' ? 1 : -1;
    let best = null;
    let bestScore = -Infinity;
    for (const mate of state.players) {
      if (mate.team !== player.team || mate === player) continue;
      const progress = (mate.x - player.x) * forward;
      let nearestFoe = Infinity;
      for (const foe of state.players) {
        if (foe.team === player.team) continue;
        nearestFoe = Math.min(nearestFoe, Math.hypot(foe.x - mate.x, foe.y - mate.y));
      }
      const score = progress * 1.2 + Math.min(nearestFoe, 220);
      if (score > bestScore) {
        bestScore = score;
        best = mate;
      }
    }
    return best;
  }

  /** One AI brain: pick where `player` runs and when it shoots or passes. */
  function aiControl(player, dt) {
    const ball = state.ball;
    const goal = opponentGoal(player.team);
    const distanceToBall = Math.hypot(player.x - ball.x, player.y - ball.y);
    const chaser = nearestToBall(player.team) === player;
    const ourBall = state.lastTouch === player.team;

    if (player.role === 'keeper') {
      const guardX = player.team === 'bananas' ? PITCH.left + 34 : PITCH.right - 34;
      const guardY = Math.max(PITCH.goalTop + 20, Math.min(PITCH.goalBottom - 20, ball.y));
      if (player.hold > 0) {
        player.hold -= dt;
        if (player.hold <= 0 && player.passCooldown <= 0) {
          const mate = bestPassTarget(player);
          player.passCooldown = 0.6;
          strikeBall(player, mate === null ? { x: CENTRE.x, y: CENTRE.y } : mate, BALL.passSpeed);
          return EVENT_PASS;
        }
        return 0;
      }
      if (distanceToBall < TOUCH.reach + 26 && Math.abs(ball.vx) > 60) {
        // A save: smother the ball, hold it, then clear it upfield.
        player.hold = KEEPER_HOLD;
        ball.vx = 0;
        ball.vy = 0;
        return EVENT_SAVE;
      }
      steer(player, { x: guardX, y: guardY }, PLAYER.keeperSpeed, dt);
      return 0;
    }

    if (chaser) {
      steer(player, ball, PLAYER.aiSpeed, dt);
      if (distanceToBall < TOUCH.reach + 4) {
        const goalDistance = Math.hypot(goal.x - ball.x, goal.y - ball.y);
        if (goalDistance < 300 && player.shotCooldown <= 0) {
          player.shotCooldown = 0.9;
          strikeBall(player, { x: goal.x, y: goal.y + randomBetween(random, -42, 42) }, BALL.shotSpeed);
          return EVENT_KICK;
        }
        const nearestFoe = nearestToBall(player.team === 'bananas' ? 'apples' : 'bananas');
        const pressure = nearestFoe === null ? Infinity : Math.hypot(nearestFoe.x - player.x, nearestFoe.y - player.y);
        if (pressure < 60 && random() < 0.5 && player.passCooldown <= 0) {
          const mate = bestPassTarget(player);
          if (mate !== null) {
            player.passCooldown = 0.6;
            strikeBall(player, mate, BALL.passSpeed);
            return EVENT_PASS;
          }
        }
      }
      return 0;
    }

    // Not the chaser: hold shape, pushing up when we have the ball.
    const spot = supportSpot(player);
    if (ourBall) spot.x += player.team === 'bananas' ? 70 : -70;
    steer(player, spot, PLAYER.aiSpeed, dt);
    return 0;
  }

  /** The human striker: run, sprint on stamina, shoot or pass on command. */
  function heroControl(control, dt) {
    const hero = state.hero;
    const move = control.move;
    const wantSprint = control.sprint && hero.stamina > 1 && (move.x !== 0 || move.y !== 0);
    const topSpeed = wantSprint ? PLAYER.sprintSpeed : PLAYER.speed;
    if (wantSprint) hero.stamina = Math.max(0, hero.stamina - PLAYER.staminaDrain * dt);
    else hero.stamina = Math.min(PLAYER.staminaMax, hero.stamina + PLAYER.staminaRegen * dt);
    hero.vx += Math.max(-PLAYER.accel * dt, Math.min(PLAYER.accel * dt, move.x * topSpeed - hero.vx));
    hero.vy += Math.max(-PLAYER.accel * dt, Math.min(PLAYER.accel * dt, move.y * topSpeed - hero.vy));

    const ball = state.ball;
    const distance = Math.hypot(hero.x - ball.x, hero.y - ball.y);
    if (distance > TOUCH.reach + 8) return 0;
    if (control.shoot && hero.shotCooldown <= 0) {
      hero.shotCooldown = 0.9;
      const goal = opponentGoal('bananas');
      const aim = control.aim !== null
        ? control.aim
        : { x: goal.x + move.x * 60, y: goal.y + move.y * 130 };
      strikeBall(hero, aim, BALL.shotSpeed);
      return EVENT_KICK;
    }
    if (control.pass && hero.passCooldown <= 0) {
      const mate = bestPassTarget(hero);
      if (mate !== null) {
        hero.passCooldown = 0.6;
        strikeBall(hero, mate, BALL.passSpeed);
        return EVENT_PASS;
      }
    }
    return 0;
  }

  /** A foot meeting the ball: dribble it along, or trap a loose ball. */
  function touchBall(player) {
    const ball = state.ball;
    const dx = ball.x - player.x;
    const dy = ball.y - player.y;
    const distance = Math.hypot(dx, dy);
    if (distance >= TOUCH.reach || distance === 0) return;
    const pushX = (dx / distance) * (Math.hypot(player.vx, player.vy) * 0.02 + 14);
    const pushY = (dy / distance) * (Math.hypot(player.vx, player.vy) * 0.02 + 14);
    ball.vx += pushX * TOUCH.dribblePush;
    ball.vy += pushY * TOUCH.dribblePush;
    const speed = Math.hypot(ball.vx, ball.vy);
    if (speed > BALL.maxSpeed) {
      ball.vx = (ball.vx / speed) * BALL.maxSpeed;
      ball.vy = (ball.vy / speed) * BALL.maxSpeed;
    }
    state.lastTouch = player.team;
  }

  function bounceBall() {
    const ball = state.ball;
    if (ball.y - BALL.radius < PITCH.top) {
      ball.y = PITCH.top + BALL.radius;
      ball.vy = Math.abs(ball.vy) * 0.82;
    }
    if (ball.y + BALL.radius > PITCH.bottom) {
      ball.y = PITCH.bottom - BALL.radius;
      ball.vy = -Math.abs(ball.vy) * 0.82;
    }
    const inMouth = ball.y > PITCH.goalTop && ball.y < PITCH.goalBottom;
    if (!inMouth) {
      if (ball.x - BALL.radius < PITCH.left) {
        ball.x = PITCH.left + BALL.radius;
        ball.vx = Math.abs(ball.vx) * 0.82;
      }
      if (ball.x + BALL.radius > PITCH.right) {
        ball.x = PITCH.right - BALL.radius;
        ball.vx = -Math.abs(ball.vx) * 0.82;
      }
    }
  }

  /** True when the ball has crossed a goal line inside the mouth. */
  function checkGoal() {
    const ball = state.ball;
    const inMouth = ball.y > PITCH.goalTop && ball.y < PITCH.goalBottom;
    if (!inMouth) return null;
    if (ball.x < PITCH.left - 2) return 'apples';
    if (ball.x > PITCH.right + 2) return 'bananas';
    return null;
  }

  function celebrateGoal(team) {
    state.score[team] += 1;
    state.goalTeam = team;
    state.goalTimer = MATCH.celebrateSeconds;
    state.phase = PHASE_GOAL;
    state.crowd = 1;
    state.kickoffTeam = team === 'bananas' ? 'apples' : 'bananas';
    if (state.score[team] >= MATCH.goalsToWin) {
      state.phase = PHASE_OVER;
      return EVENT_GOAL | EVENT_OVER;
    }
    return EVENT_GOAL;
  }

  function stepPlay(control, dt) {
    let events = 0;
    state.clock -= dt;
    if (state.clock <= 0) {
      state.clock = 0;
      state.phase = PHASE_OVER;
      return EVENT_OVER;
    }
    events |= heroControl(control, dt);
    for (const player of state.players) {
      if (player === state.hero) continue;
      events |= aiControl(player, dt);
    }
    for (const player of state.players) {
      player.shotCooldown = Math.max(0, player.shotCooldown - dt);
      player.passCooldown = Math.max(0, player.passCooldown - dt);
    }
    for (const player of state.players) {
      player.x += player.vx * dt;
      player.y += player.vy * dt;
      player.x = Math.max(PITCH.left - 10, Math.min(PITCH.right + 10, player.x));
      player.y = Math.max(PITCH.top - 6, Math.min(PITCH.bottom + 6, player.y));
    }
    for (const player of state.players) touchBall(player);
    const ball = state.ball;
    const keep = Math.pow(BALL.keepPerSecond, dt);
    ball.vx *= keep;
    ball.vy *= keep;
    if (Math.hypot(ball.vx, ball.vy) < BALL.restSpeed) {
      ball.vx = 0;
      ball.vy = 0;
    }
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;
    bounceBall();
    const scorer = checkGoal();
    if (scorer !== null) events |= celebrateGoal(scorer);
    state.crowd = Math.max(0, state.crowd - dt * 0.25);
    return events;
  }

  function stepGoal(dt) {
    state.goalTimer -= dt;
    state.crowd = Math.max(0.55, state.crowd - dt * 0.12);
    if (state.goalTimer > 0) return 0;
    placeForKickoff();
    state.goalTeam = null;
    state.phase = PHASE_PLAY;
    return 0;
  }

  /** The title screen's gentle backdrop: everyone drifts home, the ball sits still. */
  let attractTime = 0;
  function stepAttract(dt) {
    attractTime += dt;
    for (const player of state.players) {
      player.wobble += dt;
      const home = {
        x: player.home.x + Math.sin(player.wobble * 0.7) * 14,
        y: player.home.y + Math.cos(player.wobble * 0.9) * 10,
      };
      steer(player, home, 46, dt);
      player.x += player.vx * dt;
      player.y += player.vy * dt;
    }
    state.crowd = 0.25 + Math.sin(attractTime * 1.1) * 0.08;
    return 0;
  }

  return {
    state,
    reset,
    startMatch,
    /** Advance the match one fixed step. `control` is the hero's input for this step. */
    step(dt, control) {
      if (state.phase === PHASE_TITLE) return stepAttract(dt);
      if (state.phase === PHASE_PLAY) return stepPlay(control, dt);
      if (state.phase === PHASE_GOAL) return stepGoal(dt);
      return 0;
    },
    /** The team name to print on the scoreboard, for the judge's eye. */
    teamName(team) {
      return TEAMS[team].name;
    },
    goalLine,
  };
}
