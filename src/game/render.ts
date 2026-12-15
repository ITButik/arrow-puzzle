// Canvas drawing for the sky, the rooftop board and the kites.
import type { Board, Dir, Kite } from './board';
import { DIR_STEP } from './board';
import type { City } from '../cities';

export const KITE_COLORS: [string, string][] = [
  ['#ff4f6d', '#c9244a'], // rose
  ['#ffb020', '#e07800'], // marigold
  ['#2ec4b6', '#138a7f'], // teal
  ['#7b61ff', '#4b34c9'], // violet
  ['#3fa9f5', '#1767b8'], // sky blue
  ['#7ed957', '#3f9a25'], // leaf green
];

const DIR_ANGLE: Record<Dir, number> = { up: 0, right: Math.PI / 2, down: Math.PI, left: -Math.PI / 2 };

export interface Layout {
  cell: number;
  x0: number;
  y0: number;
}

interface Flyer {
  kite: Kite;
  x: number;
  y: number;
  t: number;
  speed: number;
  trail: { x: number; y: number }[];
  wobble: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  color: string;
  size: number;
}

interface Rocket {
  x: number;
  y: number;
  vy: number;
  burstAt: number;
  color: string;
}

interface Cloud {
  x: number;
  y: number;
  s: number;
  v: number;
}

export class Renderer {
  readonly canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private dpr = 1;
  width = 0;
  height = 0;
  /** Area the board may use, in CSS pixels. */
  area = { top: 0, bottom: 0 };
  layout: Layout = { cell: 40, x0: 0, y0: 0 };

  private flyers: Flyer[] = [];
  private particles: Particle[] = [];
  private clouds: Cloud[] = [];
  private rockets: Rocket[] = [];
  private shakes = new Map<number, number>(); // kite id -> time left
  private flashes = new Map<number, number>(); // kite id -> time left
  private pops = new Map<number, number>(); // kite id -> time since it came back (undo)
  /** Kite the hint is pointing at. */
  hintId: number | null = null;
  private city: City | null = null;
  /** Pre-drawn background (sky + sun + skyline): drawn once, copied every frame. */
  private bgCache: HTMLCanvasElement | null = null;
  /** Pre-drawn rooftop tiles for the current board. */
  private roofCache: HTMLCanvasElement | null = null;
  private roofKey = '';
  onFirework: (() => void) | null = null;
  time = 0;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) throw new Error('Canvas not supported');
    this.ctx = ctx;
    for (let i = 0; i < 5; i++) {
      this.clouds.push({ x: Math.random(), y: 0.08 + Math.random() * 0.5, s: 0.6 + Math.random() * 0.8, v: 0.004 + Math.random() * 0.006 });
    }
  }

  resize(): void {
    // Cap the pixel ratio so low-end phones stay at 60 fps.
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
    this.canvas.style.width = `${this.width}px`;
    this.canvas.style.height = `${this.height}px`;
    this.bgCache = null;
    this.roofCache = null;
  }

  setCity(city: City): void {
    if (this.city === city) return;
    this.city = city;
    this.bgCache = null;
    this.roofCache = null;
  }

  fitBoard(board: Board): void {
    const pad = 18;
    const availW = this.width - pad * 2;
    const availH = this.area.bottom - this.area.top - pad * 2;
    const cell = Math.floor(Math.min(availW / board.cols, availH / board.rows, 92));
    this.layout = {
      cell,
      x0: Math.round((this.width - cell * board.cols) / 2),
      y0: Math.round(this.area.top + (this.area.bottom - this.area.top - cell * board.rows) / 2),
    };
    this.roofCache = null;
  }

  cellCenter(r: number, c: number): { x: number; y: number } {
    const { cell, x0, y0 } = this.layout;
    return { x: x0 + (c + 0.5) * cell, y: y0 + (r + 0.5) * cell };
  }

  cellAt(x: number, y: number, board: Board): { r: number; c: number } | null {
    const { cell, x0, y0 } = this.layout;
    const c = Math.floor((x - x0) / cell);
    const r = Math.floor((y - y0) / cell);
    if (r < 0 || c < 0 || r >= board.rows || c >= board.cols) return null;
    return { r, c };
  }

  reset(): void {
    this.flyers = [];
    this.particles = [];
    this.rockets = [];
    this.shakes.clear();
    this.flashes.clear();
    this.pops.clear();
    this.hintId = null;
  }

  /** A kite came back (undo): make it pop in. */
  popIn(kite: Kite): void {
    this.flyers = this.flyers.filter((f) => f.kite.id !== kite.id);
    this.pops.set(kite.id, 0);
    const { x, y } = this.cellCenter(kite.r, kite.c);
    this.burst(x, y, '#ffffff', 10, 90);
  }

  launch(kite: Kite, combo = 0): void {
    const { x, y } = this.cellCenter(kite.r, kite.c);
    this.flyers.push({ kite, x, y, t: 0, speed: 260 + combo * 40, trail: [], wobble: Math.random() * Math.PI * 2 });
    this.burst(x, y, KITE_COLORS[kite.color][0], 8);
  }

  bump(kite: Kite, blocker: Kite): void {
    this.shakes.set(kite.id, 0.45);
    this.flashes.set(blocker.id, 0.7);
  }

  get busy(): boolean {
    return this.flyers.length > 0;
  }

  burst(x: number, y: number, color: string, n: number, power = 120): void {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = power * (0.4 + Math.random() * 0.8);
      this.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0, max: 0.5 + Math.random() * 0.5, color, size: 2 + Math.random() * 3 });
    }
  }

  /** Fireworks rising from the city skyline. */
  celebrate(count = 7): void {
    const colors = KITE_COLORS.map((c) => c[0]).concat(['#ffffff', '#ffe066']);
    for (let i = 0; i < count; i++) {
      this.rockets.push({
        x: this.width * (0.12 + Math.random() * 0.76),
        y: this.height + 10,
        vy: -(this.height * (0.9 + Math.random() * 0.35)),
        burstAt: this.height * (0.12 + Math.random() * 0.35),
        color: colors[(i + Math.floor(Math.random() * colors.length)) % colors.length],
      });
      // Stagger launches
      this.rockets[this.rockets.length - 1].y += i * 70;
    }
  }

  update(dt: number): void {
    this.time += dt;
    for (const cl of this.clouds) {
      cl.x += cl.v * dt;
      if (cl.x > 1.3) cl.x = -0.3;
    }
    for (const [id, t] of this.shakes) {
      if (t - dt <= 0) this.shakes.delete(id);
      else this.shakes.set(id, t - dt);
    }
    for (const [id, t] of this.flashes) {
      if (t - dt <= 0) this.flashes.delete(id);
      else this.flashes.set(id, t - dt);
    }
    for (const [id, t] of this.pops) {
      if (t + dt >= 0.35) this.pops.delete(id);
      else this.pops.set(id, t + dt);
    }
    this.rockets = this.rockets.filter((r) => {
      r.y += r.vy * dt;
      if (r.y > this.height) return true; // still waiting to launch
      if (r.y <= r.burstAt) {
        this.burst(r.x, r.y, r.color, 34, 240);
        this.burst(r.x, r.y, '#ffffff', 8, 120);
        this.onFirework?.();
        return false;
      }
      if (Math.random() < 0.6) this.particles.push({ x: r.x, y: r.y + 6, vx: (Math.random() - 0.5) * 20, vy: 30, life: 0, max: 0.4, color: '#ffe9b0', size: 1.6 });
      return true;
    });
    const margin = this.layout.cell * 2;
    this.flyers = this.flyers.filter((f) => {
      f.t += dt;
      f.speed += 900 * dt;
      const { dr, dc } = DIR_STEP[f.kite.dir];
      f.x += dc * f.speed * dt;
      f.y += dr * f.speed * dt;
      f.trail.push({ x: f.x, y: f.y });
      if (f.trail.length > 14) f.trail.shift();
      return f.x > -margin && f.y > -margin && f.x < this.width + margin && f.y < this.height + margin && f.t < 3;
    });
    this.particles = this.particles.filter((p) => {
      p.life += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 160 * dt;
      p.vx *= 0.98;
      return p.life < p.max;
    });
  }

  draw(board: Board | null): void {
    const ctx = this.ctx;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (!this.bgCache) this.bgCache = this.renderBackground();
    ctx.drawImage(this.bgCache, 0, 0);
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.drawClouds();
    if (board) {
      const key = `${board.rows}x${board.cols}@${this.layout.cell},${this.layout.x0},${this.layout.y0}`;
      if (!this.roofCache || key !== this.roofKey) {
        this.roofCache = this.renderRoof(board);
        this.roofKey = key;
      }
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(this.roofCache, 0, 0);
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      if (this.hintId !== null) {
        const hk = board.kites.get(this.hintId);
        if (hk) this.drawHintGlow(hk);
        else this.hintId = null;
      }
      for (const k of board.kites.values()) this.drawBoardKite(k);
    }
    for (const r of this.rockets) {
      if (r.y > this.height) continue;
      ctx.fillStyle = '#fff3c4';
      ctx.beginPath();
      ctx.arc(r.x, r.y, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const f of this.flyers) this.drawFlyer(f);
    for (const p of this.particles) {
      ctx.globalAlpha = 1 - p.life / p.max;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  private theme() {
    return (
      this.city?.theme ?? {
        skyTop: '#3b7bd8',
        skyMid: '#8fc9f2',
        skyBottom: '#ffd9a8',
        skyline: '#d99a80',
        skylineDark: '#b97a62',
        roofSlab: '#f0d6bb',
        roofA: '#fbe9d3',
        roofB: '#f6dcbd',
        accent: '#ff6b3d',
      }
    );
  }

  private makeLayer(): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(this.width * this.dpr);
    canvas.height = Math.round(this.height * this.dpr);
    const ctx = canvas.getContext('2d')!;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    return { canvas, ctx };
  }

  private renderBackground(): HTMLCanvasElement {
    const { canvas, ctx } = this.makeLayer();
    const t = this.theme();
    const g = ctx.createLinearGradient(0, 0, 0, this.height);
    g.addColorStop(0, t.skyTop);
    g.addColorStop(0.55, t.skyMid);
    g.addColorStop(1, t.skyBottom);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, this.width, this.height);
    // Sun glow
    ctx.fillStyle = 'rgba(255,240,200,0.3)';
    ctx.beginPath();
    ctx.arc(this.width * 0.82, this.height * 0.16, 60, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,248,220,0.9)';
    ctx.beginPath();
    ctx.arc(this.width * 0.82, this.height * 0.16, 30, 0, Math.PI * 2);
    ctx.fill();
    // City skyline along the bottom
    const sh = Math.min(170, this.height * 0.2);
    ctx.save();
    ctx.translate(0, this.height - sh);
    ctx.globalAlpha = 0.55;
    if (this.city) this.city.drawSkyline(ctx, this.width, sh, t);
    ctx.restore();
    return canvas;
  }

  private drawClouds(): void {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(255,255,255,0.72)';
    for (const cl of this.clouds) {
      const x = cl.x * this.width;
      const y = cl.y * this.height;
      const s = 26 * cl.s;
      ctx.beginPath();
      ctx.arc(x, y, s, 0, Math.PI * 2);
      ctx.arc(x + s * 1.1, y + s * 0.2, s * 0.8, 0, Math.PI * 2);
      ctx.arc(x - s * 1.1, y + s * 0.25, s * 0.7, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  private renderRoof(board: Board): HTMLCanvasElement {
    const { canvas, ctx } = this.makeLayer();
    const t = this.theme();
    const { cell, x0, y0 } = this.layout;
    const w = cell * board.cols;
    const h = cell * board.rows;
    const pad = Math.max(6, cell * 0.12);
    // Rooftop slab with soft shadow
    ctx.fillStyle = 'rgba(60,30,20,0.18)';
    roundRect(ctx, x0 - pad, y0 - pad + 6, w + pad * 2, h + pad * 2, 16);
    ctx.fill();
    ctx.fillStyle = t.roofSlab;
    roundRect(ctx, x0 - pad, y0 - pad, w + pad * 2, h + pad * 2, 16);
    ctx.fill();
    for (let r = 0; r < board.rows; r++) {
      for (let c = 0; c < board.cols; c++) {
        ctx.fillStyle = (r + c) % 2 === 0 ? t.roofA : t.roofB;
        roundRect(ctx, x0 + c * cell + 2, y0 + r * cell + 2, cell - 4, cell - 4, Math.min(10, cell * 0.16));
        ctx.fill();
        // Little peg the kite string is tied to
        ctx.fillStyle = 'rgba(150,95,60,0.3)';
        ctx.beginPath();
        ctx.arc(x0 + (c + 0.5) * cell, y0 + (r + 0.5) * cell, Math.max(1.5, cell * 0.035), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    return canvas;
  }

  private drawHintGlow(k: Kite): void {
    const ctx = this.ctx;
    const { x, y } = this.cellCenter(k.r, k.c);
    const cell = this.layout.cell;
    const pulse = 0.5 + 0.5 * Math.sin(this.time * 6);
    ctx.fillStyle = `rgba(255,230,90,${0.35 + 0.35 * pulse})`;
    roundRect(ctx, x - cell / 2 + 1, y - cell / 2 + 1, cell - 2, cell - 2, Math.min(12, cell * 0.2));
    ctx.fill();
    ctx.strokeStyle = `rgba(255,200,0,${0.6 + 0.4 * pulse})`;
    ctx.lineWidth = 3;
    ctx.stroke();
  }

  private drawBoardKite(k: Kite): void {
    const { x, y } = this.cellCenter(k.r, k.c);
    const cell = this.layout.cell;
    const flutter = Math.sin(this.time * 2.4 + k.id * 1.7) * 0.06;
    let ox = 0;
    let oy = 0;
    const shake = this.shakes.get(k.id);
    if (shake !== undefined) {
      // Bump forward then wobble back
      const p = 1 - shake / 0.45;
      const { dr, dc } = DIR_STEP[k.dir];
      const push = Math.sin(p * Math.PI) * cell * 0.18 * (1 - p);
      const wob = Math.sin(p * Math.PI * 8) * cell * 0.06 * (1 - p);
      ox = dc * push + dr * wob;
      oy = dr * push + dc * wob;
    }
    const pop = this.pops.get(k.id);
    const popScale = pop === undefined ? 1 : easeOutBack(pop / 0.35);
    const flash = this.flashes.get(k.id);
    if (flash !== undefined) {
      const on = Math.floor(flash * 10) % 2 === 0;
      if (on) {
        const ctx = this.ctx;
        ctx.fillStyle = 'rgba(255,60,60,0.45)';
        roundRect(ctx, x - cell / 2 + 3, y - cell / 2 + 3, cell - 6, cell - 6, Math.min(10, cell * 0.16));
        ctx.fill();
      }
    }
    this.drawKite(x + ox, y + oy, cell * 0.92 * popScale, k.dir, k.color, flutter, this.time + k.id);
  }

  private drawFlyer(f: Flyer): void {
    const ctx = this.ctx;
    const cell = this.layout.cell;
    const { dr, dc } = DIR_STEP[f.kite.dir];
    // Gentle curve sideways while flying
    const side = Math.sin(f.t * 7 + f.wobble) * cell * 0.15 * Math.min(1, f.t * 3);
    const px = -dr * side;
    const py = dc * side;
    const color = KITE_COLORS[f.kite.color][0];
    if (f.trail.length > 1) {
      ctx.lineCap = 'round';
      for (let i = 1; i < f.trail.length; i++) {
        const a = i / f.trail.length;
        ctx.strokeStyle = hexAlpha(color, a * 0.5);
        ctx.lineWidth = cell * 0.12 * a;
        ctx.beginPath();
        ctx.moveTo(f.trail[i - 1].x + px * a, f.trail[i - 1].y + py * a);
        ctx.lineTo(f.trail[i].x + px * a, f.trail[i].y + py * a);
        ctx.stroke();
      }
    }
    const scale = 1 + Math.min(0.25, f.t * 0.6);
    this.drawKite(f.x + px, f.y + py, cell * 0.92 * scale, f.kite.dir, f.kite.color, Math.sin(f.t * 12) * 0.12, f.t * 3);
  }

  /** Draw a diamond kite centred at x,y pointing in `dir`. */
  private drawKite(x: number, y: number, size: number, dir: Dir, color: number, tilt: number, phase: number): void {
    const ctx = this.ctx;
    const [light, dark] = KITE_COLORS[color];
    const s = size;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(DIR_ANGLE[dir] + tilt);

    // Tail ribbon with bows, trailing behind the kite
    ctx.strokeStyle = dark;
    ctx.lineWidth = Math.max(1.2, s * 0.025);
    ctx.beginPath();
    const tailTop = s * 0.3;
    ctx.moveTo(0, tailTop);
    for (let i = 1; i <= 6; i++) {
      const ty = tailTop + (i / 6) * s * 0.2;
      ctx.lineTo(Math.sin(phase * 5 + i) * s * 0.05, ty);
    }
    ctx.stroke();
    ctx.fillStyle = light;
    const bowY = tailTop + s * 0.12;
    const bx = Math.sin(phase * 5 + 3) * s * 0.05;
    ctx.beginPath();
    ctx.moveTo(bx, bowY);
    ctx.lineTo(bx - s * 0.06, bowY - s * 0.035);
    ctx.lineTo(bx - s * 0.06, bowY + s * 0.035);
    ctx.closePath();
    ctx.moveTo(bx, bowY);
    ctx.lineTo(bx + s * 0.06, bowY - s * 0.035);
    ctx.lineTo(bx + s * 0.06, bowY + s * 0.035);
    ctx.closePath();
    ctx.fill();

    // Kite body: four panels, light and dark, pointing "up" before rotation
    const top = -s * 0.42;
    const mid = -s * 0.1;
    const half = s * 0.28;
    const bottom = s * 0.3;
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    ctx.beginPath();
    ctx.moveTo(2, top + 3);
    ctx.lineTo(half + 2, mid + 3);
    ctx.lineTo(2, bottom + 3);
    ctx.lineTo(-half + 2, mid + 3);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = light;
    tri(ctx, 0, top, -half, mid, 0, mid);
    tri(ctx, 0, mid, half, mid, 0, bottom);
    ctx.fillStyle = dark;
    tri(ctx, 0, top, half, mid, 0, mid);
    tri(ctx, 0, mid, -half, mid, 0, bottom);

    // Frame
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.lineWidth = Math.max(1, s * 0.02);
    ctx.beginPath();
    ctx.moveTo(0, top);
    ctx.lineTo(0, bottom);
    ctx.moveTo(-half, mid);
    ctx.lineTo(half, mid);
    ctx.stroke();

    // White chevron so the direction is easy to read
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = Math.max(2, s * 0.06);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-s * 0.1, -s * 0.12);
    ctx.lineTo(0, -s * 0.24);
    ctx.lineTo(s * 0.1, -s * 0.12);
    ctx.stroke();

    ctx.restore();
  }
}

function tri(ctx: CanvasRenderingContext2D, ax: number, ay: number, bx: number, by: number, cx: number, cy: number): void {
  ctx.beginPath();
  ctx.moveTo(ax, ay);
  ctx.lineTo(bx, by);
  ctx.lineTo(cx, cy);
  ctx.closePath();
  ctx.fill();
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function easeOutBack(t: number): number {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

function hexAlpha(hex: string, a: number): string {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a.toFixed(3)})`;
}
