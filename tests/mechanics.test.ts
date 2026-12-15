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

describe('generated mechanics', () => {
  const has = (n: number) => {
    const l = generateLevel(n);
    return { long: !!l.long?.length, tied: !!l.ties?.length, locked: !!l.locks?.length, wind: !!l.wind?.length };
  };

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
