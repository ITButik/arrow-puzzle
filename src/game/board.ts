// Pure game rules for the kite board. No drawing here, so it can be tested.

export type Dir = 'up' | 'down' | 'left' | 'right';

export interface Kite {
  id: number;
  r: number;
  c: number;
  dir: Dir;
  /** Index into the kite colour palette. */
  color: number;
}

export interface LevelData {
  /** Rows of the board, top to bottom. '.' = empty, '^' 'v' '<' '>' = kite pointing that way. */
  grid: string[];
}

export const DIR_STEP: Record<Dir, { dr: number; dc: number }> = {
  up: { dr: -1, dc: 0 },
  down: { dr: 1, dc: 0 },
  left: { dr: 0, dc: -1 },
  right: { dr: 0, dc: 1 },
};

const CHAR_DIR: Record<string, Dir> = { '^': 'up', v: 'down', '<': 'left', '>': 'right' };

export class Board {
  readonly rows: number;
  readonly cols: number;
  /** cells[r][c] = kite id or -1 when empty. */
  private cells: number[][];
  readonly kites = new Map<number, Kite>();

  constructor(rows: number, cols: number) {
    this.rows = rows;
    this.cols = cols;
    this.cells = Array.from({ length: rows }, () => new Array<number>(cols).fill(-1));
  }

  static fromLevel(level: LevelData): Board {
    const rows = level.grid.length;
    const cols = level.grid[0]?.length ?? 0;
    const board = new Board(rows, cols);
    let id = 0;
    level.grid.forEach((line, r) => {
      if (line.length !== cols) throw new Error(`Row ${r} has length ${line.length}, expected ${cols}`);
      [...line].forEach((ch, c) => {
        if (ch === '.') return;
        const dir = CHAR_DIR[ch];
        if (!dir) throw new Error(`Unknown cell '${ch}' at ${r},${c}`);
        // Colour is picked from position so it stays the same every time the level is played.
        board.add({ id: id++, r, c, dir, color: (r * 7 + c * 3 + id) % 6 });
      });
    });
    return board;
  }

  clone(): Board {
    const b = new Board(this.rows, this.cols);
    for (const k of this.kites.values()) b.add({ ...k });
    return b;
  }

  add(kite: Kite): void {
    this.kites.set(kite.id, kite);
    this.cells[kite.r][kite.c] = kite.id;
  }

  remove(id: number): void {
    const k = this.kites.get(id);
    if (!k) return;
    this.cells[k.r][k.c] = -1;
    this.kites.delete(id);
  }

  at(r: number, c: number): Kite | undefined {
    if (r < 0 || c < 0 || r >= this.rows || c >= this.cols) return undefined;
    const id = this.cells[r][c];
    return id >= 0 ? this.kites.get(id) : undefined;
  }

  /** The first kite standing in the flight path of `kite`, or null if the way to the edge is clear. */
  blockerOf(kite: Kite): Kite | null {
    const { dr, dc } = DIR_STEP[kite.dir];
    let r = kite.r + dr;
    let c = kite.c + dc;
    while (r >= 0 && c >= 0 && r < this.rows && c < this.cols) {
      const other = this.at(r, c);
      if (other) return other;
      r += dr;
      c += dc;
    }
    return null;
  }

  canFly(kite: Kite): boolean {
    return this.blockerOf(kite) === null;
  }

  freeKites(): Kite[] {
    return [...this.kites.values()].filter((k) => this.canFly(k));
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
  /** Number of free kites at each step when releasing one kite at a time (lowest id first). */
  freeAtEachStep: number[];
}

/**
 * Check a board can be fully cleared. Releasing a kite only ever opens paths
 * (never closes them), so greedily releasing any free kite is enough.
 */
export function analyse(board: Board): SolveReport {
  const kites = board.kites.size;
  let wave = board.clone();
  let depth = 0;
  while (!wave.isEmpty) {
    const free = wave.freeKites();
    if (free.length === 0) break;
    free.forEach((k) => wave.remove(k.id));
    depth++;
  }
  const solvable = wave.isEmpty;

  const step = board.clone();
  const freeAtEachStep: number[] = [];
  while (!step.isEmpty) {
    const free = step.freeKites();
    if (free.length === 0) break;
    freeAtEachStep.push(free.length);
    step.remove(free[0].id);
  }
  return { solvable, kites, depth, freeAtEachStep };
}
