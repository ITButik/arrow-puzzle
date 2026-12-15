// One-screen tutorials for new kite types, with a small looping animation.
import type { Dir, LevelData } from '../game/board';
import { DIR_STEP } from '../game/board';
import { turnRight } from '../game/board';
import { DIR_ANGLE, drawFirecracker, drawKey, drawKite, drawPadlock, drawSpinRing, drawWindTile, roundRect } from '../game/kiteArt';
import type { Mechanic } from '../game/generator';
import { KEY_COLORS, SKIN_BY_ID, SKINS } from '../meta/catalog';
import { save } from '../save';
import { $ } from './dom';

interface SceneKite {
  r: number;
  c: number;
  dir: Dir;
  len: number;
  color: number;
  lock?: number;
  key?: number;
  /** Index of the kite this one is tied to. */
  tie?: number;
  /** Cells the kite passes through (turn points), ending off the board. */
  path: [number, number][];
  /** Second (in the loop) at which the kite is released. */
  start: number;
  /** Spinner: seconds at which it is tapped and turns a quarter turn. */
  turns?: number[];
  spin?: boolean;
  fire?: boolean;
  /** Set off by a firecracker (no tap marker). */
  auto?: boolean;
}

interface Scene {
  rows: number;
  cols: number;
  wind?: [number, number, Dir][];
  kites: SceneKite[];
}

interface TutorialInfo {
  title: string;
  text: string;
  scene: Scene;
}

export const TUTORIALS: Record<Mechanic, TutorialInfo> = {
  long: {
    title: 'Long kites',
    text: 'Some kites are 2 or 3 cells long. The whole kite needs a clear path to fly away.',
    scene: {
      rows: 3,
      cols: 4,
      kites: [
        { r: 1, c: 3, dir: 'up', len: 1, color: 2, path: [[-4, 3]], start: 0.7 },
        { r: 1, c: 2, dir: 'right', len: 3, color: 0, path: [[1, 9]], start: 1.7 },
      ],
    },
  },
  tied: {
    title: 'Tied kites',
    text: 'Kites joined by a string fly together. Tap either one, but both paths must be clear.',
    scene: {
      rows: 3,
      cols: 4,
      kites: [
        { r: 2, c: 0, dir: 'up', len: 1, color: 3, tie: 1, path: [[-4, 0]], start: 1.2 },
        { r: 1, c: 3, dir: 'up', len: 1, color: 1, tie: 0, path: [[-4, 3]], start: 1.2 },
        { r: 2, c: 2, dir: 'down', len: 1, color: 5, path: [[7, 2]], start: 3.4 },
      ],
    },
  },
  locked: {
    title: 'Locked kites',
    text: 'A padlocked kite stays put until the kite with the key of the same colour has flown.',
    scene: {
      rows: 3,
      cols: 4,
      kites: [
        { r: 1, c: 1, dir: 'up', len: 1, color: 4, lock: 0, path: [[-4, 1]], start: 2.0 },
        { r: 2, c: 2, dir: 'right', len: 1, color: 1, key: 0, path: [[2, 9]], start: 0.7 },
      ],
    },
  },
  wind: {
    title: 'Wind tiles',
    text: 'A kite flying over a wind tile turns in the direction of the wind. Its new path must be clear too!',
    scene: {
      rows: 4,
      cols: 4,
      wind: [[1, 1, 'right']],
      kites: [{ r: 3, c: 1, dir: 'up', len: 1, color: 0, path: [[1, 1], [1, 9]], start: 0.8 }],
    },
  },
  spinner: {
    title: 'Spinner kites',
    text: 'Tap a spinner to turn it. Double-tap to let it fly the way it points. Turning is free!',
    scene: {
      rows: 3,
      cols: 4,
      kites: [
        { r: 1, c: 0, dir: 'down', len: 1, color: 3, path: [[9, 0]], start: 99 },
        { r: 0, c: 1, dir: 'left', len: 1, color: 1, path: [[0, -9]], start: 99 },
        { r: 1, c: 1, dir: 'left', len: 1, color: 0, spin: true, turns: [0.7, 1.5], path: [[1, 9]], start: 2.6 },
      ],
    },
  },
  firecracker: {
    title: 'Firecracker kites',
    text: 'When a firecracker kite flies, every kite next to it with a clear path flies too. Boom!',
    scene: {
      rows: 3,
      cols: 4,
      kites: [
        { r: 1, c: 1, dir: 'up', len: 1, color: 5, fire: true, path: [[-4, 1]], start: 1.0 },
        { r: 1, c: 2, dir: 'right', len: 1, color: 1, auto: true, path: [[1, 9]], start: 1.15 },
        { r: 2, c: 1, dir: 'down', len: 1, color: 2, auto: true, path: [[7, 1]], start: 1.15 },
        { r: 1, c: 0, dir: 'right', len: 1, color: 3, auto: true, path: [[1, 9]], start: 1.3 },
        { r: 0, c: 3, dir: 'down', len: 1, color: 4, path: [[9, 3]], start: 99 },
      ],
    },
  },
};

/** Mechanics a level uses, in unlock order. */
export function mechanicsIn(level: LevelData): Mechanic[] {
  const out: Mechanic[] = [];
  if (level.long?.length) out.push('long');
  if (level.ties?.length) out.push('tied');
  if (level.locks?.length) out.push('locked');
  if (level.wind?.length) out.push('wind');
  if (level.spin?.length) out.push('spinner');
  if (level.fire?.length) out.push('firecracker');
  return out;
}

/** The first tutorial this level needs that the player has not seen yet. */
export function pendingTutorial(level: LevelData): Mechanic | null {
  return mechanicsIn(level).find((m) => !save.tutorials.includes(m)) ?? null;
}

const LOOP = 4.6;
const SPEED = 7; // cells per second
let raf = 0;

export function showTutorial(m: Mechanic): void {
  const info = TUTORIALS[m];
  $('#tut-title').textContent = info.title;
  $('#tut-text').textContent = info.text;
  const canvas = $('#tut-canvas') as HTMLCanvasElement;
  const w = 280;
  const h = 190;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  canvas.style.width = `${w}px`;
  canvas.style.height = `${h}px`;
  const ctx = canvas.getContext('2d')!;
  const start = performance.now();
  stopTutorial();
  const frame = (now: number) => {
    const t = ((now - start) / 1000) % LOOP;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawScene(ctx, w, h, info.scene, t, (now - start) / 1000);
    raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);
}

export function stopTutorial(): void {
  cancelAnimationFrame(raf);
  raf = 0;
}

function drawScene(ctx: CanvasRenderingContext2D, w: number, h: number, scene: Scene, t: number, clock: number): void {
  ctx.clearRect(0, 0, w, h);
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#8fc9f2');
  sky.addColorStop(1, '#ffd9a8');
  ctx.fillStyle = sky;
  roundRect(ctx, 0, 0, w, h, 18);
  ctx.fill();
  ctx.save();
  roundRect(ctx, 0, 0, w, h, 18);
  ctx.clip();

  const cell = Math.min((w - 40) / scene.cols, (h - 30) / scene.rows);
  const x0 = (w - cell * scene.cols) / 2;
  const y0 = (h - cell * scene.rows) / 2;
  const center = (r: number, c: number) => ({ x: x0 + (c + 0.5) * cell, y: y0 + (r + 0.5) * cell });

  ctx.fillStyle = '#f0d6bb';
  roundRect(ctx, x0 - 6, y0 - 6, cell * scene.cols + 12, cell * scene.rows + 12, 12);
  ctx.fill();
  for (let r = 0; r < scene.rows; r++)
    for (let c = 0; c < scene.cols; c++) {
      ctx.fillStyle = (r + c) % 2 ? '#f6dcbd' : '#fbe9d3';
      ctx.fillRect(x0 + c * cell, y0 + r * cell, cell, cell);
    }
  for (const [r, c, d] of scene.wind ?? []) {
    const p = center(r, c);
    drawWindTile(ctx, p.x, p.y, cell, d);
  }

  const palette = (SKIN_BY_ID.get(save.skin) ?? SKINS[0]).palette;
  const turnsDone = (k: SceneKite) => (k.turns ?? []).filter((x) => x <= t).length;
  const dirNow = (k: SceneKite) => {
    let d = k.dir;
    for (let i = 0; i < turnsDone(k); i++) d = turnRight(d);
    return d;
  };
  const positions = scene.kites.map((k) => kitePosition({ ...k, dir: dirNow(k) }, t, center));

  // Tie strings
  ctx.strokeStyle = 'rgba(90,60,40,0.8)';
  ctx.lineWidth = 2;
  scene.kites.forEach((k, i) => {
    if (k.tie === undefined || k.tie < i) return;
    const a = positions[i];
    const b = positions[k.tie];
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.quadraticCurveTo((a.x + b.x) / 2, (a.y + b.y) / 2 + cell * 0.35, b.x, b.y);
    ctx.stroke();
  });

  scene.kites.forEach((k, i) => {
    const p = positions[i];
    const keyHolder = scene.kites.find((o) => o.key === k.lock);
    const locked = k.lock !== undefined && keyHolder !== undefined && t < keyHolder.start + 0.35;
    const flying = t >= k.start;
    let angle = p.angle;
    let size = 1;
    if (k.spin && !flying) {
      drawSpinRing(ctx, p.x, p.y, cell, clock);
      const last = (k.turns ?? []).filter((x) => x <= t).pop();
      angle = DIR_ANGLE[dirNow(k)];
      if (last !== undefined && t - last < 0.2) angle -= (Math.PI / 2) * (1 - (t - last) / 0.2);
      size = 0.84;
    }
    if (k.fire && flying && t - k.start < 0.5) {
      const f = (t - k.start) / 0.5;
      const home = center(k.r, k.c);
      ['#ffd23f', '#ff7a1a', '#e8303a'].forEach((col, j) => {
        ctx.fillStyle = col;
        for (let a = 0; a < 10; a++) {
          const ang = (a / 10) * Math.PI * 2 + j * 0.3;
          const d = cell * (0.3 + f * (1.1 + j * 0.25));
          ctx.globalAlpha = 1 - f;
          ctx.beginPath();
          ctx.arc(home.x + Math.cos(ang) * d, home.y + Math.sin(ang) * d, cell * 0.06, 0, Math.PI * 2);
          ctx.fill();
        }
      });
      ctx.globalAlpha = 1;
    }
    drawKite(ctx, p.x, p.y, cell * 0.92 * size, (cell * k.len - cell * 0.08) * size, angle, palette[k.color % palette.length], flying ? 0 : Math.sin(clock * 2 + i) * 0.05, clock + i, {
      chevron: true,
      lock: null,
      key: null,
    });
    if (locked) drawPadlock(ctx, p.x, p.y + cell * 0.05, cell * 0.5, KEY_COLORS[k.lock ?? 0]);
    if (k.key !== undefined && !flying) drawKey(ctx, p.x, p.y + cell * 0.05, cell * 0.5, KEY_COLORS[k.key]);
    if (k.fire && !flying) drawFirecracker(ctx, p.x + cell * 0.22, p.y + cell * 0.2, cell * 0.42, clock);
  });

  // Tap marker on the kite about to fly
  const taps: { k: SceneKite; at: number }[] = [];
  for (const k of scene.kites) {
    if (k.auto || (k.tie !== undefined && k.tie < scene.kites.indexOf(k))) continue;
    taps.push({ k, at: k.start });
    if (k.spin) taps.push({ k, at: k.start - 0.15 });
    for (const x of k.turns ?? []) taps.push({ k, at: x });
  }
  for (const { k, at } of taps) {
    if (!(at > t - 0.3 && at - t < 0.6)) continue;
    const p = center(k.r, k.c);
    const pulse = 1 - Math.abs(at - t) / 0.6;
    ctx.fillStyle = `rgba(255,255,255,${0.55 * pulse})`;
    ctx.beginPath();
    ctx.arc(p.x + cell * 0.22, p.y + cell * 0.3, cell * 0.22 * (0.6 + pulse * 0.5), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function kitePosition(
  k: SceneKite,
  t: number,
  center: (r: number, c: number) => { x: number; y: number },
): { x: number; y: number; angle: number } {
  const { dr, dc } = DIR_STEP[k.dir];
  const back = (k.len - 1) / 2;
  const head = center(k.r, k.c);
  const cellSize = center(0, 1).x - center(0, 0).x;
  const home = { x: head.x - dc * back * cellSize, y: head.y - dr * back * cellSize };
  const angleOf = (ax: number, ay: number, bx: number, by: number) => Math.atan2(bx - ax, -(by - ay));
  const pts = [home, ...k.path.map(([r, c]) => center(r, c))];
  let dist = Math.max(0, t - k.start) * SPEED * cellSize;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    if (dist <= len || i === pts.length - 2) {
      const f = len ? Math.min(1, dist / len) : 1;
      return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, angle: angleOf(a.x, a.y, b.x, b.y) };
    }
    dist -= len;
  }
  return { ...home, angle: 0 };
}
