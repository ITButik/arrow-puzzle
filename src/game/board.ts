// Pure game rules for the kite board. No drawing here, so it can be tested.
//
// Mechanics:
// - Basic kite: flies in its direction if every cell to the edge is empty.
// - Long kite: takes 2–3 cells in a line (body behind the head). The way ahead must be clear.
// - Tied kites: two kites joined by a string. They fly together; both ways must be clear.
// - Locked kite: has a padlock that opens only after the kite carrying the matching key has flown.
// - Wind tile: an empty cell with wind. A kite flying over it turns to follow the wind
//   (only when the wind blows across its path; wind along its path changes nothing).
// - Spinner kite (1 cell): each tap turns it a quarter turn clockwise; a double-tap releases it.
//   Turning is free, so for solving it counts as free if ANY of its 4 directions is clear.
// - Firecracker kite (1 cell): when it flies, every kite next to it whose way is clear flies too
//   (and a firecracker set off this way sets off its own neighbours). This only ever helps.

export type Dir = 'up' | 'down' | 'left' | 'right';

export interface Kite {
  id: number;
  /** Head cell. */
  r: number;
  c: number;
  dir: Dir;
  /** Number of cells the kite covers (1–3). The body trails behind the head. */
  len: number;
  /** Index into the kite colour palette. */
  color: number;
  /** Id of the kite this one is tied to, or null. */
  tie: number | null;
  /** Key colour needed to open this kite's padlock, or null. */
  lock: number | null;
  /** Key colour this kite carries, or null. */
  key: number | null;
  /** Spinner kite: tap to turn, double-tap to fly. */
  spin?: boolean;
  /** Firecracker kite: sets off its neighbours when it flies. */
  fire?: boolean;
}

/** A level as stored in JSON (handcrafted) or produced by the generator. Coordinates are [row, col]. */
export interface LevelData {
  /** Rows top to bottom. '.' empty, '^' 'v' '<' '>' kite heads, '+' body cell of a long kite. */
  grid: string[];
  /** Long kites: head row, head col, length (2–3). */
  long?: [number, number, number][];
  /** Tied pairs: head row/col of the first kite, head row/col of the second. */
  ties?: [number, number, number, number][];
  /** Locked kites: head row, head col, key colour. */
  locks?: [number, number, number][];
  /** Key carriers: head row, head col, key colour. */
  keys?: [number, number, number][];
  /** Wind tiles: row, col, direction character. */
  wind?: [number, number, string][];
  /** Spinner kites (1 cell): row, col. The grid shows the direction they start in. */
  spin?: [number, number][];
  /** Firecracker kites (1 cell): row, col. */
  fire?: [number, number][];
}

export const DIR_STEP: Record<Dir, { dr: number; dc: number }> = {
  up: { dr: -1, dc: 0 },
  down: { dr: 1, dc: 0 },
  left: { dr: 0, dc: -1 },
  right: { dr: 0, dc: 1 },
};

export const CHAR_DIR: Record<string, Dir> = { '^': 'up', v: 'down', '<': 'left', '>': 'right' };
export const DIR_CHAR: Record<Dir, string> = { up: '^', down: 'v', left: '<', right: '>' };

export const DIRS: Dir[] = ['up', 'right', 'down', 'left'];

/** The direction a quarter turn clockwise from d. */
export function turnRight(d: Dir): Dir {
  return DIRS[(DIRS.indexOf(d) + 1) % 4];
}

export function isPerpendicular(a: Dir, b: Dir): boolean {
  return (a === 'up' || a === 'down') !== (b === 'up' || b === 'down');
}

export interface FlightPath {
  /** Cells the head passes through, in order, until it leaves the board. */
  cells: { r: number; c: number }[];
  /** Points where wind turns the kite: the cell and the new direction. */
  turns: { r: number; c: number; dir: Dir }[];
  /** Direction when leaving the board. */
  exitDir: Dir;
  /** True if wind would send the kite round in circles forever (never allowed in real levels). */
  loop: boolean;
}

export interface BlockInfo {
  /** The kite in the way (or the key kite for a padlock). Null for a wind loop. */
  kite: Kite | null;
  reason: 'path' | 'lock' | 'loop';
}

export class Board {
  readonly rows: number;
  readonly cols: number;
  /** cells[r * cols + c] = kite id or -1 when empty. */
  private cells: number[];
  /** wind[r * cols + c] = wind direction or null. */
  readonly wind: (Dir | null)[];
  readonly kites = new Map<number, Kite>();

  constructor(rows: number, cols: number) {
    this.rows = rows;
    this.cols = cols;
    this.cells = new Array<number>(rows * cols).fill(-1);
    this.wind = new Array<Dir | null>(rows * cols).fill(null);
  }

  static fromLevel(level: LevelData): Board {
    const rows = level.grid.length;
    const cols = level.grid[0]?.length ?? 0;
    const board = new Board(rows, cols);
    const lengths = new Map<string, number>();
    for (const [r, c, len] of level.long ?? []) lengths.set(`${r},${c}`, len);
    for (const [r, c, ch] of level.wind ?? []) {
      const dir = CHAR_DIR[ch];
      if (!dir) throw new Error(`Bad wind '${ch}' at ${r},${c}`);
      board.wind[r * cols + c] = dir;
    }
    // First collect every '+' body cell, then let each long kite claim its own.
    const bodyCells = new Set<string>();
    level.grid.forEach((line, r) => {
      if (line.length !== cols) throw new Error(`Row ${r} has length ${line.length}, expected ${cols}`);
      [...line].forEach((ch, c) => ch === '+' && bodyCells.add(`${r},${c}`));
    });
    let id = 0;
    level.grid.forEach((line, r) => {
      [...line].forEach((ch, c) => {
        if (ch === '.' || ch === '+') return;
        const dir = CHAR_DIR[ch];
        if (!dir) throw new Error(`Unknown cell '${ch}' at ${r},${c}`);
        const len = lengths.get(`${r},${c}`) ?? 1;
        // Colour is picked from position so it stays the same every time the level is played.
        const kite: Kite = { id, r, c, dir, len, color: (r * 7 + c * 3 + id) % 6, tie: null, lock: null, key: null };
        id++;
        for (const cell of board.kiteCells(kite).slice(1)) {
          const key = `${cell.r},${cell.c}`;
          if (!bodyCells.delete(key)) throw new Error(`Long kite at ${r},${c} needs a '+' body cell at ${key}`);
        }
        board.add(kite);
      });
    });
    if (bodyCells.size > 0) throw new Error(`Body cells without a long kite: ${[...bodyCells].join(' ')}`);

    const head = (r: number, c: number): Kite => {
      const k = board.at(r, c);
      if (!k || k.r !== r || k.c !== c) throw new Error(`No kite head at ${r},${c}`);
      return k;
    };
    for (const [r1, c1, r2, c2] of level.ties ?? []) {
      const a = head(r1, c1);
      const b = head(r2, c2);
      a.tie = b.id;
      b.tie = a.id;
    }
    for (const [r, c, colour] of level.locks ?? []) head(r, c).lock = colour;
    for (const [r, c, colour] of level.keys ?? []) head(r, c).key = colour;
    for (const [r, c] of level.spin ?? []) {
      const k = head(r, c);
      if (k.len !== 1 || k.tie !== null) throw new Error(`Spinner at ${r},${c} must be a single, untied kite`);
      k.spin = true;
    }
    for (const [r, c] of level.fire ?? []) {
      const k = head(r, c);
      if (k.len !== 1) throw new Error(`Firecracker at ${r},${c} must be a single-cell kite`);
      k.fire = true;
    }
    return board;
  }

  clone(): Board {
    const b = new Board(this.rows, this.cols);
    for (let i = 0; i < this.wind.length; i++) b.wind[i] = this.wind[i];
    for (const k of this.kites.values()) b.add({ ...k });
    return b;
  }

  inside(r: number, c: number): boolean {
    return r >= 0 && c >= 0 && r < this.rows && c < this.cols;
  }

  /** Head first, then the body cells behind it. */
  kiteCells(k: Pick<Kite, 'r' | 'c' | 'dir' | 'len'>): { r: number; c: number }[] {
    const { dr, dc } = DIR_STEP[k.dir];
    const out: { r: number; c: number }[] = [];
    for (let i = 0; i < k.len; i++) out.push({ r: k.r - dr * i, c: k.c - dc * i });
    return out;
  }

  add(kite: Kite): void {
    this.kites.set(kite.id, kite);
    for (const { r, c } of this.kiteCells(kite)) this.cells[r * this.cols + c] = kite.id;
  }

  remove(id: number): void {
    const k = this.kites.get(id);
    if (!k) return;
    for (const { r, c } of this.kiteCells(k)) this.cells[r * this.cols + c] = -1;
    this.kites.delete(id);
  }

  at(r: number, c: number): Kite | undefined {
    if (!this.inside(r, c)) return undefined;
    const id = this.cells[r * this.cols + c];
    return id >= 0 ? this.kites.get(id) : undefined;
  }

  windAt(r: number, c: number): Dir | null {
    return this.inside(r, c) ? this.wind[r * this.cols + c] : null;
  }

  /** The kite plus its tied partner (if any): they always fly together. */
  group(k: Kite): Kite[] {
    if (k.tie === null) return [k];
    const p = this.kites.get(k.tie);
    return p ? [k, p] : [k];
  }

  /** Where the kite's head travels when released (wind included), ignoring other kites. */
  flightPath(k: Pick<Kite, 'r' | 'c' | 'dir'>): FlightPath {
    let dir = k.dir;
    let r = k.r;
    let c = k.c;
    const cells: { r: number; c: number }[] = [];
    const turns: { r: number; c: number; dir: Dir }[] = [];
    const seen = new Set<number>();
    for (;;) {
      r += DIR_STEP[dir].dr;
      c += DIR_STEP[dir].dc;
      if (!this.inside(r, c)) return { cells, turns, exitDir: dir, loop: false };
      cells.push({ r, c });
      const w = this.wind[r * this.cols + c];
      if (w && isPerpendicular(w, dir)) {
        dir = w;
        turns.push({ r, c, dir });
      }
      const state = (r * this.cols + c) * 4 + ['up', 'down', 'left', 'right'].indexOf(dir);
      if (seen.has(state)) return { cells, turns, exitDir: dir, loop: true };
      seen.add(state);
    }
  }

  /** The kite carrying a key of this colour that is still on the board, if any. */
  keyHolder(colour: number): Kite | undefined {
    for (const k of this.kites.values()) if (k.key === colour) return k;
    return undefined;
  }

  /** Why this kite cannot fly right now, or null if it (and its tied partner) can fly. */
  blockerOf(kite: Kite): BlockInfo | null {
    const group = this.group(kite);
    const ids = new Set(group.map((g) => g.id));
    for (const m of group) {
      if (m.lock !== null) {
        const holder = this.keyHolder(m.lock);
        if (holder && !ids.has(holder.id)) return { kite: holder, reason: 'lock' };
      }
    }
    for (const m of group) {
      const path = this.flightPath(m);
      if (path.loop) return { kite: null, reason: 'loop' };
      for (const { r, c } of path.cells) {
        const id = this.cells[r * this.cols + c];
        if (id >= 0 && !ids.has(id)) return { kite: this.kites.get(id)!, reason: 'path' };
      }
    }
    return null;
  }

  canFly(kite: Kite): boolean {
    return this.blockerOf(kite) === null;
  }

  freeKites(): Kite[] {
    return [...this.kites.values()].filter((k) => this.canFly(k));
  }

  /**
   * For a spinner: a direction it could fly in right now (its current one first), or null.
   * For other kites: its own direction if it can fly, or null.
   */
  flyableDir(kite: Kite): Dir | null {
    if (this.canFly(kite)) return kite.dir;
    if (!kite.spin) return null;
    const start = kite.dir;
    let found: Dir | null = null;
    for (let i = 1; i < 4 && !found; i++) {
      kite.dir = DIRS[(DIRS.indexOf(start) + i) % 4];
      if (this.canFly(kite)) found = kite.dir;
    }
    kite.dir = start;
    return found;
  }

  /** Turn a spinner a quarter turn clockwise. */
  rotate(kite: Kite): void {
    if (kite.spin) kite.dir = turnRight(kite.dir);
  }

  /**
   * Remove a kite and its tied partner. If a firecracker flies, its neighbours that can
   * fly (in the way they point now) go too. Returns every kite removed, in order.
   */
  release(kite: Kite): Kite[] {
    const out = [...this.group(kite)];
    for (const g of out) this.remove(g.id);
    const fuses = out.filter((k) => k.fire);
    while (fuses.length > 0) {
      const f = fuses.shift()!;
      for (const [dr, dc] of [[-1, 0], [0, 1], [1, 0], [0, -1]]) {
        const n = this.at(f.r + dr, f.c + dc);
        if (!n || !this.canFly(n)) continue;
        const group = this.group(n);
        for (const g of group) this.remove(g.id);
        out.push(...group);
        fuses.push(...group.filter((g) => g.fire));
      }
    }
    return out;
  }

  get isEmpty(): boolean {
    return this.kites.size === 0;
  }
}

export interface SolveReport {
  solvable: boolean;
  kites: number;
  /** How many "waves" are needed if every free kite is released at once each wave. */
  depth: number;
  /** Number of free kites at each step when releasing one group at a time (lowest id first). */
  freeAtEachStep: number[];
}

/** Kites that can fly now, counting spinners that could fly after turning. */
export function playableKites(board: Board): Kite[] {
  return [...board.kites.values()].filter((k) => board.flyableDir(k) !== null);
}

/** Turn a kite (if it is a spinner) to a direction it can fly in, then release it. */
function playOne(board: Board, k: Kite): void {
  const dir = board.flyableDir(k);
  if (dir) k.dir = dir;
  board.release(k);
}

/**
 * Check a board can be fully cleared. Releasing kites only ever opens paths and
 * padlocks (never closes them), and spinners can always be turned for free, so
 * greedily releasing any playable kite is enough.
 */
export function analyse(board: Board): SolveReport {
  const kites = board.kites.size;
  const wave = board.clone();
  let depth = 0;
  while (!wave.isEmpty) {
    const free = playableKites(wave);
    if (free.length === 0) break;
    free.forEach((k) => wave.kites.has(k.id) && wave.flyableDir(k) && playOne(wave, k));
    depth++;
  }
  const solvable = wave.isEmpty;

  const step = board.clone();
  const freeAtEachStep: number[] = [];
  while (!step.isEmpty) {
    const free = playableKites(step);
    if (free.length === 0) break;
    freeAtEachStep.push(free.length);
    playOne(step, free[0]);
  }
  return { solvable, kites, depth, freeAtEachStep };
}
