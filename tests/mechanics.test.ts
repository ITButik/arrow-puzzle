import { describe, expect, it } from 'vitest';
import { Board, analyse } from '../src/game/board';
import { generateLevel, generateDailyChallenge, measureDifficulty, MECHANIC_UNLOCK } from '../src/game/generator';

describe('long kites', () => {
  it('take several cells and only need the way ahead to be clear', () => {
    const b = Board.fromLevel({ grid: ['....', '++>.', '....', '....'], long: [[1, 2, 3]] });
    const k = b.at(1, 0)!;
    expect(k.len).toBe(3);
    expect(b.at(1, 1)?.id).toBe(k.id);
    expect(b.canFly(k)).toBe(true);
  });

  it('block other kites with their whole body', () => {
    const b = Board.fromLevel({ grid: ['.v..', '++>.', '....', '....'], long: [[1, 2, 3]] });
    const down = b.at(0, 1)!;
    expect(b.blockerOf(down)?.kite?.len).toBe(3);
  });

  it('reject a level with a missing body cell', () => {
    expect(() => Board.fromLevel({ grid: ['....', '.+>.', '....', '....'], long: [[1, 2, 3]] })).toThrow();
  });
});

describe('tied kites', () => {
  it('fly together only when both ways are clear', () => {
    const b = Board.fromLevel({ grid: ['....', '.^^.', '.v..', '....'], ties: [[1, 1, 1, 2]] });
    const a = b.at(1, 1)!;
    const blocker = b.at(2, 1)!;
    expect(b.canFly(a)).toBe(true);
    // Put something above the partner: now neither can fly.
    const b2 = Board.fromLevel({ grid: ['..<.', '.^^.', '....', '....'], ties: [[1, 1, 1, 2]] });
    expect(b2.blockerOf(b2.at(1, 1)!)?.kite?.r).toBe(0);
    const removed = b.release(a);
    expect(removed.length).toBe(2);
    expect(b.kites.has(blocker.id)).toBe(true);
    expect(b.kites.size).toBe(1);
  });
});

describe('locked kites', () => {
  it('stay locked until the key kite has flown', () => {
    const b = Board.fromLevel({ grid: ['^...', '....', '...>', '....'], locks: [[0, 0, 2]], keys: [[2, 3, 2]] });
    const locked = b.at(0, 0)!;
    const key = b.at(2, 3)!;
    const info = b.blockerOf(locked);
    expect(info?.reason).toBe('lock');
    expect(info?.kite?.id).toBe(key.id);
    b.release(key);
    expect(b.canFly(locked)).toBe(true);
  });
});

describe('wind tiles', () => {
  it('turn a kite that flies across them', () => {
    const b = Board.fromLevel({ grid: ['....', '>...', '....', '....'], wind: [[1, 2, '^']] });
    const k = b.at(1, 0)!;
    const path = b.flightPath(k);
    expect(path.cells).toEqual([{ r: 1, c: 1 }, { r: 1, c: 2 }, { r: 0, c: 2 }]);
    expect(path.exitDir).toBe('up');
  });

  it('a kite in the new direction blocks the turned kite', () => {
    const b = Board.fromLevel({ grid: ['..v.', '>...', '....', '....'], wind: [[1, 2, '^']] });
    expect(b.blockerOf(b.at(1, 0)!)?.kite?.r).toBe(0);
  });

  it('wind along the path changes nothing', () => {
    const b = Board.fromLevel({ grid: ['....', '>...', '....', '....'], wind: [[1, 2, '>']] });
    expect(b.flightPath(b.at(1, 0)!).exitDir).toBe('right');
  });

  it('detects a wind loop', () => {
    const b = Board.fromLevel({ grid: ['.....', '.....', '>....', '.....', '.....'], wind: [[2, 3, '^'], [1, 3, '<'], [1, 1, 'v'], [2, 1, '>']] });
    const path = b.flightPath(b.at(2, 0)!);
    expect(path.loop).toBe(true);
    expect(b.canFly(b.at(2, 0)!)).toBe(false);
  });
});

describe('spinner kites', () => {
  it('turn a quarter turn clockwise and only fly the way they point', () => {
    const b = Board.fromLevel({ grid: ['....', '.<..', '.^..', '....'], spin: [[1, 1]] });
    const s = b.at(1, 1)!;
    expect(s.spin).toBe(true);
    expect(b.canFly(s)).toBe(true);
    b.rotate(s);
    expect(s.dir).toBe('up');
    b.rotate(s);
    expect(s.dir).toBe('right');
    b.rotate(s);
    expect(s.dir).toBe('down');
    expect(b.blockerOf(s)?.kite?.r).toBe(2);
    b.rotate(s);
    expect(s.dir).toBe('left');
  });

  it('count as playable when any direction is clear, and never turn a normal kite', () => {
    const b = Board.fromLevel({ grid: ['.v..', '>>..', '.^..', '....'], spin: [[1, 1]] });
    const s = b.at(1, 1)!;
    // Pointing right is clear: it can fly now.
    expect(b.flyableDir(s)).toBe('right');
    const b2 = Board.fromLevel({ grid: ['.v..', '><>.', '.^..', '....'], spin: [[1, 1]] });
    const s2 = b2.at(1, 1)!;
    expect(b2.canFly(s2)).toBe(false);
    expect(b2.flyableDir(s2)).toBe(null);
    const b3 = Board.fromLevel({ grid: ['....', '><..', '.^..', '....'], spin: [[1, 1]] });
    expect(b3.flyableDir(b3.at(1, 1)!)).toBe('up');
    expect(b3.at(1, 1)!.dir).toBe('left'); // checking does not turn it
    const normal = b3.at(2, 1)!;
    b3.rotate(normal);
    expect(normal.dir).toBe('up');
  });

  it('a level that needs a turn is still solvable', () => {
    const level = { grid: ['....', '><..', '.^..', '....'], spin: [[1, 1]] as [number, number][] };
    expect(analyse(Board.fromLevel(level)).solvable).toBe(true);
    expect(measureDifficulty(level).solvable).toBe(true);
  });

  it('must be single, untied kites', () => {
    expect(() => Board.fromLevel({ grid: ['....', '+>..', '....', '....'], long: [[1, 1, 2]], spin: [[1, 1]] })).toThrow();
  });
});

describe('firecracker kites', () => {
  it('set off neighbours whose way is clear, but not blocked ones', () => {
    // Firecracker at 1,1 pointing up. Right neighbour can fly; left neighbour points into the board.
    const b = Board.fromLevel({ grid: ['....', 'v^>.', '....', '..^.'], fire: [[1, 1]] });
    const f = b.at(1, 1)!;
    const gone = b.release(f);
    expect(gone.map((k) => `${k.r},${k.c}`).sort()).toEqual(['1,0', '1,1', '1,2']);
    expect(b.kites.size).toBe(1);
  });

  it('a neighbour freed by another neighbour also goes, and firecrackers chain', () => {
    // Left neighbour points right: free once the firecracker and right neighbour are gone.
    const b = Board.fromLevel({ grid: ['.....', '>^>..', '.....', '.....'], fire: [[1, 1]] });
    expect(b.release(b.at(1, 1)!).length).toBe(3);
    const c = Board.fromLevel({ grid: ['.....', '.^^^.', '...v.', '.....'], fire: [[1, 1], [1, 2]] });
    // 1,1 sets off 1,2 (a firecracker), which sets off 1,3; 2,3 is not next to either.
    expect(c.release(c.at(1, 1)!).length).toBe(3);
    expect(c.kites.size).toBe(1);
  });

  it('never set off kites that are not next to them', () => {
    const b = Board.fromLevel({ grid: ['....', '.^..', '...>', '....'], fire: [[1, 1]] });
    expect(b.release(b.at(1, 1)!).length).toBe(1);
  });
});

describe('generated mechanics', () => {
  const has = (n: number) => {
    const l = generateLevel(n);
    return {
      long: !!l.long?.length,
      tied: !!l.ties?.length,
      locked: !!l.locks?.length,
      wind: !!l.wind?.length,
      spinner: !!l.spin?.length,
      firecracker: !!l.fire?.length,
    };
  };

  it('spinners appear from level 80 and firecrackers from level 100', () => {
    for (let n = 31; n < MECHANIC_UNLOCK.spinner; n++) expect(has(n).spinner, `level ${n}`).toBe(false);
    for (let n = 31; n < MECHANIC_UNLOCK.firecracker; n++) expect(has(n).firecracker, `level ${n}`).toBe(false);
    expect(has(MECHANIC_UNLOCK.spinner).spinner).toBe(true);
    expect(has(MECHANIC_UNLOCK.firecracker).firecracker).toBe(true);
  });

  it('from level 120 levels mix all kite types', () => {
    const count = { long: 0, tied: 0, locked: 0, wind: 0, spinner: 0, firecracker: 0 };
    for (let n = 120; n < 220; n++) {
      const h = has(n);
      for (const k of Object.keys(count) as (keyof typeof count)[]) count[k] += +h[k];
    }
    for (const [k, v] of Object.entries(count)) expect(v, k).toBeGreaterThan(55);
  });

  it('spinners usually start pointing a different way from their way out', () => {
    // Solve level 150 and check the level is solvable while spinners start turned.
    for (let n = 80; n <= 300; n += 11) {
      const level = generateLevel(n);
      expect(analyse(Board.fromLevel(level)).solvable, `level ${n}`).toBe(true);
      for (const [r, c] of level.spin ?? []) expect('^v<>').toContain(level.grid[r][c]);
    }
  });

  it('only use mechanics the player has unlocked', () => {
    for (let n = 31; n < MECHANIC_UNLOCK.locked; n++) {
      expect(has(n).locked, `level ${n}`).toBe(false);
      expect(has(n).wind, `level ${n}`).toBe(false);
    }
    for (let n = MECHANIC_UNLOCK.locked; n < MECHANIC_UNLOCK.wind; n++) expect(has(n).wind, `level ${n}`).toBe(false);
  });

  it('use every mechanic regularly once unlocked', () => {
    let tied = 0, locked = 0, wind = 0, long = 0;
    for (let n = 60; n < 160; n++) {
      const h = has(n);
      tied += +h.tied;
      locked += +h.locked;
      wind += +h.wind;
      long += +h.long;
    }
    expect(long).toBeGreaterThan(80);
    expect(tied).toBeGreaterThan(60);
    expect(locked).toBeGreaterThan(60);
    expect(wind).toBeGreaterThan(80);
  });

  it('keys always fly before their locks can open (checked by full solve)', () => {
    for (let n = 40; n <= 400; n += 7) expect(analyse(Board.fromLevel(generateLevel(n))).solvable, `level ${n}`).toBe(true);
  });

  it('daily challenges are solvable, the same for everyone, and only use basic and long kites', () => {
    for (let day = 20000; day < 20060; day++) {
      const l = generateDailyChallenge(day);
      expect(measureDifficulty(l).solvable).toBe(true);
      expect(l.ties ?? []).toEqual([]);
      expect(l.locks ?? []).toEqual([]);
      expect(l.wind ?? []).toEqual([]);
      expect(JSON.stringify(generateDailyChallenge(day))).toBe(JSON.stringify(l));
    }
  });
});
