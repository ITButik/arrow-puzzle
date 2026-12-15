// Chest opening: the chest wobbles, opens, and the kite cards flip in one by one.
import { audio } from '../audio';
import { haptics } from '../haptics';
import { kiteThumbnail } from '../game/kiteArt';
import { RARITY_INFO } from '../meta/catalog';
import { CHEST_INFO, chestsUntilEpic, openChest } from '../meta/chests';
import { checkAchievements, type Achievement } from '../meta/achievements';
import { persist, save, type ChestType } from '../save';
import { $, ICONS, wait } from './dom';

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

/** Called when a chest has finished its reveal, so ad buttons can update. */
export function onChestRevealed(fn: () => void): void {
  onReveal = fn;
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
  const type = save.chests.shift()!;
  const result = openChest(type, save);
  achievementsFound.push(...checkAchievements(save));
  void persist();

  const box = $('#chest-box');
  box.className = 'chest-box open';
  $('#chest-hint').textContent = '';
  audio.win();
  haptics.success();
  await wait(450);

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
      ${card.isNew ? '<div class="kcard-tag new">NEW!</div>' : `<div class="kcard-tag dup">+${card.coins}${ICONS.coin}</div>`}`;
    el.querySelector('.kcard-art')!.appendChild(kiteThumbnail(card.kite.design, 54));
    cards.appendChild(el);
    audio.star(Math.min(2, i));
    if (card.kite.rarity === 'epic' || card.kite.rarity === 'legendary') haptics.success();
    else haptics.tick();
    await wait(card.kite.rarity === 'legendary' || card.kite.rarity === 'epic' ? 650 : 380);
  }
  $('#chest-coins').innerHTML = `${ICONS.coin}<span>+${result.coins} coins</span>`;
  audio.coinTick();
  const left = chestsUntilEpic(save);
  $('#chest-pity').textContent = left === 1 ? 'Your next chest has a guaranteed Epic kite!' : `Epic kite guaranteed within ${left} chests`;
  const next = $('#chest-next');
  next.textContent = save.chests.length > 0 ? `Open next chest (${save.chests.length})` : 'Great!';
  next.style.visibility = 'visible';
  revealed = { type, bonus: currentBonus };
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
