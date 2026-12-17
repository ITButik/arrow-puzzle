// Everything collectible or buyable: kite designs (album), kite skins and sky themes.
// All art is drawn with code from these settings, so there are no image files and no text in art.

export type Pattern = 'plain' | 'stripes' | 'dots' | 'eye' | 'moon' | 'star' | 'flower' | 'checker' | 'swirl' | 'diamond' | 'sun' | 'wave';
export type Rarity = 'common' | 'rare' | 'epic' | 'legendary';

export interface KiteDesign {
  light: string;
  dark: string;
  accent: string;
  pattern: Pattern;
}

export interface CollectibleKite {
  id: string;
  name: string;
  set: string;
  rarity: Rarity;
  design: KiteDesign;
}

export interface KiteSet {
  id: string;
  name: string;
  /** Coins for completing the set (plus the set's special skin). */
  reward: number;
  skin: string;
}

export const RARITY_INFO: Record<Rarity, { label: string; color: string; duplicateCoins: number; chance: number }> = {
  common: { label: 'Common', color: '#8a9bb0', duplicateCoins: 50, chance: 0.7 },
  rare: { label: 'Rare', color: '#3e8ef7', duplicateCoins: 150, chance: 0.22 },
  epic: { label: 'Epic', color: '#9b5de5', duplicateCoins: 400, chance: 0.07 },
  legendary: { label: 'Legendary', color: '#f5a524', duplicateCoins: 1000, chance: 0.01 },
};

type Row = [name: string, rarity: Rarity, light: string, dark: string, accent: string, pattern: Pattern];

const SET_DATA: { id: string; name: string; rows: Row[] }[] = [
  {
    id: 'peacock',
    name: 'Peacock',
    rows: [
      ['Teal Feather', 'common', '#2ec4b6', '#138a7f', '#ffd166', 'eye'],
      ['Blue Plume', 'common', '#3a86ff', '#1d4ed8', '#2ec4b6', 'stripes'],
      ['Green Fan', 'common', '#57cc99', '#22915b', '#1d4ed8', 'dots'],
      ['Jewel Eye', 'rare', '#0ea5e9', '#075985', '#facc15', 'eye'],
      ['Emerald Dance', 'rare', '#10b981', '#065f46', '#60a5fa', 'swirl'],
      ['Royal Peacock', 'epic', '#4338ca', '#1e1b4b', '#2dd4bf', 'eye'],
    ],
  },
  {
    id: 'monsoon',
    name: 'Monsoon',
    rows: [
      ['Drizzle', 'common', '#94a3b8', '#475569', '#7dd3fc', 'dots'],
      ['Puddle', 'common', '#60a5fa', '#2563eb', '#e0f2fe', 'wave'],
      ['Grey Cloud', 'common', '#cbd5e1', '#64748b', '#38bdf8', 'stripes'],
      ['Thunder', 'rare', '#6366f1', '#312e81', '#fde047', 'diamond'],
      ['Rainbow After', 'rare', '#f472b6', '#7c3aed', '#facc15', 'stripes'],
      ['Storm Rider', 'epic', '#1e293b', '#0f172a', '#38bdf8', 'swirl'],
    ],
  },
  {
    id: 'diwali',
    name: 'Diwali',
    rows: [
      ['Diya Glow', 'common', '#fb923c', '#c2410c', '#fde047', 'sun'],
      ['Rangoli', 'common', '#f43f5e', '#9f1239', '#facc15', 'flower'],
      ['Marigold', 'common', '#fbbf24', '#d97706', '#dc2626', 'flower'],
      ['Golden Lamp', 'rare', '#facc15', '#a16207', '#ef4444', 'star'],
      ['Sparkler', 'rare', '#e11d48', '#4c0519', '#fde68a', 'star'],
      ['Festival of Lights', 'epic', '#7c2d12', '#431407', '#fbbf24', 'diamond'],
    ],
  },
  {
    id: 'holi',
    name: 'Holi',
    rows: [
      ['Pink Powder', 'common', '#f472b6', '#be185d', '#facc15', 'dots'],
      ['Yellow Splash', 'common', '#fde047', '#ca8a04', '#22c55e', 'dots'],
      ['Green Burst', 'common', '#4ade80', '#15803d', '#ec4899', 'swirl'],
      ['Purple Cloud', 'rare', '#a855f7', '#6b21a8', '#fde047', 'dots'],
      ['Colour Storm', 'rare', '#06b6d4', '#be185d', '#facc15', 'swirl'],
      ['Spring Joy', 'epic', '#ec4899', '#7e22ce', '#22d3ee', 'flower'],
    ],
  },
  {
    id: 'sunrise',
    name: 'Sunrise',
    rows: [
      ['First Light', 'common', '#fdba74', '#ea580c', '#fef3c7', 'sun'],
      ['Morning Haze', 'common', '#fecaca', '#f87171', '#fde68a', 'stripes'],
      ['Golden Hour', 'common', '#fcd34d', '#d97706', '#fff7ed', 'sun'],
      ['Dawn Chorus', 'rare', '#fb7185', '#be123c', '#fde68a', 'wave'],
      ['Sun Wheel', 'rare', '#f97316', '#9a3412', '#fef08a', 'sun'],
      ['Phoenix', 'epic', '#dc2626', '#7f1d1d', '#fbbf24', 'diamond'],
    ],
  },
  {
    id: 'ocean',
    name: 'Ocean',
    rows: [
      ['Sea Foam', 'common', '#99f6e4', '#14b8a6', '#ffffff', 'wave'],
      ['Coral', 'common', '#fb7185', '#e11d48', '#fde68a', 'dots'],
      ['Deep Blue', 'common', '#3b82f6', '#1e3a8a', '#93c5fd', 'wave'],
      ['Pearl', 'rare', '#f5f5f4', '#a8a29e', '#7dd3fc', 'dots'],
      ['Manta', 'rare', '#0f766e', '#042f2e', '#5eead4', 'stripes'],
      ['Whale Song', 'epic', '#1e40af', '#172554', '#a5f3fc', 'swirl'],
    ],
  },
  {
    id: 'jungle',
    name: 'Jungle',
    rows: [
      ['Fern', 'common', '#86efac', '#16a34a', '#fef08a', 'flower'],
      ['Parrot', 'common', '#22c55e', '#166534', '#ef4444', 'stripes'],
      ['Tiger Lily', 'common', '#fb923c', '#c2410c', '#1f2937', 'stripes'],
      ['Vine', 'rare', '#4d7c0f', '#1a2e05', '#bef264', 'swirl'],
      ['Firefly', 'rare', '#365314', '#1a2e05', '#fde047', 'dots'],
      ['Tiger', 'epic', '#f59e0b', '#78350f', '#111827', 'checker'],
    ],
  },
  {
    id: 'desert',
    name: 'Desert',
    rows: [
      ['Sand Dune', 'common', '#fde68a', '#d97706', '#b45309', 'wave'],
      ['Camel Trail', 'common', '#d6a35c', '#92400e', '#fef3c7', 'dots'],
      ['Mirror Work', 'rare', '#be123c', '#4c0519', '#e5e7eb', 'diamond'],
      ['Thar Star', 'rare', '#ea580c', '#7c2d12', '#fde68a', 'star'],
      ['Golden Fort', 'epic', '#ca8a04', '#713f12', '#fef9c3', 'checker'],
      ['Desert Mirage', 'legendary', '#f0abfc', '#c026d3', '#fef08a', 'swirl'],
    ],
  },
  {
    id: 'night',
    name: 'Night Sky',
    rows: [
      ['Crescent', 'common', '#6366f1', '#3730a3', '#fef9c3', 'moon'],
      ['Twinkle', 'common', '#1e3a8a', '#0f172a', '#fde047', 'star'],
      ['Midnight', 'rare', '#312e81', '#020617', '#c4b5fd', 'moon'],
      ['Comet', 'rare', '#0ea5e9', '#0c4a6e', '#fef9c3', 'stripes'],
      ['Aurora', 'epic', '#14b8a6', '#4c1d95', '#a7f3d0', 'wave'],
      ['Galaxy', 'legendary', '#7c3aed', '#020617', '#f9a8d4', 'star'],
    ],
  },
  {
    id: 'uttarayan',
    name: 'Uttarayan',
    rows: [
      ['Patang Red', 'common', '#ef4444', '#991b1b', '#fde047', 'plain'],
      ['Patang Green', 'common', '#22c55e', '#166534', '#fde047', 'checker'],
      ['Rooftop Blue', 'rare', '#3b82f6', '#1e40af', '#fb923c', 'checker'],
      ['Sky Fighter', 'rare', '#f97316', '#7c2d12', '#ffffff', 'diamond'],
      ['Sharp Manja', 'epic', '#facc15', '#b91c1c', '#16a34a', 'stripes'],
      ['Festival King', 'legendary', '#dc2626', '#facc15', '#2563eb', 'sun'],
    ],
  },
];

const slug = (s: string) => s.toLowerCase().replace(/[^a-z]+/g, '-');

export const SETS: KiteSet[] = SET_DATA.map((s) => ({ id: s.id, name: s.name, reward: 5000, skin: `set-${s.id}` }));

export const KITES: CollectibleKite[] = SET_DATA.flatMap((s) =>
  s.rows.map(([name, rarity, light, dark, accent, pattern]) => ({
    id: `${s.id}:${slug(name)}`,
    name,
    set: s.id,
    rarity,
    design: { light, dark, accent, pattern },
  })),
);

// ---------- Festival kites (only from festival events, never from chests) ----------

const EVENT_DATA: { id: string; rows: Row[] }[] = [
  {
    id: 'ev-winter',
    rows: [
      ['Snowflake', 'rare', '#e0f2fe', '#60a5fa', '#ffffff', 'star'],
      ['Holly Bell', 'epic', '#16a34a', '#b91c1c', '#fde047', 'dots'],
      ['Midnight Firework', 'legendary', '#1e1b4b', '#7c3aed', '#fde047', 'star'],
    ],
  },
  {
    id: 'ev-uttarayan',
    rows: [
      ['Til-Gud Sweet', 'rare', '#fcd34d', '#b45309', '#ffffff', 'dots'],
      ['Rooftop Champion', 'epic', '#f43f5e', '#7e22ce', '#facc15', 'checker'],
      ['Golden Sun Kite', 'legendary', '#facc15', '#ea580c', '#dc2626', 'sun'],
    ],
  },
  {
    id: 'ev-holi',
    rows: [
      ['Pink Gulal', 'rare', '#f472b6', '#be185d', '#fde047', 'dots'],
      ['Splash', 'epic', '#22d3ee', '#7c3aed', '#facc15', 'swirl'],
      ['Rainbow Burst', 'legendary', '#f97316', '#16a34a', '#ec4899', 'stripes'],
    ],
  },
  {
    id: 'ev-diwali',
    rows: [
      ['Diya Glow', 'rare', '#fb923c', '#9a3412', '#fde047', 'sun'],
      ['Rangoli', 'epic', '#e11d48', '#4c1d95', '#22d3ee', 'flower'],
      ['Golden Lantern', 'legendary', '#fde047', '#b45309', '#dc2626', 'diamond'],
    ],
  },
];

/** Festival kites: the 3 rewards of each festival, in the order they are won. */
export const EVENT_KITES: CollectibleKite[] = EVENT_DATA.flatMap((s) =>
  s.rows.map(([name, rarity, light, dark, accent, pattern]) => ({
    id: `${s.id}:${slug(name)}`,
    name,
    set: s.id,
    rarity,
    design: { light, dark, accent, pattern },
  })),
);

export const KITE_BY_ID = new Map([...KITES, ...EVENT_KITES].map((k) => [k.id, k]));

// ---------- Monthly trophy kites (daily challenge calendar) ----------

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const TROPHY_DESIGNS: KiteDesign[] = [
  { light: '#e0f2fe', dark: '#0369a1', accent: '#fbbf24', pattern: 'star' },
  { light: '#fbcfe8', dark: '#be185d', accent: '#fde68a', pattern: 'flower' },
  { light: '#bbf7d0', dark: '#15803d', accent: '#fbbf24', pattern: 'flower' },
  { light: '#fde68a', dark: '#b45309', accent: '#16a34a', pattern: 'sun' },
  { light: '#fed7aa', dark: '#c2410c', accent: '#fef3c7', pattern: 'sun' },
  { light: '#a5f3fc', dark: '#0e7490', accent: '#fef9c3', pattern: 'wave' },
  { light: '#94a3b8', dark: '#334155', accent: '#7dd3fc', pattern: 'dots' },
  { light: '#fcd34d', dark: '#92400e', accent: '#1d4ed8', pattern: 'diamond' },
  { light: '#c4b5fd', dark: '#5b21b6', accent: '#fde68a', pattern: 'moon' },
  { light: '#fb923c', dark: '#7c2d12', accent: '#fde047', pattern: 'star' },
  { light: '#fca5a5', dark: '#991b1b', accent: '#fde68a', pattern: 'checker' },
  { light: '#f8fafc', dark: '#b91c1c', accent: '#16a34a', pattern: 'star' },
];

/** monthKey like "2026-12". */
export function trophyFor(monthKey: string): { name: string; design: KiteDesign } {
  const [y, m] = monthKey.split('-').map(Number);
  return { name: `${MONTHS[m - 1]} ${y} Trophy`, design: TROPHY_DESIGNS[(m - 1) % 12] };
}

// ---------- Kite skins (how the kites look while playing) ----------

export interface Skin {
  id: string;
  name: string;
  /** Coins in the shop, or 0 if it is free / earned another way. */
  price: number;
  /** Set that unlocks it (set rewards cannot be bought). */
  fromSet?: string;
  palette: KiteDesign[];
}

const plainPalette = (pairs: [string, string][], pattern: Pattern = 'plain', accent = '#ffffff'): KiteDesign[] =>
  pairs.map(([light, dark]) => ({ light, dark, accent, pattern }));

export const SKINS: Skin[] = [
  {
    id: 'classic',
    name: 'Classic',
    price: 0,
    palette: plainPalette([
      ['#ff4f6d', '#c9244a'],
      ['#ffb020', '#e07800'],
      ['#2ec4b6', '#138a7f'],
      ['#7b61ff', '#4b34c9'],
      ['#3fa9f5', '#1767b8'],
      ['#7ed957', '#3f9a25'],
    ]),
  },
  {
    id: 'sunset',
    name: 'Sunset',
    price: 8000,
    palette: plainPalette(
      [
        ['#ff7a59', '#c2410c'],
        ['#ffb347', '#d97706'],
        ['#ff5e8a', '#be185d'],
        ['#f9d56e', '#ca8a04'],
        ['#e76f51', '#9a3412'],
        ['#f4a261', '#b45309'],
      ],
      'stripes',
      '#fff3e0',
    ),
  },
  {
    id: 'candy',
    name: 'Candy',
    price: 12000,
    palette: plainPalette(
      [
        ['#ff9ad5', '#e0479e'],
        ['#9ad0ff', '#3b82f6'],
        ['#b8f2a0', '#22c55e'],
        ['#ffe08a', '#f59e0b'],
        ['#d6b4ff', '#8b5cf6'],
        ['#ffb3a7', '#f43f5e'],
      ],
      'dots',
    ),
  },
  {
    id: 'royal',
    name: 'Royal',
    price: 15000,
    palette: plainPalette(
      [
        ['#7c3aed', '#3b0764'],
        ['#be123c', '#4c0519'],
        ['#1d4ed8', '#172554'],
        ['#047857', '#022c22'],
        ['#b45309', '#451a03'],
        ['#9d174d', '#500724'],
      ],
      'diamond',
      '#fcd34d',
    ),
  },
  {
    id: 'neon',
    name: 'Neon',
    price: 20000,
    palette: plainPalette(
      [
        ['#39ff14', '#0a8f00'],
        ['#ff2bd6', '#a1007f'],
        ['#00e5ff', '#007a8a'],
        ['#fff200', '#a39a00'],
        ['#ff6b00', '#a34400'],
        ['#b026ff', '#5f00a3'],
      ],
      'stripes',
      '#111111',
    ),
  },
  // Set rewards: the kites of the set become the skin.
  ...SET_DATA.map((s) => ({
    id: `set-${s.id}`,
    name: `${s.name} Set`,
    price: 0,
    fromSet: s.id,
    palette: s.rows.map(([, , light, dark, accent, pattern]) => ({ light, dark, accent, pattern })),
  })),
];

export const SKIN_BY_ID = new Map(SKINS.map((s) => [s.id, s]));

// ---------- Sky themes (background while playing) ----------

export interface SkyTheme {
  id: string;
  name: string;
  price: number;
  /** null = use the city's own sky colours. */
  colors: [string, string, string] | null;
  stars?: boolean;
  /** Only won in this festival (cannot be bought). */
  festival?: string;
}

export const SKIES: SkyTheme[] = [
  { id: 'city', name: 'City Sky', price: 0, colors: null },
  { id: 'sunset', name: 'Sunset', price: 6000, colors: ['#5b4b9a', '#f08a5d', '#ffd29d'] },
  { id: 'monsoon', name: 'Monsoon', price: 8000, colors: ['#4b6274', '#8fb3bf', '#d9e4dd'] },
  { id: 'night', name: 'Starry Night', price: 10000, colors: ['#0b1437', '#24366b', '#5b5f97'], stars: true },
  { id: 'festival', name: 'Festival', price: 12000, colors: ['#ff6fa5', '#ffb36b', '#fff0a8'] },
  // Festival rewards
  { id: 'ev-winter', name: 'Snowy Night', price: 0, colors: ['#0f1f4d', '#33508f', '#8aa6d6'], stars: true, festival: 'Winter Lights' },
  { id: 'ev-uttarayan', name: 'Kite Day', price: 0, colors: ['#1597d6', '#7fd0f0', '#fff1a8'], festival: 'Uttarayan Kite Festival' },
  { id: 'ev-holi', name: 'Holi Colours', price: 0, colors: ['#c056d8', '#ff8fb8', '#ffe27a'], festival: 'Holi Colour Festival' },
  { id: 'ev-diwali', name: 'Diwali Night', price: 0, colors: ['#1a0f3d', '#4a2a7a', '#d9762b'], stars: true, festival: 'Diwali Lights' },
];

export const SKY_BY_ID = new Map(SKIES.map((s) => [s.id, s]));

/** Colours for padlocks and keys (index = key colour). */
export const KEY_COLORS = ['#e5484d', '#3e63dd', '#30a46c', '#f5a524'];
