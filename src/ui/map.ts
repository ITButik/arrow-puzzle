// The city journey map: one section per city, levels on a winding kite-string path.
import { cityByIndex, LEVELS_PER_CITY, type City } from '../cities';
import { levelKind } from '../levels';
import { save } from '../save';
import { $, ICONS } from './dom';

const NODE_SPACING = 86;
const SKYLINE_H = 170;
const PATH_TOP_PAD = 70;
/** Never build more than this many city sections at once (keeps the map fast). */
const MAX_SECTIONS = 12;

export interface MapCallbacks {
  onLevel: (n: number) => void;
}

function nodeX(i: number): number {
  return 50 + 24 * Math.sin(i * 0.85);
}

function drawSkylineCanvas(canvas: HTMLCanvasElement, city: City): void {
  const w = canvas.clientWidth || window.innerWidth;
  const h = SKYLINE_H;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.globalAlpha = 0.85;
  city.drawSkyline(ctx, w, h, city.theme);
}

function cityStats(city: City): { done: number; stars: number } {
  let done = 0;
  let stars = 0;
  for (let n = city.first; n <= city.last; n++) {
    if (n < save.unlockedLevel) done++;
    stars += save.stars[n] ?? 0;
  }
  return { done, stars };
}

function buildSection(cityIndex: number, cb: MapCallbacks): HTMLElement {
  const city = cityByIndex(cityIndex);
  const t = city.theme;
  const section = document.createElement('div');
  section.className = 'city';
  section.style.background = `linear-gradient(${t.skyTop}, ${t.skyMid} 60%, ${t.skyBottom})`;
  const pathH = PATH_TOP_PAD + NODE_SPACING * (LEVELS_PER_CITY - 1) + 50;
  const stats = cityStats(city);

  // Kite-string path through all nodes (drawn in SVG, % of width for x).
  const points: string[] = [];
  for (let i = 0; i < LEVELS_PER_CITY; i++) {
    const y = pathH - 50 - i * NODE_SPACING;
    points.push(`${nodeX(i)},${y}`);
  }
  const current = Math.min(save.currentLevel, Math.max(save.unlockedLevel, 1));

  let nodes = '';
  for (let i = 0; i < LEVELS_PER_CITY; i++) {
    const n = city.first + i;
    const y = pathH - 50 - i * NODE_SPACING;
    const done = n < save.unlockedLevel;
    const locked = n > save.unlockedLevel;
    const isCurrent = n === current;
    const spike = levelKind(n) === 'spike';
    const cls = ['node', done ? 'done' : '', locked ? 'locked' : '', isCurrent ? 'current' : '', spike ? 'spike' : ''].join(' ');
    const stars = save.stars[n] ?? 0;
    const starRow = done
      ? `<div class="node-stars">${[0, 1, 2].map((s) => (s < stars ? ICONS.star : ICONS.starEmpty)).join('')}</div>`
      : '';
    nodes += `<button class="${cls}" data-level="${n}" style="left:${nodeX(i)}%;top:${y}px">
        ${locked ? ICONS.lock : `<span>${n}</span>`}
        ${spike ? `<div class="node-flame">${ICONS.flame}</div>` : ''}
        ${starRow}
      </button>`;
  }

  section.innerHTML = `
    <div class="city-path" style="height:${pathH}px">
      <svg class="city-string" viewBox="0 0 100 ${pathH}" preserveAspectRatio="none">
        <polyline points="${points.join(' ')}" />
      </svg>
      ${nodes}
    </div>
    <div class="city-ground">
      <canvas class="city-skyline" style="height:${SKYLINE_H}px"></canvas>
      <div class="city-banner" style="background:${t.accent}">
        <div class="city-name">${city.name}</div>
        <div class="city-progress">${stats.done}/${LEVELS_PER_CITY} · ${ICONS.star}<span>${stats.stars}/${LEVELS_PER_CITY * 3}</span></div>
      </div>
    </div>`;
  section.querySelectorAll<HTMLButtonElement>('.node').forEach((b) => {
    const n = Number(b.dataset.level);
    if (n <= save.unlockedLevel) b.addEventListener('click', () => cb.onLevel(n));
  });
  requestAnimationFrame(() => drawSkylineCanvas(section.querySelector('canvas')!, city));
  return section;
}

/** Rebuild the map. Cities are stacked with the latest at the top, like a journey upwards. */
export function renderMap(cb: MapCallbacks): void {
  const scroll = $('#map-scroll');
  scroll.innerHTML = '';
  const reachedCity = Math.floor((Math.max(save.unlockedLevel, save.currentLevel) - 1) / LEVELS_PER_CITY);
  const lastCity = reachedCity + 1; // show the next city too, so there is always something to look forward to
  const firstCity = Math.max(0, lastCity - MAX_SECTIONS + 1);
  for (let i = lastCity; i >= firstCity; i--) scroll.appendChild(buildSection(i, cb));
  // The strip below the first city looks like the ground under its skyline.
  scroll.style.background = cityByIndex(firstCity).theme.skylineDark;
  requestAnimationFrame(() => {
    const node = scroll.querySelector<HTMLElement>('.node.current') ?? scroll.querySelector<HTMLElement>('.node.done');
    if (node) node.scrollIntoView({ block: 'center' });
    else scroll.scrollTop = scroll.scrollHeight;
  });
}
