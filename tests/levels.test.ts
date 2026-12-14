import { describe, expect, it } from 'vitest';
import { Board, analyse } from '../src/game/board';
import { LEVELS } from '../src/levels';

describe('handcrafted levels', () => {
  it('has the first 15 levels', () => {
    expect(LEVELS.length).toBeGreaterThanOrEqual(15);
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
    expect(board.blockerOf(right)?.id).toBe(down.id);
    expect(board.blockerOf(down)?.id).toBe(up.id);
    expect(board.blockerOf(up)?.id).toBe(down.id);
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
