// Level generator. Every generated level is solvable by construction:
// kites are added one at a time, and a new kite is only allowed if its flight
// path to the edge (wind included) does not cross any kite already placed.
// Releasing kites in reverse order of placement therefore always works.
//
// The other mechanics keep that promise too:
// - Tied kites are added together as one step, so they are released together.
// - A key is always given to a kite placed AFTER the kite it unlocks, so the key
//   flies first when releasing in reverse order.
// - Wind tiles are placed first and never change.
// - A spinner is placed like any other kite (its way out is clear when it is added),
//   then shown turned to a different starting direction. Turning is free for the player.
// - Firecrackers only ever release extra kites, which never makes a level unsolvable.
import { Board, DIRS as CLOCKWISE, DIR_CHAR, DIR_STEP, isPerpendicular, type Dir, type LevelData } from './board';
import { hashSeed, makeRng, type Rng } from './rng';

export const FIRST_GENERATED_LEVEL = 31;
const DIRS: Dir[] = ['up', 'down', 'left', 'right'];

/** Level where each mechanic first appears (a 1-screen tutorial is shown there). */
export const MECHANIC_UNLOCK = { long: 12, tied: 25, locked: 40, wind: 60, spinner: 80, firecracker: 100 } as const;

/** From this level on, levels mix all kite types, each level with its own favourite. */
export const MIX_FROM = 120;
export type Mechanic = keyof typeof MECHANIC_UNLOCK;

export type LevelKind = 'normal' | 'spike' | 'breather';

/** A harder "spike" every 10 levels, followed by 2 easy "breather" levels. */
export function levelKind(n: number): LevelKind {
  if (n >= 10 && n % 10 === 0) return 'spike';
  if (n > 10 && (n % 10 === 1 || n % 10 === 2)) return 'breather';
  return 'normal';
}

export interface Difficulty {
  solvable: boolean;
  kites: number;
  /** Rounds needed if every free kite is released each round (longest chain). */
  depth: number;
  /** Average of 1 / (free choices) over a full solve: 1 means only one choice every time. */
  forced: number;
  /** Combined difficulty score. Higher is harder. */
  score: number;
}

/**
 * Measure how hard a level is by simulating a solve. Tied kites count as one unit,
 * and a padlock counts as "release the key kite first".
 */
export function measureDifficulty(level: LevelData): Difficulty {
  const board = Board.fromLevel(level);
  const kites = [...board.kites.values()];
  const unitOf = new Map<number, number>();
  const units: number[][] = [];
  for (const k of kites) {
    if (unitOf.has(k.id)) continue;
    const ids = board.group(k).map((g) => g.id);
    ids.forEach((id) => unitOf.set(id, units.length));
    units.push(ids);
  }
  const n = units.length;
  // Each unit has one or more "options": sets of units that must go first.
  // A normal kite has one option; a spinner has one per direction it could face.
  // (Firecrackers are ignored here: they only make a level easier.)
  const options: Set<number>[][] = units.map((ids, u) => {
    const first = board.kites.get(ids[0])!;
    const dirs: Dir[] = first.spin ? CLOCKWISE : [first.dir];
    const out: Set<number>[] = [];
    for (const dir of dirs) {
      const set = new Set<number>();
      let loop = false;
      for (const id of ids) {
        const k = board.kites.get(id)!;
        const path = board.flightPath(first.spin ? { r: k.r, c: k.c, dir } : k);
        if (path.loop) loop = true;
        for (const { r, c } of path.cells) {
          const other = board.at(r, c);
          if (other && unitOf.get(other.id) !== u) set.add(unitOf.get(other.id)!);
        }
        if (k.lock !== null)
          for (const h of kites) if (h.key === k.lock && unitOf.get(h.id) !== u) set.add(unitOf.get(h.id)!);
      }
      if (!loop) out.push(set);
    }
    return out;
  });

  // Counters: how many blockers are left for each option. A unit is free once any option reaches 0.
  const simulate = (onStep: (free: Set<number>) => number[]): number[][] => {
    const left = options.map((opts) => opts.map((o) => o.size));
    const watchers: [number, number][][] = units.map(() => []);
    options.forEach((opts, u) => opts.forEach((o, j) => o.forEach((b) => watchers[b].push([u, j]))));
    const done = new Array<boolean>(n).fill(false);
    const free = new Set<number>();
    options.forEach((opts, u) => opts.some((o) => o.size === 0) && free.add(u));
    const rounds: number[][] = [];
    while (free.size > 0) {
      const picked = onStep(free);
      rounds.push(picked);
      for (const p of picked) {
        free.delete(p);
        done[p] = true;
      }
      for (const p of picked)
        for (const [u, j] of watchers[p]) if (--left[u][j] === 0 && !done[u]) free.add(u);
    }
    return rounds;
  };
  // One unit at a time (lowest first): count the choices at each step.
  let invSum = 0;
  const steps = simulate((free) => {
    invSum += 1 / free.size;
    let pick = Infinity;
    for (const f of free) if (f < pick) pick = f;
    return [pick];
  });
  // Everything free at once: the number of rounds is the longest chain.
  const waves = simulate((free) => [...free]);
  const solvable = steps.length === n;
  const depth = waves.length;
  const forced = steps.length ? invSum / steps.length : 0;
  const score = 0.3 * kites.length + 1.0 * depth + 12 * forced;
  return { solvable, kites: kites.length, depth, forced, score };
}

export interface GenParams {
  cols: number;
  rows: number;
  kites: number;
  /** 0..1: how strongly the builder prefers long "release this first" chains. */
  hardness: number;
  /** Chance that a kite is a long kite. */
  longChance: number;
  ties: number;
  locks: number;
  wind: number;
  spinners: number;
  firecrackers: number;
}

/** Board size, kite count and mechanics for a generated level number. */
export function paramsFor(n: number): GenParams {
  const p = Math.max(0, n - FIRST_GENERATED_LEVEL);
  const kind = levelKind(n);
  let cols = Math.min(12, 7 + Math.floor(p / 60));
  let density = Math.min(0.56, 0.4 + p * 0.00035);
  if (kind === 'spike') {
    cols = Math.min(12, cols + 1);
    density = Math.min(0.62, density + 0.06);
  } else if (kind === 'breather') {
    cols = Math.max(6, cols - 1);
    density -= 0.1;
  }
  const rows = Math.min(14, cols + (cols >= 9 ? 2 : 1));
  // Kite caps keep big boards playable in about 30-90 seconds.
  const cap = kind === 'spike' ? 76 : kind === 'breather' ? 44 : 60;
  const kites = Math.min(cap, Math.round(cols * rows * density));
  let hardness = Math.min(1, p / 700);
  if (kind === 'spike') hardness = Math.min(1, hardness + 0.4);
  if (kind === 'breather') hardness *= 0.5;

  const easy = kind === 'breather';
  const longChance = n >= MECHANIC_UNLOCK.long ? Math.min(0.32, 0.18 + p / 1500) : 0;
  const ties = n >= MECHANIC_UNLOCK.tied ? (easy ? 1 : 1 + (n >= 50 ? 1 : 0) + (n >= 100 ? 1 : 0)) : 0;
  const locks = n >= MECHANIC_UNLOCK.locked ? (easy ? 1 : 1 + (n >= 70 ? 1 : 0) + (n >= 130 ? 1 : 0)) : 0;
  let wind = n >= MECHANIC_UNLOCK.wind ? (easy ? 1 : Math.min(4, 1 + Math.floor((n - 60) / 40))) : 0;
  let spinners = n >= MECHANIC_UNLOCK.spinner ? (easy ? 1 : Math.min(3, 1 + Math.floor((n - 80) / 15))) : 0;
  let firecrackers = n >= MECHANIC_UNLOCK.firecracker ? (easy ? 1 : Math.min(3, 1 + Math.floor((n - 100) / 15))) : 0;
  let ties2 = ties;
  let locks2 = locks;
  let longChance2 = longChance;
  if (n >= MIX_FROM) {
    // Mix: each level gets a favourite kite type (more of it) and a quiet one (less of it).
    const rng = makeRng(hashSeed(0x4d4958, n));
    const favourite = Math.floor(rng() * 6);
    const quiet = (favourite + 1 + Math.floor(rng() * 5)) % 6;
    const adjust = (i: number, v: number, more: number) => (i === favourite ? v + more : i === quiet ? Math.max(0, v - 1) : v);
    longChance2 = favourite === 0 ? Math.min(0.42, longChance + 0.1) : quiet === 0 ? longChance * 0.6 : longChance;
    ties2 = adjust(1, ties, 2);
    locks2 = Math.min(4, adjust(2, locks, 2)); // one key colour per padlock (4 colours)
    wind = adjust(3, wind, 2);
    spinners = adjust(4, spinners, 2);
    firecrackers = adjust(5, firecrackers, 1);
  }
  return { cols, rows, kites, hardness, longChance: longChance2, ties: ties2, locks: locks2, wind, spinners, firecrackers };
}

interface Placed {
  r: number;
  c: number;
  dir: Dir;
  len: number;
  tie: number | null;
  lock: number | null;
  key: number | null;
  chain: number;
  spin: boolean;
  fire: boolean;
}

/** Build one candidate board with the solvable-by-construction method. */
export function buildCandidate(params: GenParams, rng: Rng): LevelData {
  const { rows, cols, kites, hardness } = params;
  const size = rows * cols;
  const looks = 2 + Math.round(hardness * 6);
  const randomPick = 0.25 - 0.2 * hardness;
  const owner = new Array<number>(size).fill(-1); // index into placed[]
  const wind = new Array<Dir | null>(size).fill(null);
  // pull[i] = longest chain of placed kites whose flight path crosses cell i.
  // Putting a new kite there makes that chain one longer (a deeper puzzle).
  const pull = new Array<number>(size).fill(0);
  const placed: Placed[] = [];
  let kiteCount = 0;

  // Wind tiles first, away from the outer edge so their effect is visible.
  for (let w = 0, tries = 0; w < params.wind && tries < 200; tries++) {
    const r = 1 + Math.floor(rng() * (rows - 2));
    const c = 1 + Math.floor(rng() * (cols - 2));
    const i = r * cols + c;
    if (wind[i]) continue;
    wind[i] = DIRS[Math.floor(rng() * 4)];
    w++;
  }

  const inside = (r: number, c: number) => r >= 0 && c >= 0 && r < rows && c < cols;
  const bodyOf = (r: number, c: number, dir: Dir, len: number) => {
    const { dr, dc } = DIR_STEP[dir];
    const out: number[] = [];
    for (let i = 0; i < len; i++) {
      const rr = r - dr * i;
      const cc = c - dc * i;
      if (!inside(rr, cc)) return null;
      out.push(rr * cols + cc);
    }
    return out;
  };
  /** Cells the head passes through (wind included), or null if blocked or looping. */
  const pathOf = (r: number, c: number, dir: Dir, own: number[], avoid: number[] = []): number[] | null => {
    const out: number[] = [];
    const seen = new Set<number>();
    for (;;) {
      r += DIR_STEP[dir].dr;
      c += DIR_STEP[dir].dc;
      if (!inside(r, c)) return out;
      const i = r * cols + c;
      if (owner[i] >= 0 || own.includes(i) || avoid.includes(i)) return null;
      out.push(i);
      const w = wind[i];
      if (w && isPerpendicular(w, dir)) dir = w;
      const state = i * 4 + DIRS.indexOf(dir);
      if (seen.has(state)) return null;
      seen.add(state);
    }
  };
  const cellsFree = (cells: number[]) => cells.every((i) => owner[i] < 0 && !wind[i]);

  const pickCell = (): number => {
    let best = -1;
    for (let s = 0; s < looks; s++) {
      const i = Math.floor(rng() * size);
      if (owner[i] >= 0 || wind[i]) continue;
      if (best < 0 || pull[i] > pull[best]) best = i;
    }
    if (rng() < randomPick) {
      const i = Math.floor(rng() * size);
      if (owner[i] < 0 && !wind[i]) best = i;
    }
    return best;
  };

  /** Try to find a direction for a kite with head at cell i. Prefers long flight paths. */
  const chooseDir = (i: number, len: number, avoid: number[] = []) => {
    const r = Math.floor(i / cols);
    const c = i % cols;
    let best: { dir: Dir; body: number[]; path: number[] } | null = null;
    let bestScore = -1;
    const start = Math.floor(rng() * 4);
    for (let d = 0; d < 4; d++) {
      const dir = DIRS[(start + d) % 4];
      const body = bodyOf(r, c, dir, len);
      if (!body || !cellsFree(body) || body.some((b) => avoid.includes(b))) continue;
      const path = pathOf(r, c, dir, body, avoid);
      if (!path) continue;
      const score = path.length + rng() * 3;
      if (score > bestScore) {
        best = { dir, body, path };
        bestScore = score;
      }
    }
    return best;
  };

  const commit = (i: number, dir: Dir, len: number, body: number[], path: number[]): number => {
    const chain = Math.max(...body.map((b) => pull[b])) + 1;
    const idx = placed.length;
    placed.push({ r: Math.floor(i / cols), c: i % cols, dir, len, tie: null, lock: null, key: null, chain, spin: false, fire: false });
    body.forEach((b) => (owner[b] = idx));
    for (const p of path) if (chain > pull[p]) pull[p] = chain;
    kiteCount++;
    return idx;
  };

  let tiesLeft = params.ties;
  let locksLeft = params.locks;
  let keyColour = 0;
  let attempts = 0;
  while (kiteCount < kites && attempts < kites * 80) {
    attempts++;
    const i = pickCell();
    if (i < 0) continue;

    // Tied pair: two kites added in the same step.
    if (tiesLeft > 0 && kiteCount >= 2 && kites - kiteCount >= 2 && rng() < 0.18) {
      const a = chooseDir(i, 1);
      if (!a) continue;
      const r = Math.floor(i / cols);
      const c = i % cols;
      let done = false;
      for (let t = 0; t < 12 && !done; t++) {
        const r2 = r + Math.floor(rng() * 5) - 2;
        const c2 = c + Math.floor(rng() * 5) - 2;
        if (!inside(r2, c2) || (r2 === r && c2 === c)) continue;
        const j = r2 * cols + c2;
        if (owner[j] >= 0 || wind[j] || a.path.includes(j)) continue;
        const b = chooseDir(j, 1, [i]);
        if (!b) continue;
        const ia = commit(i, a.dir, 1, a.body, a.path);
        const ib = commit(j, b.dir, 1, b.body, b.path);
        placed[ia].tie = ib;
        placed[ib].tie = ia;
        tiesLeft--;
        done = true;
      }
      continue;
    }

    const len = rng() < params.longChance ? (rng() < 0.3 ? 3 : 2) : 1;
    const choice = chooseDir(i, len) ?? (len > 1 ? chooseDir(i, 1) : null);
    if (!choice) continue;
    const idx = commit(i, choice.dir, choice.body.length, choice.body, choice.path);

    // Padlocks: this new kite carries a key that opens an EARLIER kite.
    if (locksLeft > 0 && keyColour < 4 && kiteCount > 4 && rng() < 0.2) {
      const candidates = placed
        .map((p, k) => ({ p, k }))
        .filter(({ p, k }) => k !== idx && p.tie === null && p.lock === null && p.key === null);
      if (candidates.length > 0) {
        const target = candidates[Math.floor(rng() * candidates.length)];
        target.p.lock = keyColour;
        placed[idx].key = keyColour;
        keyColour++;
        locksLeft--;
      }
    }
  }

  // Spinners and firecrackers: picked from single, untied kites.
  const singles = () => placed.filter((p) => p.len === 1 && p.tie === null && !p.spin && !p.fire);
  for (let s = 0; s < params.spinners; s++) {
    const list = singles();
    if (list.length === 0) break;
    list[Math.floor(rng() * list.length)].spin = true;
  }
  for (let f = 0; f < params.firecrackers; f++) {
    // Firecrackers are most fun with kites around them.
    const list = singles();
    if (list.length === 0) break;
    const crowd = (p: Placed) =>
      [[-1, 0], [1, 0], [0, -1], [0, 1]].filter(([dr, dc]) => inside(p.r + dr, p.c + dc) && owner[(p.r + dr) * cols + p.c + dc] >= 0).length;
    const best = list.filter((p) => crowd(p) >= 3);
    const pool = best.length ? best : list;
    pool[Math.floor(rng() * pool.length)].fire = true;
  }

  // Write out the level.
  const lines: string[][] = Array.from({ length: rows }, () => new Array<string>(cols).fill('.'));
  const level: LevelData = { grid: [] };
  const long: [number, number, number][] = [];
  const ties: [number, number, number, number][] = [];
  const locks: [number, number, number][] = [];
  const keys: [number, number, number][] = [];
  const spin: [number, number][] = [];
  const fire: [number, number][] = [];
  placed.forEach((p, k) => {
    const body = bodyOf(p.r, p.c, p.dir, p.len)!;
    // A spinner starts turned away from its way out (1-3 quarter turns).
    const shown = p.spin ? CLOCKWISE[(CLOCKWISE.indexOf(p.dir) + 1 + Math.floor(rng() * 3)) % 4] : p.dir;
    body.forEach((b, j) => (lines[Math.floor(b / cols)][b % cols] = j === 0 ? DIR_CHAR[shown] : '+'));
    if (p.spin) spin.push([p.r, p.c]);
    if (p.fire) fire.push([p.r, p.c]);
    if (p.len > 1) long.push([p.r, p.c, p.len]);
    if (p.tie !== null && p.tie > k) ties.push([p.r, p.c, placed[p.tie].r, placed[p.tie].c]);
    if (p.lock !== null) locks.push([p.r, p.c, p.lock]);
    if (p.key !== null) keys.push([p.r, p.c, p.key]);
  });
  level.grid = lines.map((l) => l.join(''));
  if (long.length) level.long = long;
  if (ties.length) level.ties = ties;
  if (locks.length) level.locks = locks;
  if (keys.length) level.keys = keys;
  if (spin.length) level.spin = spin;
  if (fire.length) level.fire = fire;
  const windList: [number, number, string][] = [];
  wind.forEach((w, i) => w && windList.push([Math.floor(i / cols), i % cols, DIR_CHAR[w]]));
  if (windList.length) level.wind = windList;
  return level;
}

/** Target difficulty score for normal levels: rises quickly at first, then levels off gently. */
export function targetDifficulty(n: number): number {
  const p = Math.max(0, n - FIRST_GENERATED_LEVEL);
  return 17 + 25 * (1 - Math.exp(-p / 250));
}

const CANDIDATES = 6;
const cache = new Map<number, LevelData>();

/** Pick the best of several seeded candidates for the given level kind. */
function pickBest(params: GenParams, kind: LevelKind, target: number, seed: (i: number) => number): LevelData {
  let best: LevelData | null = null;
  let bestGap = Infinity;
  // Spikes look at more candidates so they are reliably harder than their neighbours.
  const count = kind === 'spike' ? CANDIDATES * 2 : CANDIDATES;
  for (let i = 0; i < count; i++) {
    const cand = buildCandidate(params, makeRng(seed(i)));
    const d = measureDifficulty(cand);
    // Spikes take the hardest candidate, breathers the easiest, normal levels the one closest to the curve.
    const gap = kind === 'spike' ? -d.score : kind === 'breather' ? d.score : Math.abs(d.score - target);
    if (d.solvable && gap < bestGap) {
      best = cand;
      bestGap = gap;
    }
  }
  return best ?? buildCandidate(params, makeRng(seed(99)));
}

/** The generated level for number n (always the same for everyone). */
export function generateLevel(n: number): LevelData {
  const hit = cache.get(n);
  if (hit) return hit;
  const level = pickBest(paramsFor(n), levelKind(n), targetDifficulty(n), (i) => hashSeed(0x4b495445, n, i));
  if (cache.size > 200) cache.clear();
  cache.set(n, level);
  return level;
}

/**
 * The daily challenge for a calendar day (same for everyone on that day).
 * Slightly harder than a normal level, using basic and long kites only, so every
 * player who has unlocked the challenge already knows all its rules.
 */
export function generateDailyChallenge(dayNumber: number): LevelData {
  const base = paramsFor(45);
  const params: GenParams = { ...base, cols: 8, rows: 9, kites: 36, hardness: 0.8, longChance: 0.25, ties: 0, locks: 0, wind: 0, spinners: 0, firecrackers: 0 };
  return pickBest(params, 'spike', 0, (i) => hashSeed(0x44415931, dayNumber, i));
}

/** Which kite types a festival's levels use (on top of basic and long kites). */
export interface EventMix {
  ties: number;
  locks: number;
  wind: number;
  firecrackers: number;
}

/**
 * Festival level i (0-based) of a festival path. Gentle at first, a bit harder every
 * 5th level. Same for everyone in the same festival.
 */
export function generateEventLevel(seed: number, i: number, mix: EventMix): LevelData {
  const ramp = Math.min(1, i / 14);
  const peak = i % 5 === 4;
  const cols = 6 + Math.round(ramp * 2) + (peak ? 1 : 0);
  const rows = cols + 1;
  const base = paramsFor(36);
  const params: GenParams = {
    ...base,
    cols,
    rows,
    kites: Math.round(cols * rows * (0.38 + ramp * 0.12 + (peak ? 0.04 : 0))),
    hardness: 0.25 + ramp * 0.35 + (peak ? 0.25 : 0),
    longChance: 0.22,
    ties: i >= 1 ? mix.ties : 0,
    locks: i >= 2 ? mix.locks : 0,
    wind: i >= 2 ? mix.wind : 0,
    spinners: 0,
    firecrackers: mix.firecrackers,
  };
  return pickBest(params, peak ? 'spike' : 'normal', 0, (k) => hashSeed(seed, i, k));
}
