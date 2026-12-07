// Everything the eye sees: the pitch, the crowd, the players and the ball, the
// scoreboard and clock, and the title, goal and full-time screens. Canvas 2D only.

import { BALL, FONT, MATCH, PALETTE, PITCH, PLAYER, TEAMS } from './config.js';
import { PHASE_GOAL, PHASE_OVER, PHASE_PLAY, PHASE_TITLE } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_GOAL = 'goal';
export const SCREEN_OVER = 'over';
export const SCREEN_PAUSED = 'paused';

/** The crowd: one dot per seat, with a fixed seat colour, placed once per canvas. */
function buildCrowd() {
  const dots = [];
  const colours = [PALETTE.crowdA, PALETTE.crowdB, PALETTE.crowdC, PALETTE.crowdD];
  let index = 0;
  for (let x = 100; x < 1180; x += 26) {
    dots.push({ x, y: 34, colour: colours[index % 4] });
    dots.push({ x: x + 13, y: 62, colour: colours[(index + 2) % 4] });
    dots.push({ x, y: 688, colour: colours[(index + 1) % 4] });
    index += 1;
  }
  return dots;
}

/** Format the match clock as M:SS. */
export function formatClock(seconds) {
  const total = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}

/** Build the renderer for `canvas`; it scales the 1280x720 pitch to the window. */
export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const crowd = buildCrowd();

  function fitCanvas() {
    const scale = Math.min(window.innerWidth / 1280, window.innerHeight / 720);
    canvas.width = Math.round(1280 * scale * window.devicePixelRatio);
    canvas.height = Math.round(720 * scale * window.devicePixelRatio);
    canvas.style.width = `${Math.round(1280 * scale)}px`;
    canvas.style.height = `${Math.round(720 * scale)}px`;
  }

  function drawPitch() {
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, 1280, 720);
    // Stands above and below the pitch.
    context.fillStyle = PALETTE.stand;
    context.fillRect(0, 0, 1280, PITCH.top - 8);
    context.fillRect(0, PITCH.bottom + 8, 1280, 720 - PITCH.bottom - 8);
    // Mown stripes across the grass.
    for (let index = 0; index < 8; index += 1) {
      context.fillStyle = index % 2 === 0 ? PALETTE.grassA : PALETTE.grassB;
      context.fillRect(PITCH.left + index * 140, PITCH.top, 140, PITCH.bottom - PITCH.top);
    }
    // The crowd, bouncing higher the more excited it is.
    for (const dot of crowd) {
      const bounce = Math.sin(dot.x * 0.11 + crowdPhase) * 3 * crowdExcite;
      context.fillStyle = dot.colour;
      context.beginPath();
      context.arc(dot.x, dot.y - Math.abs(bounce), 5, 0, Math.PI * 2);
      context.fill();
    }
    // Pitch markings: boundary, halfway line, centre circle and spot, boxes, arcs.
    context.strokeStyle = PALETTE.line;
    context.lineWidth = 3;
    context.strokeRect(PITCH.left, PITCH.top, PITCH.right - PITCH.left, PITCH.bottom - PITCH.top);
    context.beginPath();
    context.moveTo(640, PITCH.top);
    context.lineTo(640, PITCH.bottom);
    context.stroke();
    context.beginPath();
    context.arc(640, 360, 90, 0, Math.PI * 2);
    context.stroke();
    context.fillStyle = PALETTE.line;
    context.beginPath();
    context.arc(640, 360, 5, 0, Math.PI * 2);
    context.fill();
    for (const side of [0, 1]) {
      const edge = side === 0 ? PITCH.left : PITCH.right;
      const direction = side === 0 ? 1 : -1;
      context.strokeRect(Math.min(edge, edge + direction * 150), 190, 150, 340);
      context.strokeRect(Math.min(edge, edge + direction * 60), 260, 60, 200);
      context.beginPath();
      context.arc(edge + direction * 100, 360, 46, side === 0 ? -Math.PI / 3 : Math.PI * 2 / 3, side === 0 ? Math.PI / 3 : Math.PI * 4 / 3);
      context.stroke();
    }
  }

  /** A goal: white posts and a net, jutting out past the goal line. */
  function drawGoal(side) {
    const edge = side === 0 ? PITCH.left : PITCH.right;
    const direction = side === 0 ? -1 : 1;
    context.strokeStyle = PALETTE.line;
    context.lineWidth = 4;
    context.strokeStyle = '#dfe9df';
    context.beginPath();
    context.moveTo(edge, PITCH.goalTop);
    context.lineTo(edge + direction * PITCH.goalDepth, PITCH.goalTop);
    context.lineTo(edge + direction * PITCH.goalDepth, PITCH.goalBottom);
    context.lineTo(edge, PITCH.goalBottom);
    context.stroke();
    context.strokeStyle = 'rgba(244, 251, 244, 0.45)';
    context.lineWidth = 1;
    for (let y = PITCH.goalTop + 12; y < PITCH.goalBottom; y += 12) {
      context.beginPath();
      context.moveTo(edge, y);
      context.lineTo(edge + direction * PITCH.goalDepth, y);
      context.stroke();
    }
    for (let x = 6; x < PITCH.goalDepth; x += 8) {
      context.beginPath();
      context.moveTo(edge + direction * x, PITCH.goalTop);
      context.lineTo(edge + direction * x, PITCH.goalBottom);
      context.stroke();
    }
  }

  /** One player: a banana (yellow, with a stem) or a rotten apple (brown, green leaf). */
  function drawPlayer(player, isHero, time) {
    const team = TEAMS[player.team];
    const bob = player.role === 'keeper' ? 0 : Math.sin(time * 6 + player.wobble) * 1.5;
    if (isHero) {
      context.strokeStyle = '#ffffff';
      context.lineWidth = 3;
      context.beginPath();
      context.arc(player.x, player.y + bob, PLAYER.radius + 7, 0, Math.PI * 2);
      context.stroke();
    }
    context.fillStyle = 'rgba(0, 0, 0, 0.25)';
    context.beginPath();
    context.ellipse(player.x, player.y + PLAYER.radius - 2, PLAYER.radius * 0.8, 5, 0, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = team.colour;
    context.strokeStyle = team.dark;
    context.lineWidth = 2.5;
    context.beginPath();
    context.arc(player.x, player.y + bob, PLAYER.radius, 0, Math.PI * 2);
    context.fill();
    context.stroke();
    if (player.team === 'bananas') {
      context.strokeStyle = team.dark;
      context.lineWidth = 3;
      context.beginPath();
      context.moveTo(player.x + 4, player.y + bob - PLAYER.radius + 2);
      context.quadraticCurveTo(player.x + 10, player.y + bob - PLAYER.radius - 6, player.x + 14, player.y + bob - PLAYER.radius - 4);
      context.stroke();
    } else {
      context.fillStyle = team.trim;
      context.beginPath();
      context.ellipse(player.x + 6, player.y + bob - PLAYER.radius + 1, 7, 4, -0.5, 0, Math.PI * 2);
      context.fill();
    }
    context.fillStyle = team.dark;
    context.font = `bold 15px ${FONT}`;
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillText(String(player.number), player.x, player.y + bob + 1);
    if (player.role === 'keeper') {
      context.fillStyle = team.trim;
      context.font = `bold 11px ${FONT}`;
      context.fillText('GK', player.x, player.y + bob + PLAYER.radius + 12);
    }
  }

  /** The ball: white, with dark patches, and a motion streak when it flies. */
  function drawBall(ball) {
    const speed = Math.hypot(ball.vx, ball.vy);
    if (speed > 260) {
      context.strokeStyle = 'rgba(255, 255, 255, 0.55)';
      context.lineWidth = 4;
      context.beginPath();
      context.moveTo(ball.x - (ball.vx / speed) * 26, ball.y - (ball.vy / speed) * 26);
      context.lineTo(ball.x, ball.y);
      context.stroke();
    }
    context.fillStyle = 'rgba(0, 0, 0, 0.3)';
    context.beginPath();
    context.ellipse(ball.x, ball.y + BALL.radius, BALL.radius * 0.9, 4, 0, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.ball;
    context.strokeStyle = PALETTE.ballMark;
    context.lineWidth = 1.5;
    context.beginPath();
    context.arc(ball.x, ball.y, BALL.radius, 0, Math.PI * 2);
    context.fill();
    context.stroke();
    context.fillStyle = PALETTE.ballMark;
    context.beginPath();
    context.arc(ball.x - 2, ball.y - 2, 2.5, 0, Math.PI * 2);
    context.fill();
    context.beginPath();
    context.arc(ball.x + 4, ball.y + 4, 1.8, 0, Math.PI * 2);
    context.fill();
  }

  /** The scoreboard: both teams, the score, the clock and the match rules. */
  function drawScoreboard(state) {
    const width = 460;
    const height = 66;
    const x = (1280 - width) / 2;
    const y = 6;
    context.fillStyle = 'rgba(16, 28, 20, 0.92)';
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 2;
    roundRect(x, y, width, height, 10);
    context.fill();
    context.stroke();
    context.textBaseline = 'middle';
    context.textAlign = 'center';
    context.font = `bold 26px ${FONT}`;
    context.fillStyle = TEAMS.bananas.colour;
    context.fillText('BAN', x + 62, y + 24);
    context.fillStyle = PALETTE.text;
    context.fillText(`${state.score.bananas}  –  ${state.score.apples}`, x + width / 2, y + 24);
    context.fillStyle = TEAMS.apples.colour;
    context.fillText('APP', x + width - 132, y + 24);
    context.font = `bold 22px ${FONT}`;
    context.fillStyle = PALETTE.text;
    context.textAlign = 'right';
    context.fillText(formatClock(state.clock), x + width - 22, y + 24);
    context.textAlign = 'center';
    context.font = `12px ${FONT}`;
    context.fillStyle = PALETTE.muted;
    context.fillText(`First to ${MATCH.goalsToWin} goals wins  •  ${MATCH.seconds}-second match`, x + width / 2, y + 52);
  }

  function roundRect(x, y, width, height, radius) {
    context.beginPath();
    context.moveTo(x + radius, y);
    context.lineTo(x + width - radius, y);
    context.arcTo(x + width, y, x + width, y + radius, radius);
    context.lineTo(x + width, y + height - radius);
    context.arcTo(x + width, y + height, x + width - radius, y + height, radius);
    context.lineTo(x + radius, y + height);
    context.arcTo(x, y + height, x, y + height - radius, radius);
    context.lineTo(x, y + radius);
    context.arcTo(x, y, x + radius, y, radius);
    context.closePath();
  }

  /** A dark veil with a centred panel of text lines. */
  function drawOverlay(lines, accent) {
    context.fillStyle = 'rgba(10, 20, 13, 0.62)';
    context.fillRect(0, 0, 1280, 720);
    const width = 760;
    const height = 96 + lines.length * 44;
    const x = (1280 - width) / 2;
    const y = (720 - height) / 2;
    context.fillStyle = 'rgba(16, 28, 20, 0.96)';
    context.strokeStyle = accent;
    context.lineWidth = 3;
    roundRect(x, y, width, height, 16);
    context.fill();
    context.stroke();
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    lines.forEach((line, index) => {
      context.font = index === 0 ? `bold 44px ${FONT}` : `19px ${FONT}`;
      context.fillStyle = index === 0 ? accent : PALETTE.text;
      context.fillText(line.text, 640, y + 56 + index * 44);
    });
  }

  function drawTitle(state, best) {
    drawOverlay([
      { text: '🍌 BANANA SOCCER ⚽' },
      { text: 'Bananas vs Rotten Apples — first to 3 goals, or best after 90 seconds' },
      { text: 'WASD / arrows to run  •  Shift to sprint  •  Space to shoot' },
      { text: 'Click the pitch to shoot there  •  X to pass  •  P to pause' },
      { text: best > 0 ? `Best result: ${best}` : 'Press Space or click to kick off' },
    ], PALETTE.banner);
  }

  function drawGoalBanner(state) {
    const team = TEAMS[state.goalTeam];
    context.fillStyle = 'rgba(10, 20, 13, 0.45)';
    context.fillRect(0, 250, 1280, 150);
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.font = `bold 72px ${FONT}`;
    context.fillStyle = PALETTE.banner;
    context.fillText('GOOOAL!', 640, 300);
    context.font = `bold 30px ${FONT}`;
    context.fillStyle = PALETTE.text;
    context.fillText(`${team.name} score — ${state.score.bananas} : ${state.score.apples}`, 640, 360);
  }

  function drawFullTime(state, best) {
    const bananas = state.score.bananas;
    const apples = state.score.apples;
    const result = bananas > apples ? 'BANANAS WIN!' : apples > bananas ? 'ROTTEN APPLES WIN!' : 'IT’S A DRAW!';
    drawOverlay([
      { text: 'FULL TIME' },
      { text: result },
      { text: `Shots: Bananas ${state.shots.bananas}  •  Apples ${state.shots.apples}` },
      { text: best },
      { text: 'Press Space or click to play again' },
    ], bananas >= apples ? PALETTE.banner : TEAMS.apples.colour);
  }

  function drawPaused() {
    drawOverlay([
      { text: 'PAUSED' },
      { text: 'Press P or Space to keep playing' },
    ], PALETTE.muted);
  }

  /** Stamina bar under the hero, so sprinting is a choice the player can see. */
  function drawStamina(hero) {
    const width = 180;
    const x = hero.x - width / 2;
    const y = hero.y + PLAYER.radius + 14;
    context.fillStyle = 'rgba(16, 28, 20, 0.8)';
    roundRect(x, y, width, 9, 4);
    context.fill();
    context.fillStyle = hero.stamina > 25 ? '#7ec850' : '#e5534b';
    if (hero.stamina > 1) {
      roundRect(x + 1, y + 1, (width - 2) * (hero.stamina / 100), 7, 3);
      context.fill();
    }
  }

  let crowdPhase = 0;
  let crowdExcite = 0;

  return {
    resize: fitCanvas,
    /**
     * Paint one frame. `screen` is one of the SCREEN_* names; `best` is the line
     * the full-time screen shows under the result.
     */
    draw(state, screen, best) {
      crowdPhase += 0.06;
      crowdExcite = state.crowd;
      fitCanvas();
      context.setTransform(canvas.width / 1280, 0, 0, canvas.height / 720, 0, 0);
      drawPitch();
      drawGoal(0);
      drawGoal(1);
      for (const player of state.players) {
        drawPlayer(player, player === state.hero && screen === SCREEN_PLAY, crowdPhase);
      }
      drawBall(state.ball);
      drawScoreboard(state);
      if (screen === SCREEN_PLAY && state.hero !== undefined) drawStamina(state.hero);
      if (screen === SCREEN_TITLE) drawTitle(state, best);
      else if (screen === SCREEN_GOAL) drawGoalBanner(state);
      else if (screen === SCREEN_OVER) drawFullTime(state, best);
      else if (screen === SCREEN_PAUSED) drawPaused();
    },
  };
}
