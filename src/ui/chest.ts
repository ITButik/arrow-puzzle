// Chest opening: the chest wobbles, opens, and the kite cards flip in one by one.
import { audio } from '../audio';
import { haptics } from '../haptics';
import { kiteThumbnail } from '../game/kiteArt';
import { RARITY_INFO } from '../meta/catalog';
import { CHEST_INFO, chestsUntilEpic, openChest } from '../meta/chests';
import { checkAchievements, type Achievement } from '../meta/achievements';
import { persist, save, type ChestType } from '../save';
import { $, ICONS, fmt } from './dom';

export function chestSvg(color: string): string {
  return `<svg viewBox="0 0 120 100" class="chest-svg">
    <g class="chest-body">
      <rect x="10" y="44" width="100" height="50" rx="8" fill="${color}"/>
      <rect x="10" y="74" width="100" height="20" rx="8" fill="rgba(0,0,0,0.15)"/>
      <rect x="10" y="56" width="100" height="6" fill="rgba(60,30,10,0.35)"/>
      <rect x="26" y="44" width="8" height="50" fill="#ffd23f"/>
      <rect x="86" y="44" width="8" height="50" fill="#ffd23f"/>
    </g>
    <g class="chest-lid">
      <path d="M10 46V30a16 16 0 0 1 16-16h68a16 16 0 0 1 16 16v16z" fill="${color}"/>
      <path d="M10 46V30a16 16 0 0 1 16-16h68a16 16 0 0 1 16 16v16z" fill="rgba(255,255,255,0.18)"/>
      <rect x="26" y="15" width="8" height="31" fill="#ffd23f"/>
      <rect x="86" y="15" width="8" height="31" fill="#ffd23f"/>
    </g>
    <rect class="chest-lock" x="50" y="36" width="20" height="22" rx="4" fill="#ffd23f" stroke="#b07a00" stroke-width="2"/>
  </svg>`;
}

let onDone: (() => void) | null = null;
let opening = false;
let achievementsFound: Achievement[] = [];
/** The chest on screen is a bonus from an ad (no second bonus for it). */
let currentBonus = false;
let nextIsBonus = false;
/** The chest that was just opened (for "open a second chest of the same type"). */
let revealed: { type: ChestType; bonus: boolean } | null = null;
let onReveal: (() => void) | null = null;
/** Bumped whenever an opening is skipped or closed, so the running animation stops. */
let run = 0;
/** The player tapped to skip: show everything at once. */
let skipping = false;
let skipWait: (() => void) | null = null;

/** Wait, unless the player skips the animation. */
function pause(ms: number): Promise<void> {
  if (skipping) return Promise.resolve();
  return new Promise((resolve) => {
    const t = setTimeout(() => {
      skipWait = null;
      resolve();
    }, ms);
    skipWait = () => {
      clearTimeout(t);
      skipWait = null;
      resolve();
    };
  });
}

/** Tap during the opening: jump straight to the cards. The rewards are already saved. */
export function skipChestAnimation(): void {
  if (!opening || revealed) return;
  skipping = true;
  skipWait?.();
}

/** Close button: leave the chest screen. Unopened chests stay waiting for later. */
export function closeChests(): void {
  skipChestAnimation();
  run++;
  opening = false;
  revealed = null;
  const done = onDone;
  onDone = null;
  done?.();
}

/** Called when a chest has finished its reveal, so ad buttons can update. */
export function onChestRevealed(fn: () => void): void {
  onReveal = fn;
}

/** When the cards finished appearing. Buttons ignore taps for a moment after that, so a fast
 * "skip" tap can't land on a button (above all the ad button) that just appeared under the finger. */
let revealedAt = 0;
const TAP_GUARD_MS = 700;

export function chestButtonsReady(): boolean {
  return revealed !== null && performance.now() - revealedAt > TAP_GUARD_MS;
}

/** The chest just opened, if the reveal is finished and showing. */
export function revealedChest(): { type: ChestType; bonus: boolean } | null {
  return revealed;
}

/** After a rewarded ad: put a second chest of the same type on screen, ready to open. */
export function addBonusChest(type: ChestType): void {
  save.chests.unshift(type);
  void persist();
  nextIsBonus = true;
  showClosed(type);
}

/** Show the chest overlay for the first waiting chest. `done` runs when the player closes it. */
export function startChests(done: (found: Achievement[]) => void): boolean {
  if (save.chests.length === 0) return false;
  achievementsFound = [];
  onDone = () => done(achievementsFound);
  showClosed(save.chests[0]);
  return true;
}

function showClosed(type: ChestType): void {
  const info = CHEST_INFO[type];
  opening = false;
  revealed = null;
  currentBonus = nextIsBonus;
  nextIsBonus = false;
  $('#chest-title').textContent = currentBonus ? `Bonus ${info.name.toLowerCase()}` : info.name;
  const box = $('#chest-box');
  box.className = 'chest-box shake';
  box.innerHTML = chestSvg(info.color);
  $('#chest-hint').textContent = 'Tap the chest to open it!';
  $('#chest-cards').innerHTML = '';
  $('#chest-coins').innerHTML = '';
  $('#chest-pity').textContent = '';
  $('#chest-next').style.visibility = 'hidden';
}

/** Tap on the chest. */
export async function tapChest(): Promise<void> {
  if (opening || save.chests.length === 0) return;
  opening = true;
  skipping = false;
  const myRun = ++run;
  const type = save.chests.shift()!;
  const result = openChest(type, save);
  achievementsFound.push(...checkAchievements(save));
  void persist();

  const box = $('#chest-box');
  box.className = 'chest-box open';
  $('#chest-hint').textContent = 'Tap anywhere to skip';
  audio.win();
  haptics.success();
  await pause(450);
  if (myRun !== run) return;

  const cards = $('#chest-cards');
  for (let i = 0; i < result.cards.length; i++) {
    const card = result.cards[i];
    const rarity = RARITY_INFO[card.kite.rarity];
    const el = document.createElement('div');
    el.className = `kcard reveal r-${card.kite.rarity}`;
    el.style.setProperty('--rc', rarity.color);
    el.innerHTML = `<div class="kcard-art"></div>
      <div class="kcard-name">${card.kite.name}</div>
      <div class="kcard-rarity">${rarity.label}</div>
      ${card.isNew ? '<div class="kcard-tag new">NEW!</div>' : `<div class="kcard-tag dup">+${fmt(card.coins)}${ICONS.coin}</div>`}`;
    el.querySelector('.kcard-art')!.appendChild(kiteThumbnail(card.kite.design, 54));
    if (skipping) el.classList.remove('reveal');
    cards.appendChild(el);
    if (!skipping) {
      audio.star(Math.min(2, i));
      if (card.kite.rarity === 'epic' || card.kite.rarity === 'legendary') haptics.success();
      else haptics.tick();
    }
    await pause(card.kite.rarity === 'legendary' || card.kite.rarity === 'epic' ? 650 : 380);
    if (myRun !== run) return;
  }
  $('#chest-hint').textContent = '';
  $('#chest-coins').innerHTML = `${ICONS.coin}<span>+${fmt(result.coins)} coins</span>`;
  audio.coinTick();
  const left = chestsUntilEpic(save);
  $('#chest-pity').textContent = left === 1 ? 'Your next chest has a guaranteed Epic kite!' : `Epic kite guaranteed within ${left} chests`;
  const next = $('#chest-next');
  next.textContent = save.chests.length > 0 ? `Open next chest (${save.chests.length})` : 'Great!';
  next.style.visibility = 'visible';
  revealed = { type, bonus: currentBonus };
  revealedAt = performance.now();
  onReveal?.();
}

/** The button under the cards: open the next chest or close. */
export function chestNext(): void {
  revealed = null;
  if (save.chests.length > 0) {
    showClosed(save.chests[0]);
    return;
  }
  const done = onDone;
  onDone = null;
  done?.();
}
