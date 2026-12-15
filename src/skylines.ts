// Skylines for the cities after Ahmedabad. Drawn with code (no images, no text) to keep the app small.
// Every function draws with its baseline at y = h and fills the width w.
import type { CityTheme } from './cities';

type Ctx = CanvasRenderingContext2D;

function rect(ctx: Ctx, x: number, y: number, w: number, h: number): void {
  ctx.fillRect(Math.round(x), Math.round(y), Math.ceil(w), Math.ceil(h));
}

function poly(ctx: Ctx, pts: number[]): void {
  ctx.beginPath();
  ctx.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
  ctx.closePath();
  ctx.fill();
}

function dome(ctx: Ctx, cx: number, baseY: number, r: number, onion = false): void {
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

/** Little lit windows in a grid. */
function windows(ctx: Ctx, x: number, y: number, w: number, h: number, cols: number, rows: number, color: string): void {
  ctx.fillStyle = color;
  const cw = w / cols;
  const rh = h / rows;
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) if ((r * 7 + c * 3) % 5 !== 0) rect(ctx, x + c * cw + cw * 0.3, y + r * rh + rh * 0.3, cw * 0.4, rh * 0.4);
}

function water(ctx: Ctx, w: number, h: number, top: number, color: string): void {
  ctx.fillStyle = color;
  rect(ctx, 0, h * top, w, h * (1 - top));
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  for (let i = 0; i < 9; i++) rect(ctx, ((i * 0.37) % 1) * w, h * (top + 0.03 + (i % 3) * 0.03), w * 0.06, 1.5);
}

function palm(ctx: Ctx, x: number, baseY: number, s: number, color: string): void {
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(2, s * 0.08);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, baseY);
  ctx.quadraticCurveTo(x + s * 0.15, baseY - s * 0.5, x + s * 0.05, baseY - s);
  ctx.stroke();
  ctx.lineWidth = Math.max(1.5, s * 0.07);
  for (const [dx, dy] of [[-0.45, 0.15], [-0.35, -0.1], [0.4, -0.08], [0.5, 0.18], [0.05, -0.3]]) {
    ctx.beginPath();
    ctx.moveTo(x + s * 0.05, baseY - s);
    ctx.quadraticCurveTo(x + s * (0.05 + dx * 0.5), baseY - s * (1.15 - dy * 0.2), x + s * (0.05 + dx), baseY - s * (1 - dy));
    ctx.stroke();
  }
}

// ---------- India ----------

/** Varanasi: temple towers and houses above the river steps (ghats), boats and lamps. */
export function drawVaranasi(ctx: Ctx, w: number, h: number, t: CityTheme): void {
  const u = w / 10;
  water(ctx, w, h, 0.86, 'rgba(70,90,160,0.35)');
  // Ghat steps
  ctx.fillStyle = t.skylineDark;
  for (let i = 0; i < 5; i++) rect(ctx, 0, h * (0.86 - (i + 1) * 0.03), w, h * 0.03 - 1);
  // Houses along the top of the steps
  ctx.fillStyle = t.skyline;
  const houses: [number, number, number][] = [[0, 1.1, 0.26], [1.0, 0.9, 0.34], [2.6, 1.0, 0.3], [5.9, 1.2, 0.36], [7.0, 0.9, 0.28], [8.6, 1.4, 0.33]];
  const base = h * 0.71;
  for (const [x, bw, bh] of houses) {
    rect(ctx, x * u, base - h * bh, bw * u, h * bh);
    rect(ctx, x * u - 2, base - h * bh - 3, bw * u + 4, 3);
  }
  ctx.fillStyle = t.skylineDark;
  for (const [x, bw, bh] of houses) windows(ctx, x * u, base - h * bh + 4, bw * u, h * bh - 8, 3, 3, t.skylineDark);
  // Temple towers (curved "shikhara" spires)
  const shikhara = (cx: number, by: number, bw: number, th: number) => {
    ctx.fillStyle = t.skyline;
    rect(ctx, cx - bw * 0.6, by - th * 0.18, bw * 1.2, th * 0.18);
    ctx.beginPath();
    ctx.moveTo(cx - bw / 2, by - th * 0.18);
    ctx.bezierCurveTo(cx - bw * 0.55, by - th * 0.6, cx - bw * 0.2, by - th * 0.9, cx, by - th);
    ctx.bezierCurveTo(cx + bw * 0.2, by - th * 0.9, cx + bw * 0.55, by - th * 0.6, cx + bw / 2, by - th * 0.18);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = t.skylineDark;
    ctx.lineWidth = 1;
    for (let i = 1; i < 5; i++) {
      const y = by - th * 0.18 - (th * 0.7 * i) / 5;
      const half = (bw / 2) * (1 - i / 6);
      ctx.beginPath();
      ctx.moveTo(cx - half, y);
      ctx.lineTo(cx + half, y);
      ctx.stroke();
    }
    ctx.fillStyle = t.accent;
    rect(ctx, cx - 1, by - th - h * 0.08, 2, h * 0.08);
    poly(ctx, [cx + 1, by - th - h * 0.08, cx + u * 0.3, by - th - h * 0.06, cx + 1, by - th - h * 0.04]);
  };
  shikhara(w * 0.45, base, u * 1.2, h * 0.62);
  shikhara(w * 0.58, base, u * 0.8, h * 0.45);
  shikhara(w * 0.17, base, u * 0.6, h * 0.38);
  // Boats
  ctx.fillStyle = t.skylineDark;
  for (const bx of [0.2, 0.62, 0.85]) {
    const x = bx * w;
    const y = h * 0.93;
    ctx.beginPath();
    ctx.moveTo(x - u * 0.5, y - 3);
    ctx.quadraticCurveTo(x, y + 5, x + u * 0.5, y - 3);
    ctx.closePath();
    ctx.fill();
  }
  // Evening lamps on the steps
  ctx.fillStyle = '#ffd36b';
  for (let i = 0; i < 14; i++) rect(ctx, ((i * 0.071 + 0.02) % 1) * w, h * (0.8 - (i % 3) * 0.03), 2.5, 2.5);
}

/** Mumbai: the great sea gateway arch, tall towers and a cable bridge over the sea. */
export function drawMumbai(ctx: Ctx, w: number, h: number, t: CityTheme): void {
  const u = w / 10;
  // Cable-stayed bridge on the left
  ctx.fillStyle = t.skylineDark;
  rect(ctx, 0, h * 0.78, u * 3.2, h * 0.03);
  rect(ctx, u * 1.5, h * 0.3, u * 0.18, h * 0.55);
  ctx.strokeStyle = t.skylineDark;
  ctx.lineWidth = 1;
  for (let i = 1; i <= 6; i++) {
    ctx.beginPath();
    ctx.moveTo(u * 1.59, h * 0.33);
    ctx.lineTo(u * 1.59 - i * u * 0.24, h * 0.78);
    ctx.moveTo(u * 1.59, h * 0.33);
    ctx.lineTo(u * 1.59 + i * u * 0.24, h * 0.78);
    ctx.stroke();
  }
  // Towers on the right
  ctx.fillStyle = t.skyline;
  const towers: [number, number, number][] = [[6.6, 0.8, 0.62], [7.5, 0.7, 0.78], [8.3, 0.9, 0.55], [9.2, 0.8, 0.7], [5.9, 0.6, 0.45]];
  for (const [x, bw, bh] of towers) {
    ctx.fillStyle = t.skyline;
    rect(ctx, x * u, h * (1 - bh), bw * u, h * bh);
    windows(ctx, x * u, h * (1 - bh) + 4, bw * u, h * bh - 10, 3, 7, 'rgba(255,240,200,0.55)');
  }
  // Gateway arch in the middle
  const cx = w * 0.45;
  const gw = u * 2.8;
  const gh = h * 0.48;
  const gy = h * 0.86 - gh;
  ctx.fillStyle = t.skyline;
  rect(ctx, cx - gw / 2, gy, gw, gh);
  rect(ctx, cx - gw / 2 - 3, gy - h * 0.03, gw + 6, h * 0.03);
  for (const tx of [-0.5, -0.2, 0.2, 0.5]) {
    rect(ctx, cx + tx * gw - u * 0.12, gy - h * 0.12, u * 0.24, h * 0.12);
    dome(ctx, cx + tx * gw, gy - h * 0.12, u * 0.15);
  }
  ctx.fillStyle = t.skylineDark;
  const aw = gw * 0.34;
  rect(ctx, cx - aw / 2, gy + gh * 0.4, aw, gh * 0.6);
  ctx.beginPath();
  ctx.arc(cx, gy + gh * 0.4, aw / 2, Math.PI, 0);
  ctx.fill();
  for (const sx of [-0.34, 0.34]) {
    rect(ctx, cx + sx * gw - aw * 0.2, gy + gh * 0.55, aw * 0.4, gh * 0.45);
    ctx.beginPath();
    ctx.arc(cx + sx * gw, gy + gh * 0.55, aw * 0.2, Math.PI, 0);
    ctx.fill();
  }
  water(ctx, w, h, 0.86, 'rgba(40,110,140,0.45)');
}

/** Kolkata: the giant steel bridge over the river and a white memorial hall with a dome. */
export function drawKolkata(ctx: Ctx, w: number, h: number, t: CityTheme): void {
  const u = w / 10;
  // Memorial hall on the right
  ctx.fillStyle = t.skyline;
  const mx = w * 0.78;
  rect(ctx, mx - u * 1.9, h * 0.62, u * 3.8, h * 0.38);
  rect(ctx, mx - u * 0.9, h * 0.5, u * 1.8, h * 0.13);
  dome(ctx, mx, h * 0.5, u * 0.8);
  rect(ctx, mx - 1.5, h * 0.24, 3, h * 0.08);
  for (const dx of [-1.6, 1.6]) {
    rect(ctx, mx + dx * u - u * 0.22, h * 0.54, u * 0.44, h * 0.09);
    dome(ctx, mx + dx * u, h * 0.54, u * 0.24);
  }
  windows(ctx, mx - u * 1.8, h * 0.68, u * 3.6, h * 0.28, 9, 2, t.skylineDark);
  // Cantilever bridge on the left
  ctx.strokeStyle = t.skylineDark;
  ctx.fillStyle = t.skylineDark;
  ctx.lineWidth = Math.max(1.5, u * 0.06);
  const deck = h * 0.8;
  rect(ctx, 0, deck, w * 0.6, h * 0.035);
  const towersX = [u * 1.4, u * 4.2];
  const top = h * 0.22;
  for (const x of towersX) {
    rect(ctx, x - u * 0.12, top, u * 0.24, h - top);
  }
  ctx.beginPath();
  // Main truss: from tower tops down to the deck in the middle and at the ends
  ctx.moveTo(0, deck - h * 0.12);
  ctx.lineTo(towersX[0], top);
  ctx.quadraticCurveTo((towersX[0] + towersX[1]) / 2, deck - h * 0.05, towersX[1], top);
  ctx.lineTo(w * 0.6, deck - h * 0.12);
  ctx.stroke();
  ctx.lineWidth = 1;
  for (let x = u * 0.3; x < w * 0.6; x += u * 0.35) {
    ctx.beginPath();
    ctx.moveTo(x, deck);
    ctx.lineTo(x + u * 0.17, deck - h * 0.1);
    ctx.lineTo(x + u * 0.35, deck);
    ctx.stroke();
  }
  water(ctx, w, h, 0.88, 'rgba(90,120,120,0.4)');
}

/** Delhi: the war-memorial arch, the tall fluted tower and the lotus-shaped temple. */
export function drawDelhi(ctx: Ctx, w: number, h: number, t: CityTheme): void {
  const u = w / 10;
  // Tall fluted tower (tapering, with balcony rings)
  const tx = u * 1.6;
  ctx.fillStyle = t.skyline;
  poly(ctx, [tx - u * 0.45, h, tx - u * 0.18, h * 0.08, tx + u * 0.18, h * 0.08, tx + u * 0.45, h]);
  ctx.fillStyle = t.skylineDark;
  for (const f of [0.3, 0.5, 0.68, 0.84]) {
    const half = u * (0.45 - 0.27 * (1 - f)) + 2;
    rect(ctx, tx - half, h * (1 - f * 0.92), half * 2, 3);
  }
  // Memorial arch in the middle
  const cx = w * 0.5;
  const aw = u * 2.2;
  const ah = h * 0.62;
  ctx.fillStyle = t.skyline;
  rect(ctx, cx - aw / 2, h - ah, aw, ah);
  rect(ctx, cx - aw / 2 - 4, h - ah - h * 0.04, aw + 8, h * 0.04);
  rect(ctx, cx - aw * 0.3, h - ah - h * 0.1, aw * 0.6, h * 0.06);
  dome(ctx, cx, h - ah - h * 0.1, aw * 0.18);
  ctx.fillStyle = t.skylineDark;
  const ow = aw * 0.42;
  rect(ctx, cx - ow / 2, h - ah * 0.6, ow, ah * 0.6);
  ctx.beginPath();
  ctx.arc(cx, h - ah * 0.6, ow / 2, Math.PI, 0);
  ctx.fill();
  // Lotus temple on the right: rings of pointed petals
  const lx = w * 0.8;
  const ly = h * 0.9;
  ctx.fillStyle = t.skyline;
  rect(ctx, lx - u * 1.6, ly, u * 3.2, h * 0.1);
  const petal = (px: number, pw: number, ph: number, lean: number) => {
    ctx.beginPath();
    ctx.moveTo(px - pw / 2, ly);
    ctx.quadraticCurveTo(px - pw / 2 + lean * pw * 0.3, ly - ph * 0.8, px + lean * pw * 0.6, ly - ph);
    ctx.quadraticCurveTo(px + pw / 2 + lean * pw * 0.3, ly - ph * 0.8, px + pw / 2, ly);
    ctx.closePath();
    ctx.fill();
  };
  ctx.fillStyle = t.skylineDark;
  for (const [dx, lean] of [[-1.1, -0.6], [1.1, 0.6]]) petal(lx + dx * u, u * 1, h * 0.28, lean);
  ctx.fillStyle = t.skyline;
  for (const [dx, lean] of [[-0.6, -0.3], [0.6, 0.3]]) petal(lx + dx * u, u * 1.1, h * 0.4, lean);
  ctx.fillStyle = '#ffffff';
  ctx.globalAlpha *= 0.85;
  petal(lx, u * 1.1, h * 0.5, 0);
  ctx.globalAlpha /= 0.85;
  // Low houses
  ctx.fillStyle = t.skylineDark;
  rect(ctx, u * 2.5, h * 0.82, u * 1.1, h * 0.18);
  rect(ctx, u * 6.2, h * 0.86, u * 0.6, h * 0.14);
}

// ---------- World ----------

/** Rio: green rounded mountains by the sea, a statue on the highest peak, beach palms. */
export function drawRio(ctx: Ctx, w: number, h: number, t: CityTheme): void {
  const u = w / 10;
  ctx.fillStyle = t.skylineDark;
  // Tall peak with statue (left)
  ctx.beginPath();
  ctx.moveTo(0, h);
  ctx.lineTo(0, h * 0.5);
  ctx.quadraticCurveTo(u * 1.4, h * 0.12, u * 2.4, h * 0.2);
  ctx.quadraticCurveTo(u * 3.6, h * 0.45, u * 4.4, h * 0.7);
  ctx.lineTo(u * 4.4, h);
  ctx.closePath();
  ctx.fill();
  const sx = u * 2.1;
  const sy = h * 0.18;
  rect(ctx, sx - 2, sy - h * 0.14, 4, h * 0.14);
  rect(ctx, sx - u * 0.35, sy - h * 0.11, u * 0.7, 3);
  ctx.beginPath();
  ctx.arc(sx, sy - h * 0.155, 3, 0, Math.PI * 2);
  ctx.fill();
  // Two rounded rocks by the sea (right)
  ctx.fillStyle = t.skyline;
  ctx.beginPath();
  ctx.moveTo(u * 6.2, h * 0.86);
  ctx.bezierCurveTo(u * 6.3, h * 0.45, u * 7.2, h * 0.45, u * 7.4, h * 0.86);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(u * 7.6, h * 0.86);
  ctx.bezierCurveTo(u * 7.8, h * 0.15, u * 9.6, h * 0.15, u * 9.8, h * 0.86);
  ctx.closePath();
  ctx.fill();
  // Cable car line
  ctx.strokeStyle = t.skylineDark;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(u * 6.8, h * 0.55);
  ctx.lineTo(u * 8.7, h * 0.33);
  ctx.stroke();
  // Beach-front buildings
  ctx.fillStyle = t.skyline;
  for (let i = 0; i < 6; i++) {
    const bh = h * (0.16 + ((i * 13) % 9) / 60);
    rect(ctx, u * (4.2 + i * 0.33), h * 0.86 - bh, u * 0.3, bh);
  }
  water(ctx, w, h, 0.86, 'rgba(30,140,170,0.45)');
  ctx.fillStyle = '#f3d9a4';
  rect(ctx, 0, h * 0.84, w, h * 0.03);
  palm(ctx, u * 0.6, h * 0.86, h * 0.3, t.skylineDark);
  palm(ctx, u * 5.4, h * 0.86, h * 0.26, t.skylineDark);
}

/** Tokyo: snowy volcano far away, a red lattice tower, a five-roof pagoda and the city. */
export function drawTokyo(ctx: Ctx, w: number, h: number, t: CityTheme): void {
  const u = w / 10;
  // Mountain
  ctx.fillStyle = 'rgba(120,130,170,0.35)';
  poly(ctx, [u * 4.5, h, u * 7.0, h * 0.2, u * 7.6, h * 0.2, u * 10.4, h]);
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  poly(ctx, [u * 6.55, h * 0.33, u * 7.0, h * 0.2, u * 7.6, h * 0.2, u * 8.05, h * 0.33, u * 7.6, h * 0.3, u * 7.3, h * 0.35, u * 7.0, h * 0.3]);
  // City blocks
  ctx.fillStyle = t.skyline;
  for (let i = 0; i < 12; i++) {
    const bh = h * (0.18 + ((i * 29) % 23) / 70);
    rect(ctx, i * u * 0.85, h - bh, u * 0.8, bh);
  }
  // Lattice tower
  const tx = u * 2.2;
  ctx.strokeStyle = t.accent;
  ctx.lineWidth = Math.max(1.5, u * 0.05);
  ctx.beginPath();
  ctx.moveTo(tx - u * 0.7, h);
  ctx.quadraticCurveTo(tx - u * 0.25, h * 0.5, tx - 1, h * 0.05);
  ctx.moveTo(tx + u * 0.7, h);
  ctx.quadraticCurveTo(tx + u * 0.25, h * 0.5, tx + 1, h * 0.05);
  ctx.stroke();
  ctx.lineWidth = 1;
  for (let i = 1; i < 9; i++) {
    const y = h - (h * 0.9 * i) / 9;
    const half = u * 0.7 * Math.pow(1 - i / 9.5, 1.6) + 1;
    ctx.beginPath();
    ctx.moveTo(tx - half, y);
    ctx.lineTo(tx + half, y - h * 0.1);
    ctx.moveTo(tx + half, y);
    ctx.lineTo(tx - half, y - h * 0.1);
    ctx.stroke();
  }
  ctx.fillStyle = t.accent;
  rect(ctx, tx - u * 0.3, h * 0.55, u * 0.6, h * 0.05);
  rect(ctx, tx - u * 0.16, h * 0.3, u * 0.32, h * 0.04);
  // Pagoda
  const px = u * 5.2;
  ctx.fillStyle = t.skylineDark;
  rect(ctx, px - 1.5, h * 0.08, 3, h * 0.15);
  for (let i = 0; i < 5; i++) {
    const y = h - h * 0.15 * (i + 1);
    const half = u * (0.75 - i * 0.1);
    rect(ctx, px - half * 0.6, y, half * 1.2, h * 0.15);
    ctx.beginPath();
    ctx.moveTo(px - half - u * 0.1, y - h * 0.02);
    ctx.quadraticCurveTo(px, y + h * 0.03, px + half + u * 0.1, y - h * 0.02);
    ctx.lineTo(px + half * 0.6, y + h * 0.04);
    ctx.lineTo(px - half * 0.6, y + h * 0.04);
    ctx.closePath();
    ctx.fill();
  }
}

/** Paris: the iron tower and rows of houses with slanted roofs and chimneys. */
export function drawParis(ctx: Ctx, w: number, h: number, t: CityTheme): void {
  const u = w / 10;
  // Houses with mansard roofs
  for (let i = 0; i < 9; i++) {
    const x = i * u * 1.15 - u * 0.2;
    const bw = u * 1.1;
    const bh = h * (0.24 + (i % 3) * 0.04);
    const top = h - bh;
    ctx.fillStyle = t.skyline;
    rect(ctx, x, top, bw, bh);
    ctx.fillStyle = t.skylineDark;
    poly(ctx, [x - 2, top, x + bw * 0.12, top - h * 0.08, x + bw * 0.88, top - h * 0.08, x + bw + 2, top]);
    rect(ctx, x + bw * 0.25, top - h * 0.12, u * 0.1, h * 0.05);
    rect(ctx, x + bw * 0.7, top - h * 0.12, u * 0.1, h * 0.05);
    windows(ctx, x + 2, top + 4, bw - 4, bh - 8, 4, 3, t.skylineDark);
  }
  // Iron tower
  const cx = w * 0.62;
  const base = h;
  const topY = h * 0.02;
  ctx.fillStyle = t.skylineDark;
  ctx.beginPath();
  ctx.moveTo(cx - u * 1.3, base);
  ctx.quadraticCurveTo(cx - u * 0.45, h * 0.55, cx - u * 0.12, h * 0.25);
  ctx.lineTo(cx - 1.5, topY);
  ctx.lineTo(cx + 1.5, topY);
  ctx.lineTo(cx + u * 0.12, h * 0.25);
  ctx.quadraticCurveTo(cx + u * 0.45, h * 0.55, cx + u * 1.3, base);
  ctx.lineTo(cx + u * 0.75, base);
  ctx.quadraticCurveTo(cx, h * 0.72, cx - u * 0.75, base);
  ctx.closePath();
  ctx.fill();
  rect(ctx, cx - u * 0.75, h * 0.66, u * 1.5, h * 0.035);
  rect(ctx, cx - u * 0.36, h * 0.42, u * 0.72, h * 0.03);
  ctx.strokeStyle = t.skyline;
  ctx.lineWidth = 1;
  for (let i = 1; i < 7; i++) {
    const y = h * (0.7 + i * 0.04);
    ctx.beginPath();
    ctx.moveTo(cx - u * (0.85 + i * 0.07), y);
    ctx.lineTo(cx + u * (0.85 + i * 0.07), y);
    ctx.stroke();
  }
}

/** New York: tall towers with setbacks and spires, and a stone bridge with cables. */
export function drawNewYork(ctx: Ctx, w: number, h: number, t: CityTheme): void {
  const u = w / 10;
  // Bridge on the left
  ctx.fillStyle = t.skylineDark;
  rect(ctx, 0, h * 0.8, u * 3.2, h * 0.03);
  for (const x of [u * 0.5, u * 2.5]) {
    rect(ctx, x - u * 0.2, h * 0.38, u * 0.4, h * 0.62);
    ctx.fillStyle = t.skyline;
    for (const dx of [-0.09, 0.09]) {
      rect(ctx, x + dx * u - u * 0.05, h * 0.45, u * 0.1, h * 0.16);
      ctx.beginPath();
      ctx.arc(x + dx * u, h * 0.45, u * 0.05, Math.PI, 0);
      ctx.fill();
    }
    ctx.fillStyle = t.skylineDark;
  }
  ctx.strokeStyle = t.skylineDark;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-u * 0.5, h * 0.6);
  ctx.quadraticCurveTo(u * 0, h * 0.38, u * 0.5, h * 0.4);
  ctx.quadraticCurveTo(u * 1.5, h * 0.78, u * 2.5, h * 0.4);
  ctx.quadraticCurveTo(u * 3, h * 0.38, u * 3.4, h * 0.62);
  ctx.stroke();
  // Towers
  const towers: [number, number, number, number][] = [
    // x, width, height, top style (0 flat, 1 spire, 2 crown)
    [3.4, 0.8, 0.5, 0],
    [4.2, 0.9, 0.62, 2],
    [5.2, 1.0, 0.72, 1],
    [6.3, 0.7, 0.45, 0],
    [7.0, 0.9, 0.6, 0],
    [8.0, 0.8, 0.82, 1],
    [8.9, 1.1, 0.4, 0],
  ];
  for (const [x, bw, bh, style] of towers) {
    const left = x * u;
    const width = bw * u;
    const top = h * (1 - bh);
    ctx.fillStyle = t.skyline;
    rect(ctx, left, top, width, h - top);
    rect(ctx, left + width * 0.15, top - h * 0.06, width * 0.7, h * 0.06);
    if (style === 1) {
      rect(ctx, left + width * 0.3, top - h * 0.12, width * 0.4, h * 0.06);
      rect(ctx, left + width / 2 - 1, top - h * 0.24, 2, h * 0.12);
    } else if (style === 2) {
      ctx.beginPath();
      ctx.moveTo(left + width * 0.15, top - h * 0.06);
      ctx.quadraticCurveTo(left + width / 2, top - h * 0.24, left + width * 0.85, top - h * 0.06);
      ctx.closePath();
      ctx.fill();
      rect(ctx, left + width / 2 - 1, top - h * 0.3, 2, h * 0.12);
    }
    windows(ctx, left + 2, top + 4, width - 4, h - top - 8, 4, 10, 'rgba(255,236,170,0.5)');
  }
}

/** Cairo: three pyramids in the desert, palms, and domes and minarets of the old city. */
export function drawCairo(ctx: Ctx, w: number, h: number, t: CityTheme): void {
  const u = w / 10;
  // Pyramids in the distance
  ctx.fillStyle = 'rgba(214,160,90,0.75)';
  poly(ctx, [u * 4.6, h * 0.8, u * 6.4, h * 0.22, u * 8.2, h * 0.8]);
  ctx.fillStyle = 'rgba(180,128,64,0.75)';
  poly(ctx, [u * 6.4, h * 0.22, u * 8.2, h * 0.8, u * 6.9, h * 0.8]);
  ctx.fillStyle = 'rgba(214,160,90,0.65)';
  poly(ctx, [u * 7.6, h * 0.8, u * 8.8, h * 0.42, u * 10, h * 0.8]);
  poly(ctx, [u * 3.8, h * 0.8, u * 4.6, h * 0.56, u * 5.4, h * 0.8]);
  // Desert ground
  ctx.fillStyle = '#e6c07a';
  rect(ctx, 0, h * 0.8, w, h * 0.2);
  // Old city with domes and minarets (left)
  ctx.fillStyle = t.skyline;
  rect(ctx, 0, h * 0.6, u * 3.8, h * 0.4);
  dome(ctx, u * 1.6, h * 0.6, u * 0.7);
  dome(ctx, u * 3.0, h * 0.6, u * 0.4);
  for (const mx of [u * 0.5, u * 2.5]) {
    rect(ctx, mx - u * 0.13, h * 0.15, u * 0.26, h * 0.45);
    rect(ctx, mx - u * 0.2, h * 0.3, u * 0.4, 3);
    rect(ctx, mx - u * 0.18, h * 0.45, u * 0.36, 3);
    poly(ctx, [mx - u * 0.13, h * 0.15, mx, h * 0.04, mx + u * 0.13, h * 0.15]);
  }
  ctx.fillStyle = t.skylineDark;
  for (let i = 0; i < 6; i++) {
    const ax = u * (0.3 + i * 0.6);
    rect(ctx, ax, h * 0.75, u * 0.22, h * 0.25);
    ctx.beginPath();
    ctx.arc(ax + u * 0.11, h * 0.75, u * 0.11, Math.PI, 0);
    ctx.fill();
  }
  palm(ctx, u * 4.3, h, h * 0.34, t.skylineDark);
  palm(ctx, u * 9.4, h, h * 0.28, t.skylineDark);
}

/** Sydney: the white shell-roofed concert hall and the big arched harbour bridge. */
export function drawSydney(ctx: Ctx, w: number, h: number, t: CityTheme): void {
  const u = w / 10;
  // Harbour bridge (right)
  ctx.strokeStyle = t.skylineDark;
  ctx.fillStyle = t.skylineDark;
  ctx.lineWidth = Math.max(2, u * 0.08);
  const deck = h * 0.68;
  ctx.beginPath();
  ctx.moveTo(u * 5.3, deck);
  ctx.quadraticCurveTo(u * 7.75, h * 0.05, u * 10.2, deck);
  ctx.stroke();
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(u * 5.3, deck - h * 0.04);
  ctx.quadraticCurveTo(u * 7.75, h * 0.17, u * 10.2, deck - h * 0.04);
  ctx.stroke();
  for (let i = 1; i < 12; i++) {
    const x = u * 5.3 + (u * 4.9 * i) / 12;
    const f = (x - u * 7.75) / (u * 2.45);
    const archY = deck - (deck - h * 0.36) * (1 - f * f);
    ctx.beginPath();
    ctx.moveTo(x, deck);
    ctx.lineTo(x, archY);
    ctx.stroke();
  }
  rect(ctx, u * 4.6, deck, u * 5.6, h * 0.03);
  for (const x of [u * 5.0, u * 10]) rect(ctx, x - u * 0.25, h * 0.48, u * 0.5, h * 0.52);
  // City towers behind (left)
  ctx.fillStyle = t.skyline;
  for (let i = 0; i < 6; i++) {
    const bh = h * (0.3 + ((i * 17) % 11) / 30);
    rect(ctx, u * (0.1 + i * 0.6), h - bh, u * 0.5, bh);
  }
  // Shell roofs of the concert hall
  const shell = (x: number, sw: number, sh: number, back: boolean) => {
    ctx.fillStyle = back ? '#e8eef5' : '#ffffff';
    ctx.beginPath();
    ctx.moveTo(x, h * 0.84);
    ctx.quadraticCurveTo(x + sw * 0.1, h * 0.84 - sh, x + sw, h * 0.84 - sh * 1.05);
    ctx.quadraticCurveTo(x + sw * 0.8, h * 0.84 - sh * 0.4, x + sw * 1.1, h * 0.84);
    ctx.closePath();
    ctx.fill();
  };
  ctx.fillStyle = t.skylineDark;
  rect(ctx, u * 1.2, h * 0.84, u * 3.6, h * 0.05);
  shell(u * 1.3, u * 0.9, h * 0.32, true);
  shell(u * 2.0, u * 1.0, h * 0.42, false);
  shell(u * 2.9, u * 0.9, h * 0.34, true);
  shell(u * 3.6, u * 0.8, h * 0.26, false);
  water(ctx, w, h, 0.89, 'rgba(30,110,170,0.45)');
}
