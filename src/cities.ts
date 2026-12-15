// The city journey: each city has 20 levels, its own colours, skyline and music.
// Skylines are drawn with code (no image files, no text) to keep the app small.
import { drawCairo, drawDelhi, drawKolkata, drawMumbai, drawNewYork, drawParis, drawRio, drawSydney, drawTokyo, drawVaranasi } from './skylines';

export interface CityTheme {
  skyTop: string;
  skyMid: string;
  skyBottom: string;
  skyline: string;
  skylineDark: string;
  roofSlab: string;
  roofA: string;
  roofB: string;
  accent: string;
}

export interface CityMusic {
  /** Root note frequency in Hz. */
  root: number;
  /** Scale steps in semitones above the root. */
  scale: number[];
  bpm: number;
}

export interface City {
  id: string;
  name: string;
  first: number;
  last: number;
  theme: CityTheme;
  music: CityMusic;
  drawSkyline: (ctx: CanvasRenderingContext2D, w: number, h: number, t: CityTheme) => void;
}

export const LEVELS_PER_CITY = 20;

/** Quick way to describe a city: [skyTop, skyMid, skyBottom, skyline, skylineDark, roofSlab, roofA, roofB, accent]. */
function makeCity(
  index: number,
  id: string,
  name: string,
  c: [string, string, string, string, string, string, string, string, string],
  music: CityMusic,
  drawSkyline: City['drawSkyline'],
): City {
  const first = index * LEVELS_PER_CITY + 1;
  return {
    id,
    name,
    first,
    last: first + LEVELS_PER_CITY - 1,
    theme: { skyTop: c[0], skyMid: c[1], skyBottom: c[2], skyline: c[3], skylineDark: c[4], roofSlab: c[5], roofA: c[6], roofB: c[7], accent: c[8] },
    music,
    drawSkyline,
  };
}

const JAIPUR: City = {
  id: 'jaipur',
  name: 'Jaipur',
  first: 1,
  last: 20,
  theme: {
    skyTop: '#4a86d9',
    skyMid: '#a3cdf0',
    skyBottom: '#ffcdb2',
    skyline: '#e9937f',
    skylineDark: '#c9675a',
    roofSlab: '#efc7b6',
    roofA: '#fbe6dc',
    roofB: '#f5d6c8',
    accent: '#e2574c',
  },
  music: { root: 146.83, scale: [0, 2, 4, 7, 9, 12, 14, 16], bpm: 84 },
  drawSkyline: drawJaipur,
};

const AHMEDABAD: City = {
  id: 'ahmedabad',
  name: 'Ahmedabad',
  first: 21,
  last: 40,
  theme: {
    skyTop: '#2c95b8',
    skyMid: '#93d6d6',
    skyBottom: '#ffe29a',
    skyline: '#e8a94c',
    skylineDark: '#bf7f2c',
    roofSlab: '#efd59f',
    roofA: '#fdf0cf',
    roofB: '#f7e3b6',
    accent: '#e8862a',
  },
  music: { root: 174.61, scale: [0, 2, 5, 7, 9, 12, 14, 17], bpm: 96 },
  drawSkyline: drawAhmedabad,
};

// Indian cities first, then the world. Each has its own colours, skyline and music.
const VARANASI = makeCity(2, 'varanasi', 'Varanasi',
  ['#5a5fb8', '#c39bd3', '#ffc48a', '#d9926a', '#a8614a', '#ecc9a8', '#fbe8d6', '#f4d8bf', '#e86a3a'],
  { root: 146.83, scale: [0, 1, 4, 5, 7, 8, 11, 12], bpm: 78 }, drawVaranasi);
const MUMBAI = makeCity(3, 'mumbai', 'Mumbai',
  ['#2d7fa8', '#8ccfd8', '#ffe3b8', '#c8a07a', '#8e6a50', '#e5d3bc', '#f8efe2', '#efe2cf', '#1d9aa0'],
  { root: 164.81, scale: [0, 2, 4, 7, 9, 12, 14, 16], bpm: 100 }, drawMumbai);
const KOLKATA = makeCity(4, 'kolkata', 'Kolkata',
  ['#3f8fd0', '#b5dcf0', '#fff0b3', '#d8c49a', '#8b7a5a', '#efe0b8', '#fdf6dc', '#f6eac4', '#f2b705'],
  { root: 155.56, scale: [0, 2, 4, 5, 7, 9, 11, 12], bpm: 88 }, drawKolkata);
const DELHI = makeCity(5, 'delhi', 'Delhi',
  ['#3d6fc9', '#a9c8ef', '#ffd2b8', '#c97f63', '#984f3a', '#ebc8b6', '#fbe6dd', '#f4d6c8', '#c0392b'],
  { root: 138.59, scale: [0, 2, 3, 7, 9, 12, 14, 15], bpm: 80 }, drawDelhi);
const RIO = makeCity(6, 'rio', 'Rio de Janeiro',
  ['#1f8fd6', '#7fd3ee', '#fff1b0', '#5f9e6e', '#3f7350', '#e3dcb8', '#f8f3dc', '#efe7c5', '#18a558'],
  { root: 196.0, scale: [0, 2, 4, 7, 9, 11, 12, 14], bpm: 108 }, drawRio);
const TOKYO = makeCity(7, 'tokyo', 'Tokyo',
  ['#6a7fd8', '#d0c6f2', '#ffd6e0', '#a99bc4', '#6f6290', '#e2d8ea', '#f7f2fa', '#ece4f2', '#e0344a'],
  { root: 146.83, scale: [0, 1, 5, 7, 8, 12, 13, 17], bpm: 76 }, drawTokyo);
const PARIS = makeCity(8, 'paris', 'Paris',
  ['#5b8fd6', '#b9d3f2', '#ffd9c7', '#b9a6a0', '#7a6870', '#e7dcd6', '#f9f3f0', '#efe6e2', '#4a63c9'],
  { root: 174.61, scale: [0, 2, 4, 5, 7, 9, 11, 12], bpm: 92 }, drawParis);
const NEW_YORK = makeCity(9, 'newyork', 'New York',
  ['#28508f', '#7fa8d8', '#ffc98a', '#7f8aa3', '#4d5670', '#d9dbe3', '#f3f4f8', '#e7e9f0', '#f08c1e'],
  { root: 130.81, scale: [0, 3, 5, 6, 7, 10, 12, 15], bpm: 98 }, drawNewYork);
const CAIRO = makeCity(10, 'cairo', 'Cairo',
  ['#3c8fd0', '#a6d4ee', '#ffe2a6', '#c9945c', '#93643a', '#efd6ae', '#fcf0d9', '#f5e3c2', '#d07a1e'],
  { root: 146.83, scale: [0, 1, 4, 5, 7, 8, 10, 12], bpm: 86 }, drawCairo);
const SYDNEY = makeCity(11, 'sydney', 'Sydney',
  ['#1d84d6', '#86cdf2', '#ffe8c2', '#8aa0b5', '#566b80', '#dfe6ec', '#f6f9fb', '#e9eff4', '#0c9ad8'],
  { root: 164.81, scale: [0, 2, 4, 7, 9, 12, 14, 16], bpm: 104 }, drawSydney);

export const CITIES: City[] = [JAIPUR, AHMEDABAD, VARANASI, MUMBAI, KOLKATA, DELHI, RIO, TOKYO, PARIS, NEW_YORK, CAIRO, SYDNEY];
const OPEN_SKIES_FROM = CITIES[CITIES.length - 1].last + 1;

/** After the last city the journey continues under open skies (more cities come in later updates). */
function openSkies(index: number): City {
  const first = OPEN_SKIES_FROM + index * LEVELS_PER_CITY;
  return {
    id: `open-${index}`,
    name: 'Open Skies',
    first,
    last: first + LEVELS_PER_CITY - 1,
    theme: {
      skyTop: '#3b7bd8',
      skyMid: '#8fc9f2',
      skyBottom: '#ffd9a8',
      skyline: '#d99a80',
      skylineDark: '#b97a62',
      roofSlab: '#f0d6bb',
      roofA: '#fbe9d3',
      roofB: '#f6dcbd',
      accent: '#ff6b3d',
    },
    music: { root: 130.81, scale: [0, 2, 4, 7, 9, 12, 14, 16], bpm: 90 },
    drawSkyline: drawGeneric,
  };
}

export function cityForLevel(n: number): City {
  for (const c of CITIES) if (n >= c.first && n <= c.last) return c;
  return openSkies(Math.floor((n - OPEN_SKIES_FROM) / LEVELS_PER_CITY));
}

export function cityByIndex(i: number): City {
  return i < CITIES.length ? CITIES[i] : openSkies(i - CITIES.length);
}

// ---------- Skyline drawings (baseline at y = h) ----------

function rect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
  ctx.fillRect(Math.round(x), Math.round(y), Math.ceil(w), Math.ceil(h));
}

function dome(ctx: CanvasRenderingContext2D, cx: number, baseY: number, r: number, onion = false): void {
  ctx.beginPath();
  if (onion) {
    ctx.moveTo(cx - r, baseY);
    ctx.bezierCurveTo(cx - r * 1.25, baseY - r * 0.9, cx - r * 0.2, baseY - r * 1.2, cx, baseY - r * 1.8);
    ctx.bezierCurveTo(cx + r * 0.2, baseY - r * 1.2, cx + r * 1.25, baseY - r * 0.9, cx + r, baseY);
  } else {
    ctx.arc(cx, baseY, r, Math.PI, 0);
  }
  ctx.closePath();
  ctx.fill();
}

/** Small domed pavilion on a roof (a "chhatri"). */
function chhatri(ctx: CanvasRenderingContext2D, cx: number, baseY: number, s: number): void {
  rect(ctx, cx - s * 0.5, baseY - s * 0.12, s, s * 0.12);
  rect(ctx, cx - s * 0.42, baseY - s * 0.55, s * 0.1, s * 0.45);
  rect(ctx, cx + s * 0.32, baseY - s * 0.55, s * 0.1, s * 0.45);
  rect(ctx, cx - s * 0.55, baseY - s * 0.65, s * 1.1, s * 0.12);
  dome(ctx, cx, baseY - s * 0.65, s * 0.42);
  rect(ctx, cx - s * 0.03, baseY - s * 1.25, s * 0.06, s * 0.2);
}

function drawJaipur(ctx: CanvasRenderingContext2D, w: number, h: number, t: CityTheme): void {
  // Distant hills with a fort wall along the ridge.
  ctx.fillStyle = 'rgba(201,103,90,0.25)';
  ctx.beginPath();
  ctx.moveTo(0, h);
  ctx.lineTo(0, h * 0.42);
  ctx.quadraticCurveTo(w * 0.2, h * 0.18, w * 0.42, h * 0.38);
  ctx.quadraticCurveTo(w * 0.62, h * 0.55, w * 0.8, h * 0.3);
  ctx.quadraticCurveTo(w * 0.9, h * 0.2, w, h * 0.32);
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();
  const merlon = Math.max(3, w / 90);
  for (let x = w * 0.05; x < w * 0.38; x += merlon * 2) {
    const y = h * 0.42 - Math.sin((x / w) * Math.PI * 2.4) * h * 0.12 - h * 0.08;
    rect(ctx, x, y - merlon, merlon, merlon * 1.4);
  }

  ctx.fillStyle = t.skyline;
  // Side buildings with chhatris.
  const unit = w / 10;
  rect(ctx, 0, h * 0.62, unit * 1.6, h * 0.38);
  chhatri(ctx, unit * 0.8, h * 0.62, unit * 0.7);
  rect(ctx, unit * 1.5, h * 0.72, unit * 1.3, h * 0.28);
  rect(ctx, w - unit * 1.7, h * 0.6, unit * 1.7, h * 0.4);
  chhatri(ctx, w - unit * 0.85, h * 0.6, unit * 0.75);
  rect(ctx, w - unit * 3, h * 0.74, unit * 1.4, h * 0.26);

  // "Palace of winds": a tiered pink facade full of small arched windows.
  const tiers = 5;
  const baseW = unit * 5.2;
  const tierH = h * 0.13;
  const cx = w / 2;
  for (let i = 0; i < tiers; i++) {
    const tw = baseW * (1 - i * 0.16);
    const y = h - tierH * (i + 1) - h * 0.04;
    ctx.fillStyle = t.skyline;
    rect(ctx, cx - tw / 2, y, tw, tierH + 1);
    // Bays with little domes on top of each tier.
    const bays = Math.max(2, Math.round(tw / (unit * 0.55)));
    const bw = tw / bays;
    for (let b = 0; b < bays; b++) {
      const bx = cx - tw / 2 + bw * (b + 0.5);
      ctx.fillStyle = t.skyline;
      dome(ctx, bx, y, bw * 0.32);
      ctx.fillStyle = t.skylineDark;
      // Arched window
      const ww = bw * 0.36;
      const wy = y + tierH * 0.3;
      rect(ctx, bx - ww / 2, wy + ww * 0.5, ww, tierH * 0.45);
      ctx.beginPath();
      ctx.arc(bx, wy + ww * 0.5, ww / 2, Math.PI, 0);
      ctx.fill();
    }
  }
  ctx.fillStyle = t.skyline;
  rect(ctx, cx - baseW * 0.55, h - h * 0.05, baseW * 1.1, h * 0.05);
  chhatri(ctx, cx, h - tierH * tiers - h * 0.04, unit * 0.55);
}

function minaret(ctx: CanvasRenderingContext2D, cx: number, baseY: number, mw: number, mh: number, dark: string, light: string): void {
  ctx.fillStyle = light;
  rect(ctx, cx - mw / 2, baseY - mh, mw, mh);
  // Balconies
  for (let i = 1; i <= 3; i++) {
    const y = baseY - mh * (i / 3.6);
    ctx.fillStyle = dark;
    rect(ctx, cx - mw * 0.75, y, mw * 1.5, mw * 0.28);
    ctx.fillStyle = light;
    rect(ctx, cx - mw * 0.75, y - mw * 0.35, mw * 0.18, mw * 0.35);
    rect(ctx, cx + mw * 0.57, y - mw * 0.35, mw * 0.18, mw * 0.35);
  }
  ctx.fillStyle = light;
  rect(ctx, cx - mw * 0.7, baseY - mh - mw * 0.25, mw * 1.4, mw * 0.25);
  dome(ctx, cx, baseY - mh - mw * 0.25, mw * 0.55, true);
}

function drawAhmedabad(ctx: CanvasRenderingContext2D, w: number, h: number, t: CityTheme): void {
  const unit = w / 10;
  // Festival kites in the distance.
  const kites: [number, number, string][] = [
    [0.12, 0.12, '#e2574c'],
    [0.3, 0.05, '#7b61ff'],
    [0.78, 0.1, '#2ec4b6'],
    [0.9, 0.22, '#ff4f6d'],
  ];
  for (const [kx, ky, col] of kites) {
    const x = kx * w;
    const y = ky * h;
    const s = unit * 0.28;
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(x, y - s);
    ctx.lineTo(x + s * 0.7, y);
    ctx.lineTo(x, y + s);
    ctx.lineTo(x - s * 0.7, y);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(120,80,40,0.35)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, y + s);
    ctx.quadraticCurveTo(x + unit * 0.3, y + h * 0.3, x - unit * 0.2, h * 0.7);
    ctx.stroke();
  }

  // Old-city houses ("pols") with pitched roofs and balconies.
  ctx.fillStyle = t.skyline;
  const houses: [number, number, number][] = [
    [0, 1.4, 0.5],
    [1.35, 1.2, 0.4],
    [6.9, 1.3, 0.45],
    [8.2, 1.8, 0.55],
  ];
  for (const [x0, hw, hh] of houses) {
    const x = x0 * unit;
    const bw = hw * unit;
    const top = h * (1 - hh);
    rect(ctx, x, top, bw, h - top);
    ctx.beginPath();
    ctx.moveTo(x - unit * 0.08, top);
    ctx.lineTo(x + bw / 2, top - h * 0.12);
    ctx.lineTo(x + bw + unit * 0.08, top);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = t.skylineDark;
    rect(ctx, x + bw * 0.15, top + h * 0.12, bw * 0.7, h * 0.03);
    for (let i = 0; i < 3; i++) rect(ctx, x + bw * (0.2 + i * 0.25), top + h * 0.15, bw * 0.08, h * 0.1);
    ctx.fillStyle = t.skyline;
  }

  // Mosque with domes and the two swaying minarets.
  const cx = w / 2;
  const mosqueW = unit * 3.6;
  const mosqueH = h * 0.32;
  ctx.fillStyle = t.skyline;
  rect(ctx, cx - mosqueW / 2, h - mosqueH, mosqueW, mosqueH);
  dome(ctx, cx, h - mosqueH, unit * 0.75, true);
  dome(ctx, cx - unit * 1.1, h - mosqueH, unit * 0.4, true);
  dome(ctx, cx + unit * 1.1, h - mosqueH, unit * 0.4, true);
  // Arched doorways
  ctx.fillStyle = t.skylineDark;
  for (const dx of [-1.1, 0, 1.1]) {
    const aw = unit * (dx === 0 ? 0.7 : 0.45);
    const ay = h - mosqueH * 0.55;
    rect(ctx, cx + dx * unit - aw / 2, ay, aw, mosqueH * 0.55);
    ctx.beginPath();
    ctx.arc(cx + dx * unit, ay, aw / 2, Math.PI, 0);
    ctx.fill();
  }
  minaret(ctx, cx - mosqueW / 2 - unit * 0.15, h, unit * 0.42, h * 0.78, t.skylineDark, t.skyline);
  minaret(ctx, cx + mosqueW / 2 + unit * 0.15, h, unit * 0.42, h * 0.78, t.skylineDark, t.skyline);
}

function drawGeneric(ctx: CanvasRenderingContext2D, w: number, h: number, t: CityTheme): void {
  ctx.fillStyle = t.skyline;
  const blocks = [0.0, 0.09, 0.17, 0.3, 0.38, 0.5, 0.58, 0.7, 0.79, 0.9, 1.0];
  for (let i = 0; i < blocks.length - 1; i++) {
    const bh = h * (0.35 + ((i * 37) % 60) / 100);
    const x = blocks[i] * w;
    const bw = (blocks[i + 1] - blocks[i]) * w + 1;
    rect(ctx, x, h - bh, bw, bh);
    if (i % 3 === 1) dome(ctx, x + bw / 2, h - bh, bw / 2.4);
  }
}
