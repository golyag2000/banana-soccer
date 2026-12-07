// Tiny sounds, synthesised with the Web Audio API: no audio files, no network.
// Everything is guarded, so a browser without audio (or a silent screenshot run)
// simply plays mute.

/** Build the sound board. It stays quiet until `unlock()` runs on a user gesture. */
export function createSounds() {
  let context = null;

  function unlock() {
    try {
      if (context === null) {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        if (AudioContext === undefined) return;
        context = new AudioContext();
      }
      if (context.state === 'suspended') void context.resume();
    } catch {
      context = null;
    }
  }

  function tone(frequency, seconds, type, gainValue, slideTo) {
    if (context === null) return;
    try {
      const now = context.currentTime;
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = type;
      oscillator.frequency.setValueAtTime(frequency, now);
      if (slideTo !== undefined) oscillator.frequency.exponentialRampToValueAtTime(slideTo, now + seconds);
      gain.gain.setValueAtTime(gainValue, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + seconds);
      oscillator.connect(gain);
      gain.connect(context.destination);
      oscillator.start(now);
      oscillator.stop(now + seconds + 0.02);
    } catch {
      // A sound that cannot start is dropped, never an error.
    }
  }

  return {
    unlock,
    /** A low thump when a foot meets the ball. */
    kick() {
      tone(140, 0.12, 'sine', 0.35, 55);
    },
    /** A short chirp when a pass leaves the foot. */
    pass() {
      tone(620, 0.09, 'triangle', 0.18, 880);
    },
    /** The referee's whistle: one blast to start, three to finish. */
    whistle(blasts) {
      for (let index = 0; index < blasts; index += 1) {
        window.setTimeout(() => tone(2350, 0.28, 'square', 0.1), index * 340);
      }
    },
    /** The crowd roars: a rising run of notes after a goal. */
    goalCheer() {
      const notes = [523, 659, 784, 1047];
      notes.forEach((frequency, index) => {
        window.setTimeout(() => tone(frequency, 0.35, 'triangle', 0.22), index * 110);
      });
    },
  };
}
