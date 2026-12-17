// Festival events: bundled in the app and switched on by date (no server needed).
// Each festival has a 15-level path, 3 special kites to win and a special sky theme.
import { CITIES, type City, type CityMusic, type CityTheme } from '../cities';
import type { LevelData } from '../game/board';
import { generateEventLevel, type EventMix } from '../game/generator';
import { hashSeed } from '../game/rng';
import type { SaveData } from '../save';
import { EVENT_KITES, type CollectibleKite } from './catalog';
import { dayNumberOf } from './days';

export type FestivalKind = 'winter' | 'uttarayan' | 'holi' | 'diwali';
export type Decor = 'snow' | 'kites' | 'colour' | 'lanterns';

export const EVENT_LEVELS = 15;
/** Festivals open once the player knows the basics. */
export const EVENT_UNLOCK_LEVEL = 8;
/** Coins for each festival level. */
export const EVENT_LEVEL_COINS = 300;

export interface Milestone {
  /** Festival levels done to reach it. */
  at: number;
  coins: number;
  /** Index into the festival's 3 kites. */
  kite: number;
  /** An Epic chest too. */
  chest?: boolean;
  /** The festival sky theme too. */
  sky?: boolean;
}

export const MILESTONES: Milestone[] = [
  { at: 5, coins: 1500, kite: 0 },
  { at: 10, coins: 2500, kite: 1, chest: true },
  { at: 15, coins: 4000, kite: 2, sky: true },
];

export interface Festival {
  kind: FestivalKind;
  name: string;
  /** One line for the map and festival screen. */
  blurb: string;
  decor: Decor;
  /** Sky theme id won at the end (see catalog SKIES). */
  sky: string;
  mix: EventMix;
  /** Colours, skyline and music while playing festival levels. */
  city: City;
}

function festivalCity(id: string, name: string, theme: CityTheme, music: CityMusic, skylineFrom: string): City {
  const from = CITIES.find((c) => c.id === skylineFrom) ?? CITIES[0];
  return { id: `ev-${id}`, name, first: 0, last: 0, theme, music, drawSkyline: from.drawSkyline };
}

export const FESTIVALS: Record<FestivalKind, Festival> = {
  uttarayan: {
    kind: 'uttarayan',
    name: 'Uttarayan Kite Festival',
    blurb: 'Makar Sankranti is here! Fill the sky with kites from every rooftop.',
    decor: 'kites',
    sky: 'ev-uttarayan',
    mix: { ties: 3, locks: 0, wind: 0, firecrackers: 0 },
    city: festivalCity(
      'uttarayan',
      'Uttarayan',
      { skyTop: '#1597d6', skyMid: '#7fd0f0', skyBottom: '#fff1a8', skyline: '#e8a94c', skylineDark: '#bf7f2c', roofSlab: '#efd59f', roofA: '#fdf0cf', roofB: '#f7e3b6', accent: '#e8862a' },
      { root: 196.0, scale: [0, 2, 4, 7, 9, 12, 14, 16], bpm: 112 },
      'ahmedabad',
    ),
  },
  holi: {
    kind: 'holi',
    name: 'Holi Colour Festival',
    blurb: 'Colours everywhere! Play through the festival of colours.',
    decor: 'colour',
    sky: 'ev-holi',
    mix: { ties: 1, locks: 0, wind: 2, firecrackers: 0 },
    city: festivalCity(
      'holi',
      'Holi',
      { skyTop: '#c056d8', skyMid: '#ff8fb8', skyBottom: '#ffe27a', skyline: '#e9937f', skylineDark: '#c9675a', roofSlab: '#f2cfe0', roofA: '#fdeef5', roofB: '#f8deea', accent: '#e83e8c' },
      { root: 174.61, scale: [0, 2, 4, 7, 9, 12, 14, 16], bpm: 116 },
      'jaipur',
    ),
  },
  diwali: {
    kind: 'diwali',
    name: 'Diwali Lights',
    blurb: 'The festival of lights! Lanterns rise and firecracker kites go boom.',
    decor: 'lanterns',
    sky: 'ev-diwali',
    mix: { ties: 1, locks: 1, wind: 0, firecrackers: 2 },
    city: festivalCity(
      'diwali',
      'Diwali',
      { skyTop: '#1a0f3d', skyMid: '#4a2a7a', skyBottom: '#d9762b', skyline: '#7a4a6a', skylineDark: '#4f2c48', roofSlab: '#e3c7a6', roofA: '#f7e6cf', roofB: '#efd7b9', accent: '#f2a516' },
      { root: 146.83, scale: [0, 2, 4, 7, 9, 12, 14, 16], bpm: 84 },
      'varanasi',
    ),
  },
  winter: {
    kind: 'winter',
    name: 'Winter Lights',
    blurb: 'Snow, lights and New Year fireworks. Happy holidays!',
    decor: 'snow',
    sky: 'ev-winter',
    mix: { ties: 1, locks: 0, wind: 0, firecrackers: 1 },
    city: festivalCity(
      'winter',
      'Winter',
      { skyTop: '#0f1f4d', skyMid: '#33508f', skyBottom: '#8aa6d6', skyline: '#5b6b95', skylineDark: '#3a4670', roofSlab: '#dfe6f2', roofA: '#f7faff', roofB: '#e9eff9', accent: '#d64545' },
      { root: 164.81, scale: [0, 2, 4, 5, 7, 9, 11, 12], bpm: 92 },
      'newyork',
    ),
  },
};

/** Festival kites, in the order they are won. */
export function festivalKites(kind: FestivalKind): CollectibleKite[] {
  return EVENT_KITES.filter((k) => k.set === `ev-${kind}`);
}

// Dates. Holi and Diwali follow the Hindu calendar, so their dates are listed per year.
const HOLI: Record<number, [number, number]> = { 2027: [3, 22], 2028: [3, 11], 2029: [3, 1], 2030: [3, 20] };
const DIWALI: Record<number, [number, number]> = { 2026: [11, 8], 2027: [10, 29], 2028: [10, 17], 2029: [11, 5], 2030: [10, 26] };

export interface ActiveEvent {
  /** Unique per festival and year, e.g. "uttarayan-2027". Progress is saved under it. */
  id: string;
  festival: Festival;
  /** First and last day (day numbers, inclusive). */
  start: number;
  end: number;
}

const day = (y: number, m: number, d: number) => dayNumberOf(new Date(y, m - 1, d));

function eventsOfYear(y: number): ActiveEvent[] {
  const out: ActiveEvent[] = [
    { id: `uttarayan-${y}`, festival: FESTIVALS.uttarayan, start: day(y, 1, 9), end: day(y, 1, 20) },
    { id: `winter-${y}`, festival: FESTIVALS.winter, start: day(y, 12, 18), end: day(y + 1, 1, 5) },
  ];
  const holi = HOLI[y];
  if (holi) out.push({ id: `holi-${y}`, festival: FESTIVALS.holi, start: day(y, holi[0], holi[1]) - 6, end: day(y, holi[0], holi[1]) + 3 });
  const diwali = DIWALI[y];
  if (diwali) out.push({ id: `diwali-${y}`, festival: FESTIVALS.diwali, start: day(y, diwali[0], diwali[1]) - 7, end: day(y, diwali[0], diwali[1]) + 4 });
  return out;
}

function eventsAround(today: number): ActiveEvent[] {
  const y = new Date(today * 86400000).getUTCFullYear();
  return [...eventsOfYear(y - 1), ...eventsOfYear(y), ...eventsOfYear(y + 1)].sort((a, b) => a.start - b.start);
}

/**
 * The festival running today, if any. The developer menu can preview a festival
 * (save.devEvent), which then runs for a week from today.
 */
export function activeEvent(today: number, devEvent = ''): ActiveEvent | null {
  if (devEvent && devEvent in FESTIVALS) {
    return { id: `${devEvent}-preview`, festival: FESTIVALS[devEvent as FestivalKind], start: today, end: today + 6 };
  }
  return eventsAround(today).find((e) => today >= e.start && today <= e.end) ?? null;
}

/** The next festival that has not started yet. */
export function nextEvent(today: number): ActiveEvent | null {
  return eventsAround(today).find((e) => e.start > today) ?? null;
}

export function daysLeft(ev: ActiveEvent, today: number): number {
  return ev.end - today + 1;
}

export function eventProgress(save: SaveData, id: string): { done: number; claimed: number } {
  return save.events[id] ?? { done: 0, claimed: 0 };
}

/** Festival level i (0-based): the same for everyone in the same festival. */
export function eventLevel(ev: ActiveEvent, i: number): LevelData {
  let seed = 0;
  for (const ch of ev.id) seed = hashSeed(seed, ch.charCodeAt(0));
  return generateEventLevel(seed, i, ev.festival.mix);
}

export interface EventReward {
  coins: number;
  kite: CollectibleKite | null;
  chest: boolean;
  sky: string | null;
}

/**
 * Record a won festival level. Returns the milestone rewards reached (already added
 * to the save), and the coins for the level itself.
 */
export function recordEventWin(save: SaveData, ev: ActiveEvent, index: number): { coins: number; rewards: EventReward[] } {
  const p = { ...eventProgress(save, ev.id) };
  const first = index === p.done;
  if (first) p.done = Math.min(EVENT_LEVELS, p.done + 1);
  const coins = first ? EVENT_LEVEL_COINS : 100;
  save.coins += coins;
  save.stats.coinsEarned += coins;
  const rewards: EventReward[] = [];
  const kites = festivalKites(ev.festival.kind);
  while (p.claimed < MILESTONES.length && p.done >= MILESTONES[p.claimed].at) {
    const m = MILESTONES[p.claimed];
    const kite = kites[m.kite] ?? null;
    if (kite) save.collection[kite.id] = (save.collection[kite.id] ?? 0) + 1;
    save.coins += m.coins;
    save.stats.coinsEarned += m.coins;
    if (m.chest) save.chests.push('epic');
    let sky: string | null = null;
    if (m.sky && !save.skies.includes(ev.festival.sky)) {
      save.skies.push(ev.festival.sky);
      sky = ev.festival.sky;
    }
    rewards.push({ coins: m.coins, kite, chest: !!m.chest, sky });
    p.claimed++;
  }
  save.events[ev.id] = p;
  return { coins, rewards };
}
