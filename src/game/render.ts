// Canvas drawing for the sky, the rooftop board and the kites.
import type { Board, Dir, Kite } from './board';
import { DIR_STEP } from './board';
import type { City, CityTheme } from '../cities';
import { KEY_COLORS, SKINS, type KiteDesign, type Skin, type SkyTheme } from '../meta/catalog';
import type { Decor } from '../meta/events';
import { DIR_ANGLE, drawFirecracker, drawKite, drawSpinRing, drawWindTile, roundRect } from './kiteArt';

export interface Layout {
  cell: number;
  x0: number;
  y0: number;
}

interface Flyer {
  kite: Kite;
  /** Polyline the kite follows (wind turns included), ending off-screen. */
  points: { x: number; y: number }[];
  angles: number[];
  seg: number;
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

/** Festival decoration: snowflakes, distant kites, colour puffs or sky lanterns. */
interface Bit {
  x: number;
  y: number;
  v: number;
  s: number;
  ph: number;
  c: string;
}

interface Cloud {
  x: number;
  y: number;
  s: number;
  v: number;
}

const DEFAULT_THEME: CityTheme = {
  skyTop: '#3b7bd8',
  skyMid: '#8fc9f2',
  skyBottom: '#ffd9a8',
  skyline: '#d99a80',
  skylineDark: '#b97a62',
  roofSlab: '#f0d6bb',
  roofA: '#fbe9d3',
  roofB: '#f6dcbd',
  accent: '#ff6b3d',
};

/** "Uttarayan Sunrise" look: the rooftop board is frosted glass in every city. */
const GLASS_ROOF = {
  roofSlab: 'rgba(255,255,255,0.42)',
  roofA: 'rgba(255,255,255,0.82)',
  roofB: 'rgba(255,247,225,0.7)',
};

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
  private rockets: Rocket[] = [];
  private clouds: Cloud[] = [];
  private shakes = new Map<number, number>(); // kite id -> time left
  private flashes = new Map<number, number>(); // kite id -> time left
  private pops = new Map<number, number>(); // kite id -> time since it came back (undo)
  private spins = new Map<number, number>(); // spinner id -> time since it was turned
  /** Kite the hint is pointing at. */
  hintId: number | null = null;
  private city: City | null = null;
  private skin: Skin = SKINS[0];
  private sky: SkyTheme | null = null;
  /** Pre-drawn background (sky + sun + skyline): drawn once, copied every frame. */
  private bgCache: HTMLCanvasElement | null = null;
  /** Pre-drawn rooftop tiles (and wind tiles) for the current board. */
  private roofCache: HTMLCanvasElement | null = null;
  private roofBoard: Board | null = null;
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

  private decor: Decor | null = null;
  private bits: Bit[] = [];

  /** Festival decoration while playing festival levels (null = none). */
  setDecor(decor: Decor | null): void {
    if (this.decor === decor) return;
    this.decor = decor;
    this.bits = [];
    const count = decor === 'snow' ? 46 : decor === 'kites' ? 9 : decor === 'colour' ? 12 : decor === 'lanterns' ? 14 : 0;
    const colours: Record<Decor, string[]> = {
      snow: ['#ffffff'],
      kites: ['#e2574c', '#7b61ff', '#2ec4b6', '#ff4f6d', '#ffb703', '#3a86ff'],
      colour: ['#ff4fa3', '#ffd23f', '#3ddc97', '#4cc9f0', '#b15cff', '#ff7a1a'],
      lanterns: ['#ffb347', '#ff9933', '#ffcc66'],
    };
    for (let i = 0; i < count; i++) {
      const list = colours[decor!];
      this.bits.push({ x: Math.random(), y: Math.random(), v: 0.5 + Math.random(), s: 0.5 + Math.random(), ph: Math.random() * 6.28, c: list[i % list.length] });
    }
  }

  private updateDecor(dt: number): void {
    for (const b of this.bits) {
      if (this.decor === 'snow') {
        b.y += dt * 0.05 * b.v;
        b.x += Math.sin(this.time * 0.8 + b.ph) * dt * 0.01;
      } else if (this.decor === 'colour' || this.decor === 'lanterns') {
        b.y -= dt * (this.decor === 'lanterns' ? 0.018 : 0.012) * b.v;
        b.x += Math.sin(this.time * 0.5 + b.ph) * dt * 0.006;
      }
      if (b.y > 1.05) b.y = -0.05;
      if (b.y < -0.08) b.y = 1.05;
    }
  }

  private drawDecor(): void {
    if (!this.decor) return;
    const ctx = this.ctx;
    const W = this.width;
    const H = this.height;
    for (const b of this.bits) {
      const x = b.x * W;
      if (this.decor === 'snow') {
        ctx.fillStyle = 'rgba(255,255,255,0.85)';
        ctx.beginPath();
        ctx.arc(x, b.y * H, 1.2 + b.s * 1.8, 0, Math.PI * 2);
        ctx.fill();
      } else if (this.decor === 'kites') {
        // Distant kites bobbing high in the sky, with strings down to the rooftops.
        const y = (0.04 + b.y * 0.3) * H + Math.sin(this.time * 1.3 + b.ph) * 6;
        const s = 7 + b.s * 6;
        ctx.strokeStyle = 'rgba(90,70,60,0.25)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x, y + s);
        ctx.quadraticCurveTo(x + 20, y + H * 0.3, x - 10, H);
        ctx.stroke();
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(Math.sin(this.time * 1.7 + b.ph) * 0.2);
        ctx.fillStyle = b.c;
        ctx.globalAlpha = 0.75;
        ctx.beginPath();
        ctx.moveTo(0, -s);
        ctx.lineTo(s * 0.75, 0);
        ctx.lineTo(0, s);
        ctx.lineTo(-s * 0.75, 0);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
        ctx.globalAlpha = 1;
      } else if (this.decor === 'colour') {
        ctx.fillStyle = b.c;
        ctx.globalAlpha = 0.22;
        const r = 18 + b.s * 26;
        const y = b.y * H;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.arc(x + r * 0.7, y + r * 0.3, r * 0.6, 0, Math.PI * 2);
        ctx.arc(x - r * 0.6, y + r * 0.35, r * 0.55, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      } else {
        // Sky lanterns: glowing paper lanterns floating up.
        const y = b.y * H;
        const s = 6 + b.s * 6;
        const flick = 0.75 + 0.25 * Math.sin(this.time * 5 + b.ph);
        ctx.fillStyle = `rgba(255,190,90,${0.18 * flick})`;
        ctx.beginPath();
        ctx.arc(x, y, s * 2.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = b.c;
        roundRect(ctx, x - s * 0.6, y - s, s * 1.2, s * 1.7, s * 0.4);
        ctx.fill();
        ctx.fillStyle = `rgba(255,245,200,${0.8 * flick})`;
        ctx.beginPath();
        ctx.arc(x, y + s * 0.45, s * 0.25, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  setLook(skin: Skin, sky: SkyTheme): void {
    if (this.skin !== skin) this.skin = skin;
    if (this.sky !== sky) {
      this.sky = sky;
      this.bgCache = null;
    }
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

  /** Centre of the whole kite (long kites are centred between head and tail). */
  kiteCenter(k: Kite): { x: number; y: number } {
    const { dr, dc } = DIR_STEP[k.dir];
    const back = (k.len - 1) / 2;
    return this.cellCenter(k.r - dr * back, k.c - dc * back);
  }

  cellAt(x: number, y: number, board: Board): { r: number; c: number } | null {
    const { cell, x0, y0 } = this.layout;
    const c = Math.floor((x - x0) / cell);
    const r = Math.floor((y - y0) / cell);
    if (r < 0 || c < 0 || r >= board.rows || c >= board.cols) return null;
    return { r, c };
  }

  design(k: Kite): KiteDesign {
    const p = this.skin.palette;
    return p[k.color % p.length];
  }

  reset(): void {
    this.flyers = [];
    this.particles = [];
    this.rockets = [];
    this.shakes.clear();
    this.flashes.clear();
    this.pops.clear();
    this.spins.clear();
    this.hintId = null;
  }

  /** A kite came back (undo): make it pop in. */
  popIn(kite: Kite): void {
    this.flyers = this.flyers.filter((f) => f.kite.id !== kite.id);
    this.pops.set(kite.id, 0);
    const { x, y } = this.kiteCenter(kite);
    this.burst(x, y, '#ffffff', 10, 90);
  }

  /** Release kites: each follows its flight path (wind turns included) off the board. */
  launch(kites: Kite[], board: Board, combo = 0): void {
    const far = Math.max(this.width, this.height) + this.layout.cell * 4;
    for (const kite of kites) {
      const path = board.flightPath(kite);
      const start = this.kiteCenter(kite);
      const points = [start];
      const angles: number[] = [];
      let dir: Dir = kite.dir;
      for (const t of path.turns) {
        points.push(this.cellCenter(t.r, t.c));
        angles.push(DIR_ANGLE[dir]);
        dir = t.dir;
      }
      const last = points[points.length - 1];
      points.push({ x: last.x + DIR_STEP[path.exitDir].dc * far, y: last.y + DIR_STEP[path.exitDir].dr * far });
      angles.push(DIR_ANGLE[path.exitDir]);
      this.flyers.push({ kite, points, angles, seg: 0, x: start.x, y: start.y, t: 0, speed: 260 + combo * 40, trail: [], wobble: Math.random() * Math.PI * 2 });
      this.burst(start.x, start.y, this.design(kite).light, 8);
    }
  }

  /** The kite(s) bump because something is in the way; the blocker flashes. */
  bump(kites: Kite[], blocker: Kite | null): void {
    for (const k of kites) this.shakes.set(k.id, 0.45);
    if (blocker) this.flashes.set(blocker.id, 0.7);
  }

  /** A spinner was turned a quarter turn clockwise. */
  turn(kite: Kite): void {
    this.spins.set(kite.id, 0);
  }

  /** A firecracker went off. */
  boom(kite: Kite): void {
    const { x, y } = this.kiteCenter(kite);
    const cell = this.layout.cell;
    for (const col of ['#ffd23f', '#ff7a1a', '#e8303a', '#ffffff']) this.burst(x, y, col, 10, cell * 4);
  }

  /** A padlock opened. */
  unlock(kite: Kite): void {
    const { x, y } = this.kiteCenter(kite);
    this.burst(x, y, KEY_COLORS[kite.lock ?? 0], 14, 140);
    this.burst(x, y, '#ffffff', 6, 80);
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
    const colors = this.skin.palette.map((c) => c.light).concat(['#ffffff', '#ffe066']);
    for (let i = 0; i < count; i++) {
      this.rockets.push({
        x: this.width * (0.12 + Math.random() * 0.76),
        y: this.height + 10 + i * 70,
        vy: -(this.height * (0.9 + Math.random() * 0.35)),
        burstAt: this.height * (0.12 + Math.random() * 0.35),
        color: colors[(i + Math.floor(Math.random() * colors.length)) % colors.length],
      });
    }
  }

  update(dt: number): void {
    this.time += dt;
    for (const cl of this.clouds) {
      cl.x += cl.v * dt;
      if (cl.x > 1.3) cl.x = -0.3;
    }
    const tick = (m: Map<number, number>, down: boolean, limit = 0) => {
      for (const [id, t] of m) {
        const nt = down ? t - dt : t + dt;
        if (down ? nt <= 0 : nt >= limit) m.delete(id);
        else m.set(id, nt);
      }
    };
    tick(this.shakes, true);
    tick(this.flashes, true);
    tick(this.pops, false, 0.35);
    tick(this.spins, false, 0.2);
    this.updateDecor(dt);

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

    this.flyers = this.flyers.filter((f) => {
      f.t += dt;
      f.speed += 900 * dt;
      let move = f.speed * dt;
      while (move > 0 && f.seg < f.points.length - 1) {
        const target = f.points[f.seg + 1];
        const dx = target.x - f.x;
        const dy = target.y - f.y;
        const dist = Math.hypot(dx, dy);
        if (dist <= move) {
          f.x = target.x;
          f.y = target.y;
          move -= dist;
          f.seg++;
        } else {
          f.x += (dx / dist) * move;
          f.y += (dy / dist) * move;
          move = 0;
        }
      }
      f.trail.push({ x: f.x, y: f.y });
      if (f.trail.length > 14) f.trail.shift();
      const m = this.layout.cell * 3;
      const off = f.x < -m || f.y < -m || f.x > this.width + m || f.y > this.height + m;
      return !off && f.seg < f.points.length - 1 && f.t < 4;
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
    this.drawDecor();
    if (board) {
      const key = `${board.rows}x${board.cols}@${this.layout.cell},${this.layout.x0},${this.layout.y0}`;
      if (!this.roofCache || key !== this.roofKey || this.roofBoard !== board) {
        this.roofCache = this.renderRoof(board);
        this.roofKey = key;
        this.roofBoard = board;
      }
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(this.roofCache, 0, 0);
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      if (this.hintId !== null) {
        const hk = board.kites.get(this.hintId);
        if (hk) this.drawHintGlow(hk);
        else this.hintId = null;
      }
      this.drawTies(board);
      const keysOnBoard = new Set<number>();
      for (const k of board.kites.values()) if (k.key !== null) keysOnBoard.add(k.key);
      for (const k of board.kites.values()) this.drawBoardKite(k, k.lock !== null && keysOnBoard.has(k.lock));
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

  private theme(): CityTheme {
    // Each city keeps its own sky and skyline; the board is frosted glass everywhere.
    const base = { ...(this.city?.theme ?? DEFAULT_THEME), ...GLASS_ROOF };
    if (!this.sky?.colors) return base;
    const [skyTop, skyMid, skyBottom] = this.sky.colors;
    return { ...base, skyTop, skyMid, skyBottom };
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
    if (this.sky?.stars) {
      ctx.fillStyle = 'rgba(255,255,255,0.8)';
      for (let i = 0; i < 70; i++) {
        const x = (Math.sin(i * 12.9898) * 43758.5453) % 1;
        const y = (Math.sin(i * 78.233) * 12345.6789) % 1;
        ctx.beginPath();
        ctx.arc(Math.abs(x) * this.width, Math.abs(y) * this.height * 0.6, 0.6 + (i % 3) * 0.5, 0, Math.PI * 2);
        ctx.fill();
      }
      // Moon instead of sun
      ctx.fillStyle = 'rgba(255,250,220,0.95)';
      ctx.beginPath();
      ctx.arc(this.width * 0.82, this.height * 0.14, 24, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = 'rgba(255,240,200,0.3)';
      ctx.beginPath();
      ctx.arc(this.width * 0.82, this.height * 0.16, 60, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,248,220,0.9)';
      ctx.beginPath();
      ctx.arc(this.width * 0.82, this.height * 0.16, 30, 0, Math.PI * 2);
      ctx.fill();
    }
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
    ctx.fillStyle = this.sky?.stars ? 'rgba(200,210,255,0.18)' : 'rgba(255,255,255,0.72)';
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
    // Glass slab with a soft shadow and a bright edge
    ctx.fillStyle = 'rgba(20,60,110,0.12)';
    roundRect(ctx, x0 - pad, y0 - pad + 6, w + pad * 2, h + pad * 2, 18);
    ctx.fill();
    ctx.fillStyle = t.roofSlab;
    roundRect(ctx, x0 - pad, y0 - pad, w + pad * 2, h + pad * 2, 18);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    for (let r = 0; r < board.rows; r++) {
      for (let c = 0; c < board.cols; c++) {
        ctx.fillStyle = (r + c) % 2 === 0 ? t.roofA : t.roofB;
        roundRect(ctx, x0 + c * cell + 2, y0 + r * cell + 2, cell - 4, cell - 4, Math.min(10, cell * 0.16));
        ctx.fill();
        const wind = board.windAt(r, c);
        const { x, y } = this.cellCenter(r, c);
        if (wind) {
          drawWindTile(ctx, x, y, cell, wind);
        } else {
          // Little peg the kite string is tied to
          ctx.fillStyle = 'rgba(150,95,60,0.3)';
          ctx.beginPath();
          ctx.arc(x, y, Math.max(1.5, cell * 0.035), 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    return canvas;
  }

  private drawHintGlow(k: Kite): void {
    const ctx = this.ctx;
    const cell = this.layout.cell;
    const pulse = 0.5 + 0.5 * Math.sin(this.time * 6);
    const cells = [] as { x: number; y: number }[];
    const { dr, dc } = DIR_STEP[k.dir];
    for (let i = 0; i < k.len; i++) cells.push(this.cellCenter(k.r - dr * i, k.c - dc * i));
    const xs = cells.map((p) => p.x);
    const ys = cells.map((p) => p.y);
    const x = Math.min(...xs) - cell / 2 + 1;
    const y = Math.min(...ys) - cell / 2 + 1;
    const w = Math.max(...xs) - Math.min(...xs) + cell - 2;
    const h = Math.max(...ys) - Math.min(...ys) + cell - 2;
    ctx.fillStyle = `rgba(255,230,90,${0.35 + 0.35 * pulse})`;
    roundRect(ctx, x, y, w, h, Math.min(12, cell * 0.2));
    ctx.fill();
    ctx.strokeStyle = `rgba(255,200,0,${0.6 + 0.4 * pulse})`;
    ctx.lineWidth = 3;
    ctx.stroke();
  }

  private drawTies(board: Board): void {
    const ctx = this.ctx;
    const cell = this.layout.cell;
    ctx.lineCap = 'round';
    for (const k of board.kites.values()) {
      if (k.tie === null || k.tie < k.id) continue;
      const p = board.kites.get(k.tie);
      if (!p) continue;
      const a = this.kiteCenter(k);
      const b = this.kiteCenter(p);
      const sag = cell * 0.35 + Math.sin(this.time * 2 + k.id) * cell * 0.05;
      const mx = (a.x + b.x) / 2;
      const my = (a.y + b.y) / 2 + sag;
      ctx.strokeStyle = 'rgba(255,255,255,0.95)';
      ctx.lineWidth = Math.max(3, cell * 0.08);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.quadraticCurveTo(mx, my, b.x, b.y);
      ctx.stroke();
      ctx.strokeStyle = '#c0392b';
      ctx.lineWidth = Math.max(1.5, cell * 0.04);
      ctx.stroke();
      ctx.fillStyle = '#c0392b';
      ctx.beginPath();
      ctx.arc((a.x + 2 * mx + b.x) / 4, (a.y + 2 * my + b.y) / 4, Math.max(2.5, cell * 0.06), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  private drawBoardKite(k: Kite, locked: boolean): void {
    const { x, y } = this.kiteCenter(k);
    const cell = this.layout.cell;
    const flutter = Math.sin(this.time * 2.4 + k.id * 1.7) * (k.len > 1 ? 0.025 : 0.06);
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
    if (flash !== undefined && Math.floor(flash * 10) % 2 === 0) {
      const ctx = this.ctx;
      ctx.fillStyle = 'rgba(255,60,60,0.45)';
      const half = (cell * k.len) / 2;
      const vertical = k.dir === 'up' || k.dir === 'down';
      const hw = vertical ? cell / 2 : half;
      const hh = vertical ? half : cell / 2;
      roundRect(ctx, x - hw + 3, y - hh + 3, hw * 2 - 6, hh * 2 - 6, Math.min(10, cell * 0.16));
      ctx.fill();
    }
    let w = cell * 0.92 * popScale;
    let l = (cell * k.len - cell * 0.08) * popScale;
    let angle = DIR_ANGLE[k.dir];
    if (k.spin) {
      drawSpinRing(this.ctx, x + ox, y + oy, cell * popScale, this.time);
      // Smooth quarter turn after a tap.
      const t = this.spins.get(k.id);
      if (t !== undefined) angle -= (Math.PI / 2) * (1 - easeOutBack(Math.min(1, t / 0.2)));
      w *= 0.84;
      l *= 0.84;
    }
    drawKite(this.ctx, x + ox, y + oy, w, l, angle, this.design(k), flutter, this.time + k.id, {
      chevron: true,
      lock: locked ? KEY_COLORS[k.lock ?? 0] : null,
      key: k.key !== null ? KEY_COLORS[k.key] : null,
    });
    if (k.fire) drawFirecracker(this.ctx, x + ox + cell * 0.22, y + oy + cell * 0.2, cell * 0.42, this.time + k.id);
  }

  private drawFlyer(f: Flyer): void {
    const ctx = this.ctx;
    const cell = this.layout.cell;
    const angle = f.angles[Math.min(f.seg, f.angles.length - 1)];
    // Gentle curve sideways while flying
    const side = Math.sin(f.t * 7 + f.wobble) * cell * 0.15 * Math.min(1, f.t * 3);
    const px = Math.cos(angle) * side;
    const py = Math.sin(angle) * side;
    const color = this.design(f.kite).light;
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
    const w = cell * 0.92 * scale;
    const l = (cell * f.kite.len - cell * 0.08) * scale;
    drawKite(ctx, f.x + px, f.y + py, w, l, angle, this.design(f.kite), Math.sin(f.t * 12) * 0.12, f.t * 3, { chevron: true });
  }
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
