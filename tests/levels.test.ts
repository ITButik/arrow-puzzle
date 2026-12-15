import { describe, expect, it } from 'vitest';
import { Board, analyse } from '../src/game/board';
import { HANDCRAFTED as LEVELS } from '../src/levels';

describe('handcrafted levels', () => {
  it('has the first 30 levels', () => {
    expect(LEVELS.length).toBe(30);
  });

  LEVELS.forEach((level, i) => {
    it(`level ${i + 1} is a valid, solvable board`, () => {
      const board = Board.fromLevel(level);
      expect(board.rows).toBeGreaterThanOrEqual(4);
      expect(board.cols).toBeGreaterThanOrEqual(4);
      expect(board.kites.size).toBeGreaterThanOrEqual(3);
      const report = analyse(board);
      expect(report.solvable).toBe(true);
    });
  });

  it('every level after level 2 needs some thinking (not all kites free at the start)', () => {
    LEVELS.slice(2).forEach((level) => {
      expect(analyse(Board.fromLevel(level)).depth).toBeGreaterThan(1);
    });
  });
});

describe('board rules', () => {
  it('a kite flies only when its path to the edge is empty', () => {
    const board = Board.fromLevel({ grid: ['>.v.', '....', '..^.', '....'] });
    const right = board.at(0, 0)!;
    const down = board.at(0, 2)!;
    const up = board.at(2, 2)!;
    expect(board.blockerOf(right)?.kite?.id).toBe(down.id);
    expect(board.blockerOf(down)?.kite?.id).toBe(up.id);
    expect(board.blockerOf(up)?.kite?.id).toBe(down.id);
    expect(analyse(board).solvable).toBe(false);
  });

  it('removing a kite opens the path behind it', () => {
    const board = Board.fromLevel({ grid: ['>.^.', '....', '....', '....'] });
    const right = board.at(0, 0)!;
    expect(board.canFly(right)).toBe(false);
    board.remove(board.at(0, 2)!.id);
    expect(board.canFly(right)).toBe(true);
  });
});

describe('handcrafted difficulty', () => {
  it('spike levels 20 and 30 are the hardest of their ten, levels 21-22 are breathers', async () => {
    const { measureDifficulty } = await import('../src/game/generator');
    const score = (n: number) => measureDifficulty(LEVELS[n - 1]).score;
    for (const spike of [20, 30]) {
      for (let n = spike - 9; n < spike; n++) expect(score(spike), `level ${spike} vs ${n}`).toBeGreaterThan(score(n));
    }
    expect(score(21)).toBeLessThan(score(19));
    expect(score(22)).toBeLessThan(score(19));
  });
});
