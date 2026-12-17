// Chests: what they contain and how they are opened.
// Chests are only earned by playing (never bought). After 10 chests in a row
// without an Epic (or better) kite, the next chest always contains one.
import { KITES, RARITY_INFO, type CollectibleKite, type Rarity } from './catalog';
import type { ChestType, SaveData } from '../save';

export const PITY_LIMIT = 10;

export interface ChestInfo {
  name: string;
  cards: number;
  coins: number;
  /** Lowest rarity guaranteed for one of the cards. */
  guarantee: Rarity | null;
  color: string;
}

export const CHEST_INFO: Record<ChestType, ChestInfo> = {
  level: { name: 'Level chest', cards: 2, coins: 250, guarantee: null, color: '#c98a4b' },
  star: { name: 'Star chest', cards: 3, coins: 600, guarantee: null, color: '#e0a800' },
  city: { name: 'City chest', cards: 5, coins: 2000, guarantee: 'rare', color: '#7b61ff' },
  epic: { name: 'Epic kite chest', cards: 3, coins: 500, guarantee: 'epic', color: '#9b5de5' },
  streak: { name: 'Streak chest', cards: 3, coins: 800, guarantee: 'rare', color: '#ff6b3d' },
};

const ORDER: Rarity[] = ['common', 'rare', 'epic', 'legendary'];

export interface ChestCard {
  kite: CollectibleKite;
  isNew: boolean;
  /** Coins given instead when this kite is a duplicate. */
  coins: number;
}

export interface ChestResult {
  type: ChestType;
  cards: ChestCard[];
  coins: number;
}

function rollRarity(rand: () => number, atLeast: Rarity | null): Rarity {
  let x = rand();
  let r: Rarity = 'common';
  for (const rarity of ['legendary', 'epic', 'rare'] as Rarity[]) {
    const c = RARITY_INFO[rarity].chance;
    if (x < c) {
      r = rarity;
      break;
    }
    x -= c;
  }
  if (atLeast && ORDER.indexOf(r) < ORDER.indexOf(atLeast)) r = atLeast;
  return r;
}

function pickKite(rand: () => number, rarity: Rarity, save: SaveData, taken: Set<string>): CollectibleKite {
  const pool = KITES.filter((k) => k.rarity === rarity);
  // Gently favour kites the player does not have yet (duplicates still happen and turn into coins).
  const missing = pool.filter((k) => !save.collection[k.id] && !taken.has(k.id));
  const from = missing.length > 0 && rand() < 0.6 ? missing : pool;
  return from[Math.floor(rand() * from.length)];
}

/** Open a chest: decide its contents and add them to the save. */
export function openChest(type: ChestType, save: SaveData, rand: () => number = Math.random): ChestResult {
  const info = CHEST_INFO[type];
  const pityDue = save.chestsSinceEpic >= PITY_LIMIT;
  const cards: ChestCard[] = [];
  const taken = new Set<string>();
  let gotEpic = false;
  for (let i = 0; i < info.cards; i++) {
    let guarantee: Rarity | null = null;
    if (i === 0) guarantee = pityDue ? 'epic' : info.guarantee;
    const rarity = rollRarity(rand, guarantee);
    const kite = pickKite(rand, rarity, save, taken);
    taken.add(kite.id);
    const owned = save.collection[kite.id] ?? 0;
    const isNew = owned === 0;
    save.collection[kite.id] = owned + 1;
    const coins = isNew ? 0 : RARITY_INFO[rarity].duplicateCoins;
    cards.push({ kite, isNew, coins });
    if (rarity === 'epic' || rarity === 'legendary') gotEpic = true;
  }
  save.chestsSinceEpic = gotEpic ? 0 : save.chestsSinceEpic + 1;
  const coins = info.coins + cards.reduce((a, c) => a + c.coins, 0);
  save.coins += coins;
  save.stats.coinsEarned += coins;
  save.stats.chestsOpened++;
  // Show the best card last for a nicer reveal.
  cards.sort((a, b) => ORDER.indexOf(a.kite.rarity) - ORDER.indexOf(b.kite.rarity));
  return { type, cards, coins };
}

/** How many more chests until an Epic is guaranteed (1 = the very next chest). */
export function chestsUntilEpic(save: SaveData): number {
  return Math.max(1, PITY_LIMIT - save.chestsSinceEpic);
}
