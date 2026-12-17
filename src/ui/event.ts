// Festival screen: the festival's 15-level path, its 3 prize kites and the countdown.
import { kiteThumbnail } from '../game/kiteArt';
import { EVENT_LEVELS, EVENT_LEVEL_COINS, EVENT_UNLOCK_LEVEL, MILESTONES, daysLeft, eventProgress, festivalKites, type ActiveEvent } from '../meta/events';
import { formatDay } from '../meta/days';
import { SKY_BY_ID } from '../meta/catalog';
import { save } from '../save';
import { $, ICONS, fmt } from './dom';

export function renderEvent(root: HTMLElement, ev: ActiveEvent | null, today: number, next: ActiveEvent | null, onPlay: (i: number) => void): void {
  if (!ev) {
    root.innerHTML = `<div class="panel center">
        <div class="big-icon">${ICONS.festival}</div>
        <h3>No festival right now</h3>
        ${next ? `<div>Next: <b>${next.festival.name}</b> from ${formatDay(next.start)}.</div>` : ''}
      </div>`;
    return;
  }
  const f = ev.festival;
  const p = eventProgress(save, ev.id);
  const left = daysLeft(ev, today);
  const kites = festivalKites(f.kind);
  const sky = SKY_BY_ID.get(f.sky);
  const locked = save.unlockedLevel < EVENT_UNLOCK_LEVEL;
  const finished = p.done >= EVENT_LEVELS;

  const nodes = Array.from({ length: EVENT_LEVELS }, (_, i) => {
    const cls = i < p.done ? 'done' : i === p.done ? 'current' : 'locked';
    const prize = MILESTONES.find((m) => m.at === i + 1);
    return `<button class="ev-node ${cls}" data-i="${i}" ${i > p.done || locked ? 'disabled' : ''}>
        ${i < p.done ? ICONS.check : i + 1}${prize ? '<i class="ev-prize"></i>' : ''}</button>`;
  }).join('');

  const prizes = MILESTONES.map((m, j) => {
    const got = p.claimed > j;
    const kite = kites[m.kite];
    const extra = [m.chest ? 'Epic chest' : '', m.sky && sky ? `"${sky.name}" sky` : ''].filter(Boolean).join(' + ');
    return `<div class="ev-reward ${got ? 'got' : ''}">
        <div class="ev-kite" data-kite="${j}"></div>
        <div class="ev-reward-text"><b>${kite?.name ?? ''}</b><div class="muted">${m.at} levels · ${fmt(m.coins)}${ICONS.coin}${extra ? ` + ${extra}` : ''}</div></div>
        ${got ? ICONS.check : ''}
      </div>`;
  }).join('');

  root.innerHTML = `<div class="panel center ev-head" style="background:linear-gradient(${f.city.theme.skyTop}, ${f.city.theme.skyMid} 60%, ${f.city.theme.skyBottom})">
      <h3>${f.name}</h3>
      <div>${f.blurb}</div>
      <div class="ev-days">${left <= 1 ? 'Last day!' : `${left} days left`}</div>
    </div>
    <div class="panel">
      <div class="line"><h3>Festival path</h3><b>${p.done} / ${EVENT_LEVELS}</b></div>
      <div class="ev-path">${nodes}</div>
      ${
        locked
          ? `<div class="muted">Festivals open at level ${EVENT_UNLOCK_LEVEL}. Keep playing!</div>`
          : finished
            ? `<div class="done-line">${ICONS.check}<b>Festival complete! You won every prize.</b></div>`
            : `<button class="btn big green" id="ev-play">Play level ${p.done + 1} · +${EVENT_LEVEL_COINS}${ICONS.coin}</button>`
      }
    </div>
    <div class="panel">
      <h3>Festival prizes</h3>
      <div class="muted">Special kites you can only win during this festival.</div>
      ${prizes}
    </div>`;

  root.querySelectorAll<HTMLElement>('[data-kite]').forEach((el) => {
    const j = Number(el.dataset.kite);
    const kite = kites[MILESTONES[j].kite];
    if (kite) el.appendChild(kiteThumbnail(kite.design, 44));
  });
  root.querySelector('#ev-play')?.addEventListener('click', () => onPlay(p.done));
  root.querySelectorAll<HTMLButtonElement>('.ev-node').forEach((b) => {
    if (!b.disabled) b.addEventListener('click', () => onPlay(Number(b.dataset.i)));
  });
  $('#event .screen-title').textContent = 'Festival';
}
