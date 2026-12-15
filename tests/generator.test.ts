import { describe, expect, it } from 'vitest';
import { Board, analyse } from '../src/game/board';
import { generateLevel, levelKind, measureDifficulty, paramsFor, targetDifficulty } from '../src/game/generator';

const FIRST = 31;
const LAST = 2000;

describe('level generator', { timeout: 120_000 }, () => {
  const scores = new Map<number, number>();
  for (let n = FIRST; n <= LAST; n++) {
    const d = measureDifficulty(generateLevel(n));
    scores.set(n, d.score);
  }

  it('the first 2,000 levels are all solvable', () => {
    for (let n = FIRST; n <= LAST; n++) {
      const level = generateLevel(n);
      expect(measureDifficulty(level).solvable, `level ${n}`).toBe(true);
      // Double-check with the independent step-by-step solver used by the game.
      if (n % 25 === 0) expect(analyse(Board.fromLevel(level)).solvable, `level ${n}`).toBe(true);
    }
  });

  it('is the same for everyone (same level number, same board)', () => {
    for (const n of [31, 57, 100, 999, 2000]) {
      const a = JSON.stringify(generateLevel(n));
      expect(a).toBe(JSON.stringify(generateLevel(n)));
    }
  });

  it('respects board size limits and kite counts', () => {
    for (let n = FIRST; n <= LAST; n++) {
      const level = generateLevel(n);
      const p = paramsFor(n);
      expect(level.grid.length).toBe(p.rows);
      expect(level.grid[0].length).toBe(p.cols);
      expect(p.cols).toBeLessThanOrEqual(12);
      expect(p.rows).toBeLessThanOrEqual(14);
      const kites = level.grid.join('').replace(/\./g, '').length;
      expect(kites, `level ${n}`).toBeGreaterThanOrEqual(Math.floor(p.kites * 0.85));
    }
  });

  it('spike levels are harder, and breather levels easier, than the normal levels around them', () => {
    for (let start = FIRST - 1; start + 10 <= LAST; start += 10) {
      const normals: number[] = [];
      for (let n = start + 1; n <= start + 10; n++) if (n >= FIRST && levelKind(n) === 'normal') normals.push(scores.get(n)!);
      if (normals.length === 0) continue;
      const mean = normals.reduce((a, b) => a + b, 0) / normals.length;
      for (let n = start + 1; n <= start + 10; n++) {
        if (n < FIRST) continue;
        if (levelKind(n) === 'spike') expect(scores.get(n)!, `spike ${n}`).toBeGreaterThan(mean);
        if (levelKind(n) === 'breather') expect(scores.get(n)!, `breather ${n}`).toBeLessThan(mean);
      }
    }
  });

  it('normal levels follow the smooth difficulty curve', () => {
    let previousBlock = 0;
    for (let start = FIRST; start + 100 <= LAST + 1; start += 100) {
      const normals: number[] = [];
      for (let n = start; n < start + 100; n++) if (levelKind(n) === 'normal') normals.push(scores.get(n)!);
      const mean = normals.reduce((a, b) => a + b, 0) / normals.length;
      // Never noticeably easier than the block before.
      expect(mean, `block ${start}`).toBeGreaterThan(previousBlock * 0.97);
      previousBlock = mean;
      // Close to the target curve.
      const target = targetDifficulty(start + 50);
      expect(Math.abs(mean - target) / target, `block ${start}`).toBeLessThan(0.2);
    }
  });

  it('every 10th level is a spike, followed by 2 breathers', () => {
    expect(levelKind(40)).toBe('spike');
    expect(levelKind(41)).toBe('breather');
    expect(levelKind(42)).toBe('breather');
    expect(levelKind(43)).toBe('normal');
  });
});
