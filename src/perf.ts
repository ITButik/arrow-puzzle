// Keeps the game smooth on slow phones.
// The frosted-glass blur is the most expensive part of the look. While a level is being played we
// time the frames; if the phone can't keep up (well under 60 fps) we switch to "lite" mode:
// the same colours, just without the blur. The choice is remembered for the next start.

const KEY = 'kite.lite';
const WARM_UP = 30; // first frames after a level starts are always a bit slower
const SAMPLE = 120;
const SLOW_FRAME_MS = 24; // median frame slower than this (about 42 fps) = slow phone

let frames: number[] = [];
let seen = 0;
let decided = false;

function read(): boolean {
  try {
    return localStorage.getItem(KEY) === '1';
  } catch {
    return false;
  }
}

export function isLite(): boolean {
  return document.body.classList.contains('lite');
}

export function setLite(on: boolean): void {
  document.body.classList.toggle('lite', on);
  try {
    localStorage.setItem(KEY, on ? '1' : '0');
  } catch {
    // Not saved: we just measure again next time.
  }
}

/** Call once at start-up. */
export function initPerf(): void {
  if (read()) {
    document.body.classList.add('lite');
    decided = true;
  }
}

/** Call with the time each game frame took. */
export function noteFrame(ms: number): void {
  if (decided || ms <= 0 || ms > 250) return; // > 250 ms: the app was paused, not slow
  if (++seen <= WARM_UP) return;
  frames.push(ms);
  if (frames.length < SAMPLE) return;
  frames.sort((a, b) => a - b);
  const median = frames[frames.length >> 1];
  frames = [];
  decided = true;
  if (median > SLOW_FRAME_MS) setLite(true);
}
