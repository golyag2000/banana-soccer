// A small seeded random source, so a match (and a screenshot scene) plays the same
// way every time for the same seed. Mulberry32: tiny, fast, good enough for a game.

/** Build a generator that returns a fresh number in [0, 1) on every call. */
export function createRandom(seed) {
  let state = (seed >>> 0) || 0x9e3779b9;
  return function nextRandom() {
    state = (state + 0x6d2b79f5) | 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

/** A whole number from 0 up to (but not including) `count`. */
export function randomInt(random, count) {
  return Math.floor(random() * count);
}

/** A number between `low` and `high`. */
export function randomBetween(random, low, high) {
  return low + random() * (high - low);
}

/** One of the entries of `list`, picked uniformly. */
export function randomPick(random, list) {
  return list[randomInt(random, list.length)];
}
