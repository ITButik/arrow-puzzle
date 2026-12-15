// Draws the app icon layers, Play Store icon and feature graphic from the game's own kite art.
// Used by the screenshot script (not part of the game). No text in the art.
import { drawKite } from '../src/game/kiteArt';
import { CITIES } from '../src/cities';
import type { KiteDesign } from '../src/meta/catalog';

const HERO: KiteDesign = { light: '#ff7a45', dark: '#e0452a', accent: '#ffd23f', pattern: 'sun' };
const TEAL: KiteDesign = { light: '#2ec4b6', dark: '#138a7f', accent: '#ffd166', pattern: 'eye' };
const PURPLE: KiteDesign = { light: '#8b6cff', dark: '#5a40d8', accent: '#ffd23f', pattern: 'star' };
const PINK: KiteDesign = { light: '#ff5e8a', dark: '#c9244a', accent: '#ffe08a', pattern: 'dots' };

function canvas(id: string, w: number, h: number): CanvasRenderingContext2D {
  const c = document.createElement('canvas');
  c.id = id;
  c.width = w;
  c.height = h;
  document.body.appendChild(c);
  return c.getContext('2d')!;
}

function sky(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#3b7bd8');
  g.addColorStop(0.6, '#8fc9f2');
  g.addColorStop(1, '#ffd9a8');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
}

function sun(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  ctx.fillStyle = 'rgba(255,240,200,0.35)';
  ctx.beginPath();
  ctx.arc(x, y, r * 1.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

/** String from the bottom edge up to a kite. */
function string(ctx: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, width: number): void {
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.quadraticCurveTo((x0 + x1) / 2 + (x1 - x0) * 0.3, (y0 + y1) / 2 + 30, x1, y1);
  ctx.stroke();
}

// --- Adaptive icon (108dp canvas; keep the kite inside the central 66dp) ---
const S = 432;
const bg = canvas('icon-bg', S, S);
sky(bg, S, S);
sun(bg, S * 0.72, S * 0.3, S * 0.09);

const fg = canvas('icon-fg', S, S);
drawKite(fg, S * 0.36, S * 0.36, S * 0.22, S * 0.22, -0.25, TEAL, 0, 1.2);
drawKite(fg, S * 0.52, S * 0.5, S * 0.42, S * 0.42, 0, HERO, 0.18, 0.4);

// --- Play Store icon 512 (full square; Play rounds the corners) ---
const P = 512;
const play = canvas('play-icon', P, P);
sky(play, P, P);
sun(play, P * 0.74, P * 0.26, P * 0.1);
drawKite(play, P * 0.3, P * 0.3, P * 0.28, P * 0.28, -0.25, TEAL, 0, 1.2);
drawKite(play, P * 0.53, P * 0.52, P * 0.62, P * 0.62, 0, HERO, 0.18, 0.4);

// --- Feature graphic 1024 x 500 ---
const F = { w: 1024, h: 500 };
const feat = canvas('feature', F.w, F.h);
sky(feat, F.w, F.h);
sun(feat, F.w * 0.82, F.h * 0.25, 50);
const city = CITIES[0];
feat.save();
feat.translate(0, F.h - 190);
city.drawSkyline(feat, F.w, 190, city.theme);
feat.restore();
const kites: [number, number, number, number, KiteDesign][] = [
  [0.16, 0.3, 120, -0.3, TEAL],
  [0.36, 0.2, 90, 0.15, PURPLE],
  [0.55, 0.42, 190, 0.12, HERO],
  [0.74, 0.55, 100, -0.2, PINK],
  [0.9, 0.62, 70, 0.25, TEAL],
];
for (const [x, y, size, tilt, d] of kites) {
  string(feat, F.w * x - 40, F.h, F.w * x, F.h * y + size * 0.35, 2);
  drawKite(feat, F.w * x, F.h * y, size, size, 0, d, tilt, x * 7);
}

(window as unknown as { artReady: boolean }).artReady = true;
