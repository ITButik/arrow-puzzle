import { describe, expect, it } from 'vitest';
import { Board, analyse } from '../src/game/board';
import { measureDifficulty } from '../src/game/generator';
import { CITIES, cityForLevel } from '../src/cities';
import { EVENT_KITES, KITES, SKY_BY_ID } from '../src/meta/catalog';
import { openChest } from '../src/meta/chests';
import { dayNumberOf } from '../src/meta/days';
import { EVENT_LEVELS, FESTIVALS, MILESTONES, activeEvent, eventLevel, festivalKites, nextEvent, recordEventWin, type FestivalKind } from '../src/meta/events';
import { defaultSave, migrate } from '../src/save';

const d = (y: number, m: number, day: number) => dayNumberOf(new Date(y, m - 1, day));

describe('festival calendar', () => {
  it('switches festivals on by date', () => {
    expect(activeEvent(d(2026, 12, 15))).toBeNull();
    expect(activeEvent(d(2026, 12, 18))?.id).toBe('winter-2026');
    expect(activeEvent(d(2027, 1, 5))?.id).toBe('winter-2026');
    expect(activeEvent(d(2027, 1, 14))?.id).toBe('uttarayan-2027');
    expect(activeEvent(d(2027, 3, 22))?.id).toBe('holi-2027');
    expect(activeEvent(d(2027, 10, 29))?.id).toBe('diwali-2027');
    expect(activeEvent(d(2027, 6, 1))).toBeNull();
    expect(nextEvent(d(2026, 12, 15))?.id).toBe('winter-2026');
  });

  it('never runs two festivals at once', () => {
    for (let t = d(2026, 1, 1); t < d(2031, 1, 1); t++) {
      const ev = activeEvent(t);
      if (ev) expect(t >= ev.start && t <= ev.end).toBe(true);
    }
  });

  it('can be previewed from the developer menu', () => {
    const ev = activeEvent(d(2027, 6, 1), 'diwali');
    expect(ev?.festival.kind).toBe('diwali');
  });
});

describe('festival levels', () => {
  it('are solvable and the same for everyone', () => {
    for (const kind of Object.keys(FESTIVALS) as FestivalKind[]) {
      const ev = activeEvent(d(2027, 6, 1), kind)!;
      for (let i = 0; i < EVENT_LEVELS; i++) {
        const level = eventLevel(ev, i);
        expect(measureDifficulty(level).solvable, `${kind} ${i}`).toBe(true);
        expect(analyse(Board.fromLevel(level)).solvable, `${kind} ${i}`).toBe(true);
        expect(JSON.stringify(eventLevel(ev, i))).toBe(JSON.stringify(level));
      }
    }
  });

  it('never use spinner kites (festivals are open from level 8)', () => {
    for (const kind of Object.keys(FESTIVALS) as FestivalKind[]) {
      const ev = activeEvent(d(2027, 6, 1), kind)!;
      for (let i = 0; i < EVENT_LEVELS; i++) expect(eventLevel(ev, i).spin ?? []).toEqual([]);
    }
  });
});

describe('festival rewards', () => {
  it('gives the 3 prize kites, an Epic chest and the sky at the milestones', () => {
    const save = defaultSave();
    const ev = activeEvent(d(2027, 1, 14))!;
    let kites = 0;
    for (let i = 0; i < EVENT_LEVELS; i++) {
      const res = recordEventWin(save, ev, i);
      kites += res.rewards.filter((r) => r.kite).length;
    }
    expect(kites).toBe(MILESTONES.length);
    for (const k of festivalKites('uttarayan')) expect(save.collection[k.id]).toBe(1);
    expect(save.chests).toContain('epic');
    expect(save.skies).toContain('ev-uttarayan');
    expect(save.events[ev.id]).toEqual({ done: EVENT_LEVELS, claimed: MILESTONES.length });
    // Replaying does not give prizes again.
    expect(recordEventWin(save, ev, 3).rewards).toEqual([]);
  });

  it('festival kites and skies exist and never come from chests', () => {
    for (const f of Object.values(FESTIVALS)) {
      expect(festivalKites(f.kind).length).toBe(3);
      expect(SKY_BY_ID.get(f.sky)?.festival).toBeTruthy();
    }
    const save = defaultSave();
    const ids = new Set(EVENT_KITES.map((k) => k.id));
    for (let i = 0; i < 200; i++) for (const c of openChest('epic', save).cards) expect(ids.has(c.kite.id)).toBe(false);
    expect(KITES.some((k) => ids.has(k.id))).toBe(false);
  });

  it('old saves get empty festival progress', () => {
    const s = migrate({ version: 4, unlockedLevel: 50 });
    expect(s.events).toEqual({});
    expect(s.devEvent).toBe('');
  });
});

describe('city journey', () => {
  it('visits 12 cities in order, then open skies', () => {
    expect(CITIES.map((c) => c.id)).toEqual(['jaipur', 'ahmedabad', 'varanasi', 'mumbai', 'kolkata', 'delhi', 'rio', 'tokyo', 'paris', 'newyork', 'cairo', 'sydney']);
    CITIES.forEach((c, i) => {
      expect(c.first).toBe(i * 20 + 1);
      expect(c.last).toBe(i * 20 + 20);
      expect(cityForLevel(c.first)).toBe(c);
      expect(cityForLevel(c.last)).toBe(c);
    });
    expect(cityForLevel(241).name).toBe('Open Skies');
    expect(cityForLevel(241).first).toBe(241);
    expect(cityForLevel(260).first).toBe(241);
    expect(cityForLevel(261).first).toBe(261);
  });
});
