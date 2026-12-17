// Album, shop, profile, daily challenge and the 7-day reward calendar.
import { CITIES, cityForLevel, type City } from '../cities';
import { drawKite, kiteThumbnail } from '../game/kiteArt';
import { ACHIEVEMENTS, checkAchievements, type Achievement, type BadgeIcon } from '../meta/achievements';
import { EVENT_KITES, KITES, RARITY_INFO, SETS, SKIES, SKINS, trophyFor, type KiteDesign, type Skin, type SkyTheme } from '../meta/catalog';
import { chestsUntilEpic } from '../meta/chests';
import {
  CALENDAR,
  CHALLENGE_DAYS_BACK,
  CHALLENGE_REWARD,
  CHALLENGE_UNLOCK_LEVEL,
  TROPHY_GOAL,
  calendarClaimable,
  challengeDone,
  challengePlayable,
  challengeUnlocked,
  challengesInMonth,
  visibleStreak,
} from '../meta/daily';
import { daysInMonth, firstDayOfMonth, formatDay, monthKeyOf } from '../meta/days';
import { persist, save, totalStars } from '../save';
import { today } from '../today';
import { ICONS, fmt, toast } from './dom';

const SILHOUETTE: KiteDesign = { light: '#d9cfe3', dark: '#b9abc8', accent: '#d9cfe3', pattern: 'plain' };

function ownedCount(): number {
  return KITES.filter((k) => (save.collection[k.id] ?? 0) > 0).length;
}

function setProgress(setId: string): { owned: number; total: number } {
  const kites = KITES.filter((k) => k.set === setId);
  return { owned: kites.filter((k) => (save.collection[k.id] ?? 0) > 0).length, total: kites.length };
}

function monthName(monthKey: string): string {
  const [y, m] = monthKey.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' });
}

// ---------- Album ----------

export interface AlbumCallbacks {
  openChests: () => void;
  changed: (found: Achievement[]) => void;
}

export function renderAlbum(root: HTMLElement, cb: AlbumCallbacks): void {
  const owned = ownedCount();
  const pity = chestsUntilEpic(save);
  let html = `<div class="panel">
      <div class="line"><h3>Kite album</h3><b>${owned} / ${KITES.length}</b></div>
      <div class="bar"><div style="width:${(owned / KITES.length) * 100}%"></div></div>
      <div class="muted">Kites come from chests. Duplicates turn into coins.</div>
      <div class="line pity">${ICONS.chest}<span>${pity === 1 ? 'Your next chest has a guaranteed Epic kite!' : `Epic kite guaranteed within <b>${pity}</b> chests`}</span></div>
      ${save.chests.length ? `<button class="btn green" id="album-open">${ICONS.chest}<span>Open chests (${save.chests.length})</span></button>` : ''}
    </div>`;

  for (const set of SETS) {
    const p = setProgress(set.id);
    const claimed = save.setsClaimed.includes(set.id);
    const complete = p.owned === p.total;
    const cards = KITES.filter((k) => k.set === set.id)
      .map((k) => {
        const n = save.collection[k.id] ?? 0;
        const r = RARITY_INFO[k.rarity];
        return `<div class="kcard ${n ? '' : 'missing'} r-${k.rarity}" style="--rc:${r.color}" data-kite="${k.id}">
            <div class="kcard-art"></div>
            <div class="kcard-name">${n ? k.name : '???'}</div>
            <div class="kcard-rarity">${r.label}</div>
            ${n > 1 ? `<div class="kcard-count">x${n}</div>` : ''}
          </div>`;
      })
      .join('');
    const footer = claimed
      ? `<div class="muted">${ICONS.check}<span>Set complete! "${set.name} Set" kite skin unlocked in the Shop.</span></div>`
      : complete
        ? `<button class="btn green" data-claim="${set.id}">Claim ${fmt(set.reward)}${ICONS.coin} + kite skin</button>`
        : `<div class="muted">Complete the set: ${fmt(set.reward)} coins + a special kite skin.</div>`;
    html += `<div class="panel set-panel">
        <div class="line"><h3>${set.name} set</h3><b>${p.owned} / ${p.total}</b></div>
        <div class="kite-grid">${cards}</div>
        ${footer}
      </div>`;
  }

  // Festival kites: only won in festivals.
  const fest = EVENT_KITES.map((k) => {
    const n = save.collection[k.id] ?? 0;
    const r = RARITY_INFO[k.rarity];
    return `<div class="kcard ${n ? '' : 'missing'} r-${k.rarity}" style="--rc:${r.color}" data-fkite="${k.id}">
        <div class="kcard-art"></div>
        <div class="kcard-name">${n ? k.name : '???'}</div>
        <div class="kcard-rarity">${r.label}</div>
      </div>`;
  }).join('');
  const festOwned = EVENT_KITES.filter((k) => (save.collection[k.id] ?? 0) > 0).length;
  html += `<div class="panel set-panel"><div class="line"><h3>Festival kites</h3><b>${festOwned} / ${EVENT_KITES.length}</b></div>
      <div class="kite-grid">${fest}</div>
      <div class="muted">Won only during festivals: Uttarayan, Holi, Diwali and Winter Lights.</div></div>`;

  // City postcards: one for every finished city.
  const cards = CITIES.map((c) => {
    const got = save.cityChests.includes(c.id);
    return `<div class="postcard ${got ? '' : 'missing'}" data-postcard="${c.id}"><canvas></canvas><div class="postcard-name">${got ? c.name : '???'}</div></div>`;
  }).join('');
  html += `<div class="panel"><div class="line"><h3>City postcards</h3><b>${CITIES.filter((c) => save.cityChests.includes(c.id)).length} / ${CITIES.length}</b></div>
      <div class="postcard-grid">${cards}</div>
      <div class="muted">Finish all 20 levels of a city to get its postcard and a big city chest.</div></div>`;

  if (save.trophies.length) {
    html += `<div class="panel"><h3>Monthly trophy kites</h3><div class="kite-grid">${save.trophies
      .map((m) => `<div class="kcard r-legendary" style="--rc:#f5a524" data-trophy="${m}"><div class="kcard-art"></div><div class="kcard-name">${trophyFor(m).name}</div></div>`)
      .join('')}</div></div>`;
  }
  root.innerHTML = html;

  root.querySelectorAll<HTMLElement>('[data-kite]').forEach((el) => {
    const kite = KITES.find((k) => k.id === el.dataset.kite)!;
    const owned = (save.collection[kite.id] ?? 0) > 0;
    el.querySelector('.kcard-art')!.appendChild(kiteThumbnail(owned ? kite.design : SILHOUETTE, 50));
  });
  root.querySelectorAll<HTMLElement>('[data-trophy]').forEach((el) => {
    el.querySelector('.kcard-art')!.appendChild(kiteThumbnail(trophyFor(el.dataset.trophy!).design, 50));
  });
  root.querySelectorAll<HTMLElement>('[data-fkite]').forEach((el) => {
    const kite = EVENT_KITES.find((k) => k.id === el.dataset.fkite)!;
    const owned = (save.collection[kite.id] ?? 0) > 0;
    el.querySelector('.kcard-art')!.appendChild(kiteThumbnail(owned ? kite.design : SILHOUETTE, 50));
  });
  root.querySelectorAll<HTMLElement>('[data-postcard]').forEach((el) => {
    const city = CITIES.find((c) => c.id === el.dataset.postcard)!;
    drawPostcard(el.querySelector('canvas')!, city, save.cityChests.includes(city.id));
  });
  root.querySelector('#album-open')?.addEventListener('click', cb.openChests);
  root.querySelectorAll<HTMLElement>('[data-claim]').forEach((el) =>
    el.addEventListener('click', () => {
      const set = SETS.find((s) => s.id === el.dataset.claim)!;
      if (save.setsClaimed.includes(set.id)) return;
      save.setsClaimed.push(set.id);
      save.coins += set.reward;
      save.stats.coinsEarned += set.reward;
      if (!save.skins.includes(set.skin)) save.skins.push(set.skin);
      const found = checkAchievements(save);
      void persist();
      cb.changed(found);
    }),
  );
}

// ---------- Shop ----------

export interface ShopCallbacks {
  changed: (msg: string, found: Achievement[]) => void;
  equipped: () => void;
  /** Ask the player before any coins are spent; `buy` runs only if they say yes. */
  confirmBuy: (item: { name: string; price: number; kind: string }, art: Node, buy: () => void) => void;
}

let shopTab: 'skins' | 'skies' = 'skins';

function skinPreview(skin: Skin): HTMLCanvasElement {
  const w = 120;
  const h = 64;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const c = document.createElement('canvas');
  c.width = w * dpr;
  c.height = h * dpr;
  c.style.width = `${w}px`;
  c.style.height = `${h}px`;
  const ctx = c.getContext('2d')!;
  ctx.scale(dpr, dpr);
  [0, 1, 2].forEach((i) => drawKite(ctx, 24 + i * 36, 30 + (i === 1 ? -4 : 2), 36, 36, 0, skin.palette[i % skin.palette.length], (i - 1) * 0.15, i));
  return c;
}

function skyPreview(sky: SkyTheme): string {
  const colors = sky.colors ?? (() => {
    const t = cityForLevel(save.unlockedLevel).theme;
    return [t.skyTop, t.skyMid, t.skyBottom];
  })();
  const stars = sky.stars ? '<i></i><i></i><i></i><i></i>' : '';
  return `<div class="sky-preview${sky.stars ? ' starry' : ''}" style="background:linear-gradient(${colors[0]},${colors[1]} 60%,${colors[2]})">${stars}</div>`;
}

export function renderShop(root: HTMLElement, cb: ShopCallbacks): void {
  const tabs = `<div class="tabs">
      <button class="tab ${shopTab === 'skins' ? 'on' : ''}" data-tab="skins">Kite skins</button>
      <button class="tab ${shopTab === 'skies' ? 'on' : ''}" data-tab="skies">Sky themes</button>
    </div>`;
  const items = shopTab === 'skins' ? SKINS : SKIES;
  const cards = items
    .map((item) => {
      const isSkin = shopTab === 'skins';
      const owned = isSkin ? save.skins.includes(item.id) : save.skies.includes(item.id);
      const equipped = isSkin ? save.skin === item.id : save.sky === item.id;
      const fromSet = isSkin ? (item as Skin).fromSet : undefined;
      let action: string;
      if (equipped) action = `<button class="btn small secondary disabled">In use</button>`;
      else if (owned) action = `<button class="btn small" data-equip="${item.id}">Use</button>`;
      else if (fromSet) action = `<div class="muted small">Complete the ${SETS.find((s) => s.id === fromSet)?.name} set</div>`;
      else if (!isSkin && (item as SkyTheme).festival) action = `<div class="muted small">Prize of the ${(item as SkyTheme).festival}</div>`;
      else
        action = `<button class="btn small green ${save.coins < item.price ? 'disabled' : ''}" data-buy="${item.id}">${fmt(item.price)}${ICONS.coin}</button>`;
      const prize = !owned && (fromSet || (!isSkin && (item as SkyTheme).festival));
      return `<div class="shop-item ${equipped ? 'equipped' : ''} ${prize ? 'locked' : ''}" data-item="${item.id}">
          <div class="shop-art">${isSkin ? '' : skyPreview(item as SkyTheme)}</div>
          <div class="shop-name">${item.name}</div>
          ${action}
        </div>`;
    })
    .join('');
  root.innerHTML = `${tabs}<div class="panel"><div class="muted">Everything in the shop is just for looks and costs coins only.</div><div class="shop-grid">${cards}</div></div>`;

  if (shopTab === 'skins') {
    root.querySelectorAll<HTMLElement>('[data-item]').forEach((el) => {
      const skin = SKINS.find((s) => s.id === el.dataset.item)!;
      el.querySelector('.shop-art')!.appendChild(skinPreview(skin));
    });
  }
  root.querySelectorAll<HTMLElement>('[data-tab]').forEach((el) =>
    el.addEventListener('click', () => {
      shopTab = el.dataset.tab as 'skins' | 'skies';
      renderShop(root, cb);
    }),
  );
  root.querySelectorAll<HTMLElement>('[data-equip]').forEach((el) =>
    el.addEventListener('click', () => {
      if (shopTab === 'skins') save.skin = el.dataset.equip!;
      else save.sky = el.dataset.equip!;
      void persist();
      cb.equipped();
      renderShop(root, cb);
    }),
  );
  root.querySelectorAll<HTMLElement>('[data-buy]').forEach((el) =>
    el.addEventListener('click', () => {
      const id = el.dataset.buy!;
      const item = (shopTab === 'skins' ? SKINS : SKIES).find((s) => s.id === id)!;
      if (save.coins < item.price) {
        cb.changed(`You need ${fmt(item.price - save.coins)} more coins. Finish levels to earn more!`, []);
        return;
      }
      const isSkin = shopTab === 'skins';
      let art: Node;
      if (isSkin) art = skinPreview(item as Skin);
      else {
        const box = document.createElement('div');
        box.innerHTML = skyPreview(item as SkyTheme);
        art = box;
      }
      cb.confirmBuy({ name: item.name, price: item.price, kind: isSkin ? 'kite skin' : 'sky theme' }, art, () => buy(id, isSkin));
    }),
  );

  const buy = (id: string, isSkin: boolean): void => {
    const item = (isSkin ? SKINS : SKIES).find((s) => s.id === id)!;
    if (save.coins < item.price) return;
    save.coins -= item.price;
    if (isSkin) {
      save.skins.push(id);
      save.skin = id;
    } else {
      save.skies.push(id);
      save.sky = id;
    }
    save.stats.itemsBought++;
    const found = checkAchievements(save);
    void persist();
    cb.equipped();
    cb.changed(`${item.name} is yours!`, found);
    renderShop(root, cb);
  };
}

// ---------- Trophy calendar (used by the daily challenge and the profile) ----------

/** `selected`: on the daily screen, days that can be played are tappable and the chosen one is ringed. */
export function monthGrid(monthKey: string, selected?: number): string {
  const first = firstDayOfMonth(monthKey);
  const days = daysInMonth(monthKey);
  const t = today();
  // Monday-first week. 1970-01-01 (day 0) was a Thursday.
  const lead = (first + 3) % 7;
  let cells = '<div class="wd">M</div><div class="wd">T</div><div class="wd">W</div><div class="wd">T</div><div class="wd">F</div><div class="wd">S</div><div class="wd">S</div>';
  for (let i = 0; i < lead; i++) cells += '<div></div>';
  for (let d = 0; d < days; d++) {
    const day = first + d;
    const done = save.challengeDays.includes(day);
    const pickable = selected !== undefined;
    const cls = [
      'day',
      done ? 'done' : '',
      day === t ? 'today' : '',
      day > t ? 'future' : '',
      pickable && challengePlayable(day, t) ? 'playable' : '',
      pickable && day === selected ? 'selected' : '',
    ].join(' ');
    cells += `<div class="${cls}"${pickable ? ` data-day="${day}"` : ''}>${done ? ICONS.star : `<span>${d + 1}</span>`}</div>`;
  }
  const count = challengesInMonth(save, monthKey);
  const won = save.trophies.includes(monthKey);
  return `<div class="month">
      <div class="line"><b>${monthName(monthKey)}</b><span>${count} / ${TROPHY_GOAL} ${won ? ICONS.trophy : ''}</span></div>
      <div class="month-grid">${cells}</div>
      <div class="bar"><div style="width:${Math.min(100, (count / TROPHY_GOAL) * 100)}%"></div></div>
    </div>`;
}

// ---------- Daily challenge ----------

const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
/** Day 0 (1 January 1970) was a Thursday. */
const weekdayName = (day: number): string => WEEKDAYS[(day + 3) % 7];
const weekday = (day: number): string => weekdayName(day).slice(0, 3);

function puzzleTitle(day: number, t: number): string {
  if (day === t) return "Today's puzzle";
  if (day === t - 1) return "Yesterday's puzzle";
  return `${weekdayName(day)}'s puzzle`;
}

/**
 * Daily challenge screen. `selected` is the day shown (today, or one of the 6 days before it);
 * `onSelect` picks another day, `onPlay` starts the selected day's puzzle.
 */
export function renderDaily(root: HTMLElement, selected: number, onSelect: (day: number) => void, onPlay: (day: number) => void): void {
  const t = today();
  if (!challengePlayable(selected, t)) selected = t;
  const month = monthKeyOf(selected);
  const trophy = trophyFor(month);
  if (!challengeUnlocked(save)) {
    root.innerHTML = `<div class="panel center">
        <div class="big-icon">${ICONS.trophy}</div>
        <h3>Daily challenge</h3>
        <div>A special puzzle every day, the same for everyone.</div>
        <div class="muted">Unlocks at level ${CHALLENGE_UNLOCK_LEVEL}.</div>
      </div>`;
    return;
  }
  const done = challengeDone(save, selected);
  const won = save.trophies.includes(month);
  const week: string[] = [];
  for (let day = t - CHALLENGE_DAYS_BACK; day <= t; day++) {
    const cls = ['week-day', challengeDone(save, day) ? 'done' : '', day === selected ? 'selected' : '', day === t ? 'today' : ''].join(' ');
    week.push(`<button class="${cls}" data-day="${day}">
        <span class="wd-name">${day === t ? 'Today' : weekday(day)}</span>
        <b>${new Date(day * 86400000).getUTCDate()}</b>
        <span class="wd-mark">${challengeDone(save, day) ? ICONS.star : ''}</span>
      </button>`);
  }
  const missed = !done && selected < t;
  root.innerHTML = `<div class="panel center">
      <div class="week-strip">${week.join('')}</div>
      <div class="muted">${formatDay(selected)}</div>
      <h3>${puzzleTitle(selected, t)}</h3>
      <div>${missed ? 'Missed it? Puzzles stay open for 7 days.' : 'A tricky puzzle, the same for everyone that day.'}</div>
      ${
        done
          ? `<div class="done-line">${ICONS.check}<b>Completed!</b></div>
             <button class="btn secondary" id="daily-play">Play again for fun</button>`
          : `<button class="btn big green" id="daily-play">Play · +${fmt(CHALLENGE_REWARD)}${ICONS.coin}</button>`
      }
    </div>
    <div class="panel">
      <div class="trophy-row"><div class="trophy-art"></div>
        <div><b>${trophy.name}</b><div class="muted">${won ? 'You won this trophy kite!' : `Complete ${TROPHY_GOAL} daily challenges in ${monthName(month).split(' ')[0]} to win it.`}</div></div>
      </div>
      ${monthGrid(month, selected)}
      <div class="muted small">Tap a date from the last 7 days to play its puzzle.</div>
    </div>`;
  root.querySelector('.trophy-art')!.appendChild(kiteThumbnail(won ? trophy.design : SILHOUETTE, 56));
  root.querySelector('#daily-play')!.addEventListener('click', () => onPlay(selected));
  root.querySelectorAll<HTMLElement>('[data-day]').forEach((el) =>
    el.addEventListener('click', () => {
      const day = Number(el.dataset.day);
      if (challengePlayable(day, t)) onSelect(day);
      else if (day > t) toast('This puzzle opens on that day.');
      else toast('Only the last 7 days can be played.');
    }),
  );
}

// ---------- 7-day reward calendar ----------

function rewardIcon(i: number): string {
  const r = CALENDAR[i];
  if (r.chest) return ICONS.chest;
  if (r.hints) return ICONS.bulb;
  if (r.undos) return ICONS.undo;
  return ICONS.coin;
}

export function renderCalendar(root: HTMLElement): boolean {
  const claimable = calendarClaimable(save, today());
  const next = save.calendar.next;
  root.innerHTML = CALENDAR.map((r, i) => {
    const claimed = i < next;
    const isToday = i === next && claimable;
    const cls = ['cal-day', claimed ? 'claimed' : '', isToday ? 'today' : '', i === 6 ? 'big' : ''].join(' ');
    return `<div class="${cls}">
        <div class="cal-label">Day ${i + 1}</div>
        <div class="cal-icon">${claimed ? ICONS.check : rewardIcon(i)}</div>
        <div class="cal-text">${r.label}</div>
      </div>`;
  }).join('');
  return claimable;
}

// ---------- Profile ----------

const BADGE_ICON: Record<BadgeIcon, string> = {
  kite: ICONS.kite,
  level: ICONS.level,
  star: ICONS.star,
  combo: ICONS.combo,
  city: ICONS.city,
  flame: ICONS.flame,
  chest: ICONS.chest,
  album: ICONS.album,
  trophy: ICONS.trophy,
  coin: ICONS.coin,
  tool: ICONS.bulb,
  shop: ICONS.shop,
};

export function renderProfile(root: HTMLElement): void {
  const s = save.stats;
  const t = today();
  const stats: [string, string | number][] = [
    ['Levels completed', s.levelsCompleted],
    ['Stars', totalStars()],
    ['Kites released', s.kitesReleased],
    ['Best combo', `x${s.bestCombo}`],
    ['Streak now', `${visibleStreak(save, t)} days`],
    ['Best streak', `${save.streak.best} days`],
    ['Chests opened', s.chestsOpened],
    ['Kites collected', `${ownedCount()} / ${KITES.length}`],
    ['Daily challenges', s.challengesDone],
    ['Flame levels', s.flameLevels],
  ];
  const earned = ACHIEVEMENTS.filter((a) => save.achievements.includes(a.id)).length;
  root.innerHTML = `<div class="panel">
      <h3>Stats</h3>
      <div class="stat-grid">${stats.map(([k, v]) => `<div class="stat"><b>${v}</b><span>${k}</span></div>`).join('')}</div>
    </div>
    <div class="panel">
      <h3>Trophy calendar</h3>
      ${monthGrid(monthKeyOf(t))}
      ${save.trophies.length ? `<div class="muted">Trophies won: ${save.trophies.map((m) => trophyFor(m).name).join(', ')}</div>` : ''}
    </div>
    <div class="panel">
      <div class="line"><h3>Achievements</h3><b>${earned} / ${ACHIEVEMENTS.length}</b></div>
      <div class="ach-list">${ACHIEVEMENTS.map((a) => {
        const got = save.achievements.includes(a.id);
        return `<div class="ach ${got ? 'got' : ''}">
            <div class="ach-badge">${BADGE_ICON[a.icon]}</div>
            <div class="ach-text"><b>${a.name}</b><span>${a.description}</span></div>
            <div class="ach-reward">${got ? ICONS.check : `${fmt(a.reward)}${ICONS.coin}`}</div>
          </div>`;
      }).join('')}</div>
    </div>`;
}

/** A small picture of a city: its sky and skyline (grey if not reached yet). */
export function drawPostcard(canvas: HTMLCanvasElement, city: City, got: boolean): void {
  const w = 150;
  const h = 96;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  canvas.style.width = '100%';
  canvas.style.aspectRatio = `${w} / ${h}`;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const t = city.theme;
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, t.skyTop);
  g.addColorStop(0.6, t.skyMid);
  g.addColorStop(1, t.skyBottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  ctx.save();
  ctx.translate(0, h * 0.18);
  city.drawSkyline(ctx, w, h * 0.82, t);
  ctx.restore();
  if (!got) {
    // Not reached yet: show it faded, like a postcard still to collect.
    ctx.fillStyle = 'rgba(70,60,90,0.72)';
    ctx.fillRect(0, 0, w, h);
  }
}
