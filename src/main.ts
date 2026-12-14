import './style.css';
import { App as CapApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { Board } from './game/board';
import { Renderer } from './game/render';
import { LEVELS } from './levels';
import { IS_TEST_BUILD, VERSION_LABEL } from './build-info';
import { loadSave, persist, resetSave, save } from './save';

// ---------- Small helpers ----------

const ICONS = {
  heart: '<svg viewBox="0 0 24 24"><path fill="#ff4f6d" d="M12 21s-7.5-4.6-9.6-9.2C.9 8.4 3 4.5 6.7 4.5c2.1 0 3.5 1.1 4.3 2.4.8-1.3 2.2-2.4 4.3-2.4 3.7 0 5.8 3.9 4.3 7.3C19.5 16.4 12 21 12 21z"/></svg>',
  pause: '<svg viewBox="0 0 24 24"><rect x="6" y="5" width="4" height="14" rx="1.5" fill="#2b2140"/><rect x="14" y="5" width="4" height="14" rx="1.5" fill="#2b2140"/></svg>',
  gear: '<svg viewBox="0 0 24 24"><path fill="#2b2140" d="M19.4 13a7.5 7.5 0 0 0 0-2l2.1-1.6-2-3.5-2.5 1a7.6 7.6 0 0 0-1.7-1L15 3.3h-4l-.4 2.6a7.6 7.6 0 0 0-1.7 1l-2.5-1-2 3.5L6.6 11a7.5 7.5 0 0 0 0 2l-2.1 1.6 2 3.5 2.5-1c.5.4 1.1.7 1.7 1l.4 2.6h4l.4-2.6c.6-.3 1.2-.6 1.7-1l2.5 1 2-3.5L19.4 13zM13 15.5a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7z" transform="translate(-1 0)"/></svg>',
  lock: '<svg viewBox="0 0 24 24"><path fill="#2b2140" d="M7 10V8a5 5 0 0 1 10 0v2h1a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1h1zm2 0h6V8a3 3 0 0 0-6 0v2z"/></svg>',
  back: '<svg viewBox="0 0 24 24"><path fill="none" stroke="#2b2140" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" d="M15 5l-7 7 7 7"/></svg>',
};

function $(sel: string): HTMLElement {
  const el = document.querySelector<HTMLElement>(sel);
  if (!el) throw new Error(`Missing element ${sel}`);
  return el;
}

let toastTimer = 0;
function toast(text: string): void {
  const el = $('#toast');
  el.textContent = text;
  el.classList.add('show');
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => el.classList.remove('show'), 1800);
}

// ---------- Screens ----------

type ScreenName = 'map' | 'game' | 'settings' | 'dev';
let screen: ScreenName = 'map';

function buildDom(): void {
  $('#app').innerHTML = `
    <section id="map" class="screen sky-bg">
      <div class="map-header">
        <div></div>
        <button class="icon-btn" id="map-settings" aria-label="Settings">${ICONS.gear}</button>
      </div>
      <div class="map-title">Kite Rush</div>
      <div class="map-sub" id="map-sub"></div>
      <button class="btn big" id="map-play"></button>
      <div class="level-grid" id="level-grid"></div>
      <div class="soon" id="map-soon"></div>
      <div class="version-corner" id="map-version">${VERSION_LABEL}</div>
    </section>

    <section id="game" class="screen">
      <div class="topbar">
        <button class="icon-btn" id="game-pause" aria-label="Pause">${ICONS.pause}</button>
        <div class="level-label" id="game-level"></div>
        <div class="hearts" id="game-hearts"></div>
      </div>
      <div class="tip" id="game-tip"></div>
    </section>

    <section id="settings" class="screen sky-bg">
      <div class="map-header">
        <button class="icon-btn" id="settings-back" aria-label="Back">${ICONS.back}</button>
        <div class="screen-title">Settings</div>
        <div style="width:48px"></div>
      </div>
      <div class="panel">
        <h3>About</h3>
        <div class="muted">Sound, music, haptics and notification settings will arrive in the next updates.</div>
        <div class="line version-tap" id="settings-version"><span>Version</span><span class="muted">${VERSION_LABEL}</span></div>
      </div>
    </section>

    <section id="dev" class="screen sky-bg">
      <div class="map-header">
        <button class="icon-btn" id="dev-back" aria-label="Back">${ICONS.back}</button>
        <div class="screen-title">Developer</div>
        <div style="width:48px"></div>
      </div>
      <div class="panel">
        <h3>Jump to level</h3>
        <div class="line">
          <div class="stepper">
            <button class="icon-btn" id="dev-minus">−</button>
            <div class="num" id="dev-level">1</div>
            <button class="icon-btn" id="dev-plus">+</button>
          </div>
          <button class="btn" id="dev-go">Play</button>
        </div>
        <button class="btn secondary" id="dev-unlock">Unlock all levels</button>
        <div class="line"><span>Coins: <b id="dev-coins">0</b></span><button class="btn secondary" id="dev-add-coins">+500 coins</button></div>
        <div class="line"><span>Day offset: <b id="dev-day">0</b></span><button class="btn secondary" id="dev-new-day">New day</button></div>
        <button class="btn danger" id="dev-reset">Reset all progress</button>
        <div class="muted">This menu exists only in test builds.</div>
      </div>
    </section>

    <div class="overlay" id="ov-pause">
      <div class="card">
        <h2>Paused</h2>
        <button class="btn green" id="pause-resume">Resume</button>
        <button class="btn secondary" id="pause-restart">Restart level</button>
        <button class="btn secondary" id="pause-map">Back to map</button>
      </div>
    </div>

    <div class="overlay" id="ov-complete">
      <div class="card">
        <h2 id="complete-title">Level complete!</h2>
        <p id="complete-text"></p>
        <button class="btn big green" id="complete-next">Next level</button>
        <button class="btn secondary" id="complete-map">Map</button>
      </div>
    </div>

    <div class="overlay" id="ov-failed">
      <div class="card">
        <h2>Out of hearts</h2>
        <p>The kites got tangled. Try again — retrying is always free!</p>
        <button class="btn big" id="failed-retry">Retry</button>
        <button class="btn secondary" id="failed-map">Map</button>
      </div>
    </div>

    <div class="toast" id="toast"></div>
  `;
}

function showScreen(name: ScreenName): void {
  screen = name;
  document.querySelectorAll('.screen').forEach((el) => el.classList.toggle('active', el.id === name));
  closeOverlays();
  if (name === 'map') renderMap();
  if (name === 'dev') renderDev();
  setLoop(name === 'game');
}

type OverlayName = 'pause' | 'complete' | 'failed';
let overlay: OverlayName | null = null;

function showOverlay(name: OverlayName): void {
  closeOverlays();
  overlay = name;
  $(`#ov-${name}`).classList.add('active');
}

function closeOverlays(): void {
  overlay = null;
  document.querySelectorAll('.overlay').forEach((el) => el.classList.remove('active'));
}

// ---------- Map ----------

function renderMap(): void {
  const total = LEVELS.length;
  const allDone = save.unlockedLevel > total;
  const current = Math.min(save.currentLevel, total);
  $('#map-sub').textContent = allDone ? 'All levels cleared!' : `Level ${Math.min(save.unlockedLevel, total)} of ${total}`;
  $('#map-play').textContent = `Play level ${current}`;
  $('#map-soon').textContent = allDone ? 'More levels are coming in the next update.' : '';
  const grid = $('#level-grid');
  grid.innerHTML = '';
  for (let n = 1; n <= total; n++) {
    const b = document.createElement('button');
    b.className = 'level-btn';
    if (n < save.unlockedLevel) b.classList.add('done');
    if (n === current && !allDone) b.classList.add('current');
    if (n > save.unlockedLevel) {
      b.classList.add('locked');
      b.innerHTML = ICONS.lock;
    } else {
      b.textContent = String(n);
      b.addEventListener('click', () => startLevel(n));
    }
    grid.appendChild(b);
  }
}

// ---------- Game ----------

const canvas = document.getElementById('sky') as HTMLCanvasElement;
const renderer = new Renderer(canvas);

const MAX_HEARTS = 3;
const TIPS: Record<number, string> = {
  1: 'Tap a kite to let it fly away!',
  2: 'A kite flies only if nothing is in its way.',
  3: 'Tapping a blocked kite costs a heart. Plan your order!',
};

interface PlayState {
  level: number;
  board: Board;
  hearts: number;
  mistakes: number;
  ended: boolean;
}

let play: PlayState | null = null;

function startLevel(level: number): void {
  const data = LEVELS[level - 1];
  if (!data) return;
  play = { level, board: Board.fromLevel(data), hearts: MAX_HEARTS, mistakes: 0, ended: false };
  save.currentLevel = level;
  void persist();
  renderer.reset();
  $('#game-level').textContent = `Level ${level}`;
  $('#game-tip').textContent = TIPS[level] ?? '';
  renderHearts();
  showScreen('game');
  layoutBoard();
}

function renderHearts(breakIndex = -1): void {
  if (!play) return;
  const el = $('#game-hearts');
  el.innerHTML = '';
  for (let i = 0; i < MAX_HEARTS; i++) {
    const wrap = document.createElement('span');
    wrap.innerHTML = ICONS.heart;
    const svg = wrap.firstElementChild as SVGElement;
    if (i >= play.hearts) svg.classList.add('lost');
    if (i === breakIndex) svg.classList.add('breaking');
    el.appendChild(svg);
  }
}

function layoutBoard(): void {
  renderer.resize();
  const top = $('#game .topbar').getBoundingClientRect().bottom + 8;
  const tip = $('#game-tip');
  const bottom = tip.textContent ? tip.getBoundingClientRect().top - 8 : window.innerHeight - 30;
  renderer.area = { top, bottom: Math.max(top + 100, bottom) };
  if (play) renderer.fitBoard(play.board);
}

function onTap(x: number, y: number): void {
  if (!play || play.ended || overlay || screen !== 'game') return;
  const cell = renderer.cellAt(x, y, play.board);
  if (!cell) return;
  const kite = play.board.at(cell.r, cell.c);
  if (!kite) return;
  const blocker = play.board.blockerOf(kite);
  if (!blocker) {
    play.board.remove(kite.id);
    renderer.launch(kite);
    save.stats.kitesReleased++;
    if (play.board.isEmpty) finishLevel(true);
  } else {
    renderer.bump(kite, blocker);
    play.hearts--;
    play.mistakes++;
    renderHearts(play.hearts);
    if (play.hearts <= 0) finishLevel(false);
  }
}

function finishLevel(won: boolean): void {
  if (!play) return;
  play.ended = true;
  const state = play;
  if (won) {
    save.stats.levelsCompleted++;
    save.unlockedLevel = Math.max(save.unlockedLevel, state.level + 1);
    save.currentLevel = Math.min(state.level + 1, LEVELS.length);
    void persist();
    window.setTimeout(() => {
      if (play !== state) return;
      renderer.celebrate();
      window.setTimeout(() => {
        if (play !== state) return;
        const last = state.level >= LEVELS.length;
        $('#complete-title').textContent = last ? 'You did it!' : 'Level complete!';
        const mistakeText = state.mistakes === 0 ? 'Perfect — no mistakes!' : state.mistakes === 1 ? '1 mistake.' : `${state.mistakes} mistakes.`;
        $('#complete-text').textContent = last ? `${mistakeText} That was the last level for now. More levels are coming soon!` : mistakeText;
        $('#complete-next').style.display = last ? 'none' : '';
        showOverlay('complete');
      }, 900);
    }, 450);
  } else {
    void persist();
    window.setTimeout(() => {
      if (play === state) showOverlay('failed');
    }, 700);
  }
}

// ---------- Render loop (runs only on the game screen to save battery) ----------

let looping = false;
let lastTime = 0;

function setLoop(on: boolean): void {
  if (on === looping) return;
  looping = on;
  if (on) {
    lastTime = performance.now();
    requestAnimationFrame(frame);
  }
}

function frame(now: number): void {
  if (!looping) return;
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  if (overlay !== 'pause') renderer.update(dt);
  renderer.draw(play?.board ?? null);
  requestAnimationFrame(frame);
}

// ---------- Developer menu (test builds only) ----------

let devLevel = 1;
let versionTaps = 0;
let versionTapTimer = 0;

function onVersionTap(): void {
  if (!IS_TEST_BUILD) return;
  versionTaps++;
  window.clearTimeout(versionTapTimer);
  versionTapTimer = window.setTimeout(() => (versionTaps = 0), 2500);
  if (versionTaps >= 7) {
    versionTaps = 0;
    toast('Developer menu unlocked');
    showScreen('dev');
  } else if (versionTaps >= 4) {
    toast(`${7 - versionTaps} more taps for developer menu`);
  }
}

function renderDev(): void {
  devLevel = Math.min(Math.max(1, devLevel), LEVELS.length);
  $('#dev-level').textContent = String(devLevel);
  $('#dev-coins').textContent = String(save.coins);
  $('#dev-day').textContent = String(save.dayOffset);
}

// ---------- Wiring ----------

function wire(): void {
  const on = (id: string, fn: () => void) => $(id).addEventListener('click', fn);

  on('#map-play', () => startLevel(Math.min(save.currentLevel, LEVELS.length)));
  on('#map-settings', () => showScreen('settings'));
  on('#map-version', onVersionTap);
  on('#settings-back', () => showScreen('map'));
  on('#settings-version', onVersionTap);

  on('#game-pause', () => {
    if (play && !play.ended) showOverlay('pause');
  });
  on('#pause-resume', closeOverlays);
  on('#pause-restart', () => play && startLevel(play.level));
  on('#pause-map', () => showScreen('map'));
  on('#complete-next', () => play && startLevel(Math.min(play.level + 1, LEVELS.length)));
  on('#complete-map', () => showScreen('map'));
  on('#failed-retry', () => play && startLevel(play.level));
  on('#failed-map', () => showScreen('map'));

  on('#dev-back', () => showScreen('map'));
  on('#dev-minus', () => {
    devLevel--;
    renderDev();
  });
  on('#dev-plus', () => {
    devLevel++;
    renderDev();
  });
  on('#dev-go', () => {
    save.unlockedLevel = Math.max(save.unlockedLevel, devLevel);
    startLevel(devLevel);
  });
  on('#dev-unlock', () => {
    save.unlockedLevel = LEVELS.length + 1;
    void persist();
    toast('All levels unlocked');
  });
  on('#dev-add-coins', () => {
    save.coins += 500;
    void persist();
    renderDev();
  });
  on('#dev-new-day', () => {
    save.dayOffset++;
    void persist();
    renderDev();
    toast('Pretending a new day started');
  });
  on('#dev-reset', async () => {
    if (!window.confirm('Reset ALL progress? This cannot be undone.')) return;
    await resetSave();
    play = null;
    toast('Progress reset');
    showScreen('map');
  });

  canvas.addEventListener('pointerdown', (e) => onTap(e.clientX, e.clientY));
  window.addEventListener('resize', () => {
    if (screen === 'game') layoutBoard();
  });

  if (Capacitor.isNativePlatform()) {
    void CapApp.addListener('backButton', () => {
      if (overlay === 'pause') return closeOverlays();
      if (overlay) return showScreen('map');
      if (screen === 'game') {
        if (play && !play.ended) showOverlay('pause');
        return;
      }
      if (screen === 'map') return void CapApp.exitApp();
      showScreen('map');
    });
    // Pause the game when the app goes to the background.
    void CapApp.addListener('pause', () => {
      if (screen === 'game' && play && !play.ended && !overlay) showOverlay('pause');
    });
  }
}

async function boot(): Promise<void> {
  await loadSave();
  buildDom();
  wire();
  showScreen('map');
}

void boot();
