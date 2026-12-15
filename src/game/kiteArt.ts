// Drawing of a single kite (with pattern), padlock and key badges, and wind tiles.
// Shared by the game board, the album, chest openings and tutorials.
import type { Dir } from './board';
import type { KiteDesign } from '../meta/catalog';

export const DIR_ANGLE: Record<Dir, number> = { up: 0, right: Math.PI / 2, down: Math.PI, left: -Math.PI / 2 };

export interface KiteDrawOptions {
  /** Draw the white direction chevron (on the game board). */
  chevron?: boolean;
  /** Key colour of a padlock to draw on the kite. */
  lock?: string | null;
  /** Key colour of a key to draw on the kite. */
  key?: string | null;
}

/**
 * Draw a diamond kite centred at x,y.
 * w = width size, l = length size (bigger than w for long kites), angle = 0 points up.
 */
export function drawKite(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  l: number,
  angle: number,
  design: KiteDesign,
  tilt = 0,
  phase = 0,
  opts: KiteDrawOptions = {},
): void {
  const { light, dark, accent } = design;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle + tilt);

  const top = -l * 0.42;
  const mid = top + w * 0.32;
  const half = w * 0.28;
  const bottom = l * 0.3;

  // Tail ribbon with a bow, trailing behind the kite
  ctx.strokeStyle = dark;
  ctx.lineWidth = Math.max(1.2, w * 0.025);
  ctx.beginPath();
  ctx.moveTo(0, bottom);
  for (let i = 1; i <= 6; i++) {
    const ty = bottom + (i / 6) * w * 0.2;
    ctx.lineTo(Math.sin(phase * 5 + i) * w * 0.05, ty);
  }
  ctx.stroke();
  ctx.fillStyle = accent;
  const bowY = bottom + w * 0.12;
  const bx = Math.sin(phase * 5 + 3) * w * 0.05;
  ctx.beginPath();
  ctx.moveTo(bx, bowY);
  ctx.lineTo(bx - w * 0.06, bowY - w * 0.035);
  ctx.lineTo(bx - w * 0.06, bowY + w * 0.035);
  ctx.closePath();
  ctx.moveTo(bx, bowY);
  ctx.lineTo(bx + w * 0.06, bowY - w * 0.035);
  ctx.lineTo(bx + w * 0.06, bowY + w * 0.035);
  ctx.closePath();
  ctx.fill();

  // Soft shadow
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  ctx.beginPath();
  ctx.moveTo(2, top + 3);
  ctx.lineTo(half + 2, mid + 3);
  ctx.lineTo(2, bottom + 3);
  ctx.lineTo(-half + 2, mid + 3);
  ctx.closePath();
  ctx.fill();

  // Body: four panels, light and dark
  ctx.fillStyle = light;
  tri(ctx, 0, top, -half, mid, 0, mid);
  tri(ctx, 0, mid, half, mid, 0, bottom);
  ctx.fillStyle = dark;
  tri(ctx, 0, top, half, mid, 0, mid);
  tri(ctx, 0, mid, -half, mid, 0, bottom);

  // Pattern, clipped to the kite body
  if (design.pattern !== 'plain') {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(0, top);
    ctx.lineTo(half, mid);
    ctx.lineTo(0, bottom);
    ctx.lineTo(-half, mid);
    ctx.closePath();
    ctx.clip();
    drawPattern(ctx, design, w, top, mid, bottom, half);
    ctx.restore();
  }

  // Frame
  ctx.strokeStyle = 'rgba(255,255,255,0.7)';
  ctx.lineWidth = Math.max(1, w * 0.02);
  ctx.beginPath();
  ctx.moveTo(0, top);
  ctx.lineTo(0, bottom);
  ctx.moveTo(-half, mid);
  ctx.lineTo(half, mid);
  ctx.stroke();

  if (opts.chevron) {
    // White chevron so the direction is easy to read
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = Math.max(2, w * 0.06);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const cy = top + w * 0.3;
    ctx.beginPath();
    ctx.moveTo(-w * 0.1, cy);
    ctx.lineTo(0, cy - w * 0.12);
    ctx.lineTo(w * 0.1, cy);
    ctx.stroke();
  }
  ctx.restore();

  // Badges stay upright
  const badge = w * 0.5;
  if (opts.lock) drawPadlock(ctx, x, y + w * 0.02, badge, opts.lock);
  if (opts.key) drawKey(ctx, x, y + w * 0.04, badge, opts.key);
}

function drawPattern(ctx: CanvasRenderingContext2D, d: KiteDesign, w: number, top: number, mid: number, bottom: number, half: number): void {
  ctx.fillStyle = d.accent;
  ctx.strokeStyle = d.accent;
  ctx.globalAlpha = 0.85;
  const cy = mid;
  switch (d.pattern) {
    case 'stripes':
      for (let i = 0; i < 3; i++) {
        const y = top + (bottom - top) * (0.25 + i * 0.22);
        ctx.fillRect(-half, y, half * 2, w * 0.05);
      }
      break;
    case 'dots':
      for (const [dx, dy] of [[-0.12, -0.05], [0.12, -0.05], [0, 0.12], [0, -0.2], [-0.06, 0.28], [0.08, 0.3]])
        circle(ctx, dx * w, cy + dy * w, w * 0.04);
      break;
    case 'eye':
      ctx.beginPath();
      ctx.ellipse(0, cy, w * 0.13, w * 0.17, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = d.dark;
      ctx.beginPath();
      ctx.ellipse(0, cy + w * 0.02, w * 0.07, w * 0.09, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = d.light;
      circle(ctx, 0, cy + w * 0.03, w * 0.03);
      break;
    case 'moon':
      circle(ctx, 0, cy, w * 0.13);
      ctx.globalCompositeOperation = 'destination-out';
      circle(ctx, w * 0.06, cy - w * 0.04, w * 0.11);
      ctx.globalCompositeOperation = 'source-over';
      break;
    case 'star':
      star(ctx, 0, cy, w * 0.14, w * 0.06);
      break;
    case 'flower':
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        circle(ctx, Math.cos(a) * w * 0.08, cy + Math.sin(a) * w * 0.08, w * 0.06);
      }
      ctx.fillStyle = d.dark;
      circle(ctx, 0, cy, w * 0.045);
      break;
    case 'checker': {
      const s = w * 0.1;
      for (let i = -4; i < 4; i++) for (let j = -5; j < 8; j++) if ((i + j) % 2 === 0) ctx.fillRect(i * s, cy + j * s - s * 3, s, s);
      break;
    }
    case 'swirl':
      ctx.lineWidth = w * 0.035;
      ctx.beginPath();
      for (let t = 0; t < 14; t += 0.2) {
        const r = t * w * 0.012;
        const px = Math.cos(t) * r;
        const py = cy + Math.sin(t) * r;
        if (t === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      break;
    case 'diamond':
      ctx.beginPath();
      ctx.moveTo(0, cy - w * 0.17);
      ctx.lineTo(w * 0.12, cy);
      ctx.lineTo(0, cy + w * 0.17);
      ctx.lineTo(-w * 0.12, cy);
      ctx.closePath();
      ctx.fill();
      break;
    case 'sun':
      circle(ctx, 0, cy, w * 0.08);
      ctx.lineWidth = w * 0.03;
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * w * 0.11, cy + Math.sin(a) * w * 0.11);
        ctx.lineTo(Math.cos(a) * w * 0.17, cy + Math.sin(a) * w * 0.17);
        ctx.stroke();
      }
      break;
    case 'wave':
      ctx.lineWidth = w * 0.04;
      for (let k = 0; k < 2; k++) {
        ctx.beginPath();
        const y0 = cy - w * 0.06 + k * w * 0.16;
        for (let x = -half; x <= half; x += w * 0.02) {
          const y = y0 + Math.sin((x / w) * 18) * w * 0.03;
          if (x === -half) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      break;
    default:
      break;
  }
  ctx.globalAlpha = 1;
}

/** Padlock badge centred at x,y. */
export function drawPadlock(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, color: string): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.lineWidth = Math.max(2, s * 0.16);
  ctx.strokeStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(0, -s * 0.12, s * 0.27, Math.PI, 0);
  ctx.stroke();
  ctx.lineWidth = Math.max(1.4, s * 0.1);
  ctx.strokeStyle = color;
  ctx.beginPath();
  ctx.arc(0, -s * 0.12, s * 0.27, Math.PI, 0);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  roundRect(ctx, -s * 0.46, -s * 0.16, s * 0.92, s * 0.72, s * 0.14);
  ctx.fill();
  ctx.fillStyle = color;
  roundRect(ctx, -s * 0.38, -s * 0.09, s * 0.76, s * 0.58, s * 0.1);
  ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  circle(ctx, 0, s * 0.14, s * 0.08);
  ctx.fillRect(-s * 0.03, s * 0.16, s * 0.06, s * 0.16);
  ctx.restore();
}

/** Key badge centred at x,y. */
export function drawKey(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, color: string): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-Math.PI / 4);
  for (const [col, grow] of [['#ffffff', s * 0.09], [color, 0]] as const) {
    ctx.fillStyle = col;
    circle(ctx, 0, -s * 0.22, s * 0.22 + grow);
    ctx.fillRect(-s * 0.07 - grow, -s * 0.05, s * 0.14 + grow * 2, s * 0.62 + grow);
    ctx.fillRect(0, s * 0.3 - grow, s * 0.2 + grow, s * 0.1 + grow * 2);
    ctx.fillRect(0, s * 0.45 - grow, s * 0.14 + grow, s * 0.1 + grow * 2);
  }
  ctx.fillStyle = '#ffffff';
  circle(ctx, 0, -s * 0.22, s * 0.08);
  ctx.restore();
}

/** Spinner ring: a circle of arrows around the kite showing it can be turned. */
export function drawSpinRing(ctx: CanvasRenderingContext2D, x: number, y: number, cell: number, time: number): void {
  const r = cell * 0.44;
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  circle(ctx, 0, 0, r + cell * 0.03);
  ctx.rotate(time * 0.8);
  ctx.lineCap = 'round';
  for (let i = 0; i < 3; i++) {
    const a0 = (i * Math.PI * 2) / 3 + 0.25;
    const a1 = a0 + 1.45;
    for (const [col, lw] of [['#ffffff', cell * 0.1], ['#7c4dff', cell * 0.055]] as const) {
      ctx.strokeStyle = col;
      ctx.lineWidth = Math.max(1.5, lw);
      ctx.beginPath();
      ctx.arc(0, 0, r, a0, a1);
      ctx.stroke();
    }
    // Arrow head at the end of each arc (clockwise)
    const hx = Math.cos(a1) * r;
    const hy = Math.sin(a1) * r;
    const tx = -Math.sin(a1);
    const ty = Math.cos(a1);
    const s = cell * 0.11;
    ctx.fillStyle = '#7c4dff';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = Math.max(1, cell * 0.025);
    ctx.beginPath();
    ctx.moveTo(hx + tx * s, hy + ty * s);
    ctx.lineTo(hx - Math.cos(a1) * s * 0.8, hy - Math.sin(a1) * s * 0.8);
    ctx.lineTo(hx + Math.cos(a1) * s * 0.8, hy + Math.sin(a1) * s * 0.8);
    ctx.closePath();
    ctx.stroke();
    ctx.fill();
  }
  ctx.restore();
}

/** Firecracker badge: a little red cracker with a sparkling fuse. */
export function drawFirecracker(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, time: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.35);
  ctx.fillStyle = '#ffffff';
  roundRect(ctx, -s * 0.26, -s * 0.36, s * 0.52, s * 0.82, s * 0.14);
  ctx.fill();
  ctx.fillStyle = '#e8303a';
  roundRect(ctx, -s * 0.19, -s * 0.29, s * 0.38, s * 0.68, s * 0.09);
  ctx.fill();
  ctx.fillStyle = '#ffd23f';
  ctx.fillRect(-s * 0.19, -s * 0.06, s * 0.38, s * 0.1);
  ctx.fillRect(-s * 0.19, s * 0.18, s * 0.38, s * 0.07);
  // Fuse
  ctx.strokeStyle = '#5b3a1e';
  ctx.lineWidth = Math.max(1.2, s * 0.06);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, -s * 0.3);
  ctx.quadraticCurveTo(s * 0.12, -s * 0.44, s * 0.04, -s * 0.54);
  ctx.stroke();
  // Spark
  const flick = 0.75 + 0.25 * Math.sin(time * 23) * Math.sin(time * 7);
  ctx.fillStyle = '#fff3a0';
  star(ctx, s * 0.04, -s * 0.56, s * 0.17 * flick, s * 0.07 * flick);
  ctx.fillStyle = '#ff9d00';
  circle(ctx, s * 0.04, -s * 0.56, s * 0.05);
  ctx.restore();
}

/** Wind tile: soft blue tile with arrows showing where the wind blows. */
export function drawWindTile(ctx: CanvasRenderingContext2D, x: number, y: number, cell: number, dir: Dir): void {
  ctx.save();
  ctx.fillStyle = 'rgba(70,160,255,0.55)';
  roundRect(ctx, x - cell / 2 + 3, y - cell / 2 + 3, cell - 6, cell - 6, Math.min(10, cell * 0.16));
  ctx.fill();
  ctx.translate(x, y);
  ctx.rotate(DIR_ANGLE[dir]);
  // Wind streaks blowing toward the arrow head
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = Math.max(1.5, cell * 0.05);
  ctx.lineCap = 'round';
  for (const [ox, len] of [[-0.22, 0.3], [0, 0.36], [0.22, 0.3]] as const) {
    ctx.beginPath();
    ctx.moveTo(ox * cell, cell * 0.34);
    ctx.bezierCurveTo(ox * cell + cell * 0.06, cell * (0.34 - len * 0.35), ox * cell - cell * 0.06, cell * (0.34 - len * 0.65), ox * cell, cell * (0.34 - len));
    ctx.stroke();
  }
  // Arrow head
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(0, -cell * 0.38);
  ctx.lineTo(-cell * 0.2, -cell * 0.12);
  ctx.lineTo(cell * 0.2, -cell * 0.12);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function tri(ctx: CanvasRenderingContext2D, ax: number, ay: number, bx: number, by: number, cx: number, cy: number): void {
  ctx.beginPath();
  ctx.moveTo(ax, ay);
  ctx.lineTo(bx, by);
  ctx.lineTo(cx, cy);
  ctx.closePath();
  ctx.fill();
}

function circle(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function star(ctx: CanvasRenderingContext2D, x: number, y: number, outer: number, inner: number): void {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fill();
}

export function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** Render a kite design into a small canvas (album cards, chest reveals, shop). */
export function kiteThumbnail(design: KiteDesign, size: number, angle = 0): HTMLCanvasElement {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const c = document.createElement('canvas');
  c.width = Math.round(size * dpr);
  c.height = Math.round(size * dpr);
  c.style.width = `${size}px`;
  c.style.height = `${size}px`;
  const ctx = c.getContext('2d')!;
  ctx.scale(dpr, dpr);
  drawKite(ctx, size / 2, size * 0.42, size * 0.95, size * 0.95, angle, design, -0.12, 0.5);
  return c;
}
