// Level generator. Every generated level is solvable by construction:
// kites are added one at a time, and a new kite is only allowed if its flight
// path to the edge does not cross any kite already placed. Releasing kites in
// reverse order of placement therefore always works.
import type { Dir, LevelData } from './board';
import { DIR_STEP } from './board';
import { hashSeed, makeRng, type Rng } from './rng';

export const FIRST_GENERATED_LEVEL = 31;
const DIR_CHAR: Record<Dir, string> = { up: '^', down: 'v', left: '<', right: '>' };
const CHAR_DIR: Record<string, Dir> = { '^': 'up', v: 'down', '<': 'left', '>': 'right' };
const DIRS: Dir[] = ['up', 'down', 'left', 'right'];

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
  /** Average of 1 / (free kites) over a full solve: 1 means only one choice every time. */
  forced: number;
  /** Combined difficulty score. Higher is harder. */
  score: number;
}

/** Measure how hard a level is by simulating a solve. Fast: linear in kites × path length. */
export function measureDifficulty(level: LevelData): Difficulty {
  const rows = level.grid.length;
  const cols = level.grid[0]?.length ?? 0;
  const idAt: number[] = new Array(rows * cols).fill(-1);
  const kites: { r: number; c: number; dir: Dir }[] = [];
  level.grid.forEach((line, r) => {
    for (let c = 0; c < cols; c++) {
      const dir = CHAR_DIR[line[c]];
      if (dir) {
        idAt[r * cols + c] = kites.length;
        kites.push({ r, c, dir });
      }
    }
  });
  const n = kites.length;
  const blockedBy = new Array<number>(n).fill(0);
  const dependents: number[][] = kites.map(() => []);
  const blockers: number[][] = kites.map(() => []);
  kites.forEach((k, i) => {
    const { dr, dc } = DIR_STEP[k.dir];
    let r = k.r + dr;
    let c = k.c + dc;
    while (r >= 0 && c >= 0 && r < rows && c < cols) {
      const j = idAt[r * cols + c];
      if (j >= 0) {
        blockedBy[i]++;
        dependents[j].push(i);
        blockers[i].push(j);
      }
      r += dr;
      c += dc;
    }
  });

  // Release one kite at a time (lowest id first) and count the choices at each step.
  const left = blockedBy.slice();
  const free = new Set<number>();
  for (let i = 0; i < n; i++) if (left[i] === 0) free.add(i);
  const order: number[] = [];
  let invSum = 0;
  while (free.size > 0) {
    invSum += 1 / free.size;
    let pick = Infinity;
    for (const f of free) if (f < pick) pick = f;
    free.delete(pick);
    order.push(pick);
    for (const d of dependents[pick]) if (--left[d] === 0) free.add(d);
  }
  const solvable = order.length === n;

  // Depth = longest chain of "must release this first".
  const wave = new Array<number>(n).fill(1);
  let depth = n > 0 ? 1 : 0;
  for (const i of order) {
    for (const b of blockers[i]) wave[i] = Math.max(wave[i], wave[b] + 1);
    depth = Math.max(depth, wave[i]);
  }
  const forced = order.length ? invSum / order.length : 0;
  const score = 0.3 * n + 1.0 * depth + 12 * forced;
  return { solvable, kites: n, depth, forced, score };
}

export interface GenParams {
  cols: number;
  rows: number;
  kites: number;
  /** 0..1: how strongly the builder prefers long "release this first" chains. */
  hardness: number;
}

/** Board size and kite count for a generated level number. */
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
  const cap = kind === 'spike' ? 72 : kind === 'breather' ? 44 : 60;
  const kites = Math.min(cap, Math.round(cols * rows * density));
  let hardness = Math.min(1, p / 700);
  if (kind === 'spike') hardness = Math.min(1, hardness + 0.3);
  if (kind === 'breather') hardness *= 0.5;
  return { cols, rows, kites, hardness };
}

/** Build one candidate board with the solvable-by-construction method. */
function buildCandidate(params: GenParams, rng: Rng): LevelData {
  const { rows, cols, kites, hardness } = params;
  const looks = 2 + Math.round(hardness * 6);
  const randomPick = 0.25 - 0.2 * hardness;
  const size = rows * cols;
  const grid: (Dir | null)[] = new Array(size).fill(null);
  // chain[i] = length of the "release this first" chain ending at the kite on cell i.
  const chain = new Array<number>(size).fill(0);
  // pull[i] = longest chain of placed kites whose flight path crosses cell i.
  // Putting a new kite there makes that chain one longer (a deeper puzzle).
  const pull = new Array<number>(size).fill(0);
  let placed = 0;
  let attempts = 0;

  const pathLength = (r: number, c: number, dir: Dir): number => {
    // Number of cells to the edge, or -1 if a placed kite is in the way.
    const { dr, dc } = DIR_STEP[dir];
    let rr = r + dr;
    let cc = c + dc;
    let len = 0;
    while (rr >= 0 && cc >= 0 && rr < rows && cc < cols) {
      if (grid[rr * cols + cc]) return -1;
      len++;
      rr += dr;
      cc += dc;
    }
    return len;
  };

  while (placed < kites && attempts < kites * 80) {
    attempts++;
    // Look at a few empty cells and usually take the one that extends the longest chain.
    let best = -1;
    for (let s = 0; s < looks; s++) {
      const i = Math.floor(rng() * size);
      if (grid[i]) continue;
      if (best < 0 || pull[i] > pull[best]) best = i;
    }
    if (best < 0) continue;
    if (rng() < randomPick) {
      const i = Math.floor(rng() * size);
      if (!grid[i]) best = i;
    }
    const r = Math.floor(best / cols);
    const c = best % cols;
    // Prefer long flight paths: later kites are more likely to land in them.
    let chosen: Dir | null = null;
    let chosenLen = -1;
    const start = Math.floor(rng() * 4);
    for (let d = 0; d < 4; d++) {
      const dir = DIRS[(start + d) % 4];
      const len = pathLength(r, c, dir);
      if (len < 0) continue;
      const jitter = rng() * 3;
      if (len + jitter > chosenLen) {
        chosen = dir;
        chosenLen = len + jitter;
      }
    }
    if (!chosen) continue;
    grid[best] = chosen;
    chain[best] = pull[best] + 1;
    placed++;
    const { dr, dc } = DIR_STEP[chosen];
    let rr = r + dr;
    let cc = c + dc;
    while (rr >= 0 && cc >= 0 && rr < rows && cc < cols) {
      const j = rr * cols + cc;
      if (chain[best] > pull[j]) pull[j] = chain[best];
      rr += dr;
      cc += dc;
    }
  }

  const lines: string[] = [];
  for (let r = 0; r < rows; r++) {
    let line = '';
    for (let c = 0; c < cols; c++) {
      const d = grid[r * cols + c];
      line += d ? DIR_CHAR[d] : '.';
    }
    lines.push(line);
  }
  return { grid: lines };
}

/** Target difficulty score for normal levels: rises quickly at first, then levels off gently. */
export function targetDifficulty(n: number): number {
  const p = Math.max(0, n - FIRST_GENERATED_LEVEL);
  return 17 + 25 * (1 - Math.exp(-p / 250));
}

const CANDIDATES = 6;
const cache = new Map<number, LevelData>();

/** The generated level for number n (always the same for everyone). */
export function generateLevel(n: number): LevelData {
  const hit = cache.get(n);
  if (hit) return hit;
  const params = paramsFor(n);
  const kind = levelKind(n);
  const target = targetDifficulty(n);
  let best: LevelData | null = null;
  let bestGap = Infinity;
  for (let i = 0; i < CANDIDATES; i++) {
    const cand = buildCandidate(params, makeRng(hashSeed(0x4b495445, n, i)));
    const d = measureDifficulty(cand);
    // Spikes take the hardest candidate, breathers the easiest, normal levels the one closest to the curve.
    const gap = kind === 'spike' ? -d.score : kind === 'breather' ? d.score : Math.abs(d.score - target);
    if (d.solvable && gap < bestGap) {
      best = cand;
      bestGap = gap;
    }
  }
  const level = best ?? buildCandidate(params, makeRng(n));
  if (cache.size > 200) cache.clear();
  cache.set(n, level);
  return level;
}
