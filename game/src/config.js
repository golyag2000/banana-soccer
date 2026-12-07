// Banana Soccer tuning: every number and colour the match runs on, in one place.
// The pitch is a fixed 1280x720 logical area; the renderer scales it to the window,
// so no rule below depends on the screen size.

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** The pitch rectangle, in logical pixels, and the goal mouths cut into its ends. */
export const PITCH = {
  left: 80,
  right: 1200,
  top: 80,
  bottom: 640,
  goalTop: 300,
  goalBottom: 420,
  goalDepth: 26,
};

/** A match lasts this long, and ends early when a side reaches this many goals. */
export const MATCH = {
  seconds: 90,
  goalsToWin: 3,
  /** Seconds the goal banner stays up before the next kickoff. */
  celebrateSeconds: 2.5,
};

export const BALL = {
  radius: 9,
  /** How much of the ball's speed survives one second of rolling. */
  keepPerSecond: 0.42,
  /** Speed a shot leaves the foot at. */
  shotSpeed: 560,
  /** Speed of a pass to a teammate. */
  passSpeed: 420,
  /** How fast the ball may ever travel. */
  maxSpeed: 900,
  /** The ball stops dead below this speed. */
  restSpeed: 6,
};

export const PLAYER = {
  radius: 16,
  /** Base running speed, pixels per second. */
  speed: 205,
  /** Sprinting speed, paid for from stamina. */
  sprintSpeed: 285,
  /** How quickly a player gets up to speed. */
  accel: 1400,
  /** Stamina: full tank, drain while sprinting, refill while not. */
  staminaMax: 100,
  staminaDrain: 34,
  staminaRegen: 20,
  /** The other side's players are a touch slower than the banana you control. */
  aiSpeed: 192,
  /** A goalkeeper's top speed when diving across the mouth. */
  keeperSpeed: 235,
};

/** Seconds a goalkeeper holds the ball after a save before clearing it upfield. */
export const KEEPER_HOLD = 0.9;

/** How far a player must be from the ball to touch it, and how hard a touch pushes it. */
export const TOUCH = {
  reach: PLAYER.radius + BALL.radius + 3,
  dribblePush: 1.25,
};

export const TEAMS = {
  bananas: { name: 'Bananas', short: 'BAN', colour: '#f7c948', dark: '#8a6d1a', trim: '#fff3c4' },
  apples: { name: 'Rotten Apples', short: 'APP', colour: '#8a5a2b', dark: '#4a2f14', trim: '#7ec850' },
};

export const PALETTE = {
  backdrop: '#0d1f14',
  grassA: '#2f9e44',
  grassB: '#2a8f3e',
  line: '#f4fbf4',
  stand: '#12291a',
  crowdA: '#f2c94c',
  crowdB: '#e5534b',
  crowdC: '#4fc3f7',
  crowdD: '#f4fbf4',
  panel: '#101c14',
  panelEdge: '#f7c948',
  text: '#f4fbf4',
  muted: '#b9d6bd',
  ball: '#ffffff',
  ballMark: '#222222',
  banner: '#f7c948',
  bannerText: '#231a05',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best result is kept between visits (this browser only). */
export const BEST_KEY = 'banana-soccer.best';
