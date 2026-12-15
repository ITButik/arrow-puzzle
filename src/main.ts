import './style.css';
import { App as CapApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { audio } from './audio';
import { IS_TEST_BUILD, VERSION_LABEL } from './build-info';
import { cityForLevel } from './cities';
import { Board, type Kite } from './game/board';
import { Renderer } from './game/render';
import { COMBO_WINDOW_MS, EXTRA_HEART_COST, HINT_COST, UNDO_COST, coinsFor, comboCoin, starsFor } from './game/rewards';
import { haptics, setHaptics } from './haptics';
import { getLevel, levelKind, MAX_LEVEL } from './levels';
import { loadSave, persist, resetSave, save, totalStars, START_GIFT } from './save';
import { $, ICONS, countUp, flyIcon, toast, wait } from './ui/dom';
import { renderMap } from './ui/map';

// ---------- Screens ----------

type ScreenName = 'map' | 'game' | 'settings' | 'dev';
let screen: ScreenName = 'map';

function buildDom(): void {
  $('#app').innerHTML = `
    <section id="map" class="screen">
      <div class="map-scroll" id="map-scroll"></div>
      <div class="map-top">
        <div class="pill" id="map-stars">${ICONS.star}<span>0</span></div>
        <div class="pill" id="map-coins">${ICONS.coin}<span>0</span></div>
        <div class="spacer"></div>
        <button class="icon-btn" id="map-settings" aria-label="Settings">${ICONS.gear}</button>
      </div>
      <div class="map-bottom">
        <button class="btn big" id="map-play"></button>
      </div>
      <div class="version-corner" id="map-version">${VERSION_LABEL}</div>
    </section>

    <section id="game" class="screen">
      <div class="topbar">
        <button class="icon-btn" id="game-pause" aria-label="Pause">${ICONS.pause}</button>
        <div class="level-label" id="game-level"></div>
        <div class="hearts" id="game-hearts"></div>
      </div>
      <div class="combo-meter" id="combo-meter"><div class="combo-fill" id="combo-fill"></div></div>
      <div class="combo-text" id="combo-text"></div>
      <div class="tip" id="game-tip"></div>
      <div class="tools">
        <button class="tool" id="tool-hint">${ICONS.bulb}<span class="tool-name">Hint</span><span class="badge" id="hint-badge"></span></button>
        <div class="pill small" id="game-coins">${ICONS.coin}<span>0</span></div>
        <button class="tool" id="tool-undo">${ICONS.undo}<span class="tool-name">Undo</span><span class="badge" id="undo-badge"></span></button>
      </div>
    </section>

    <section id="settings" class="screen sky-bg">
      <div class="map-header">
        <button class="icon-btn" id="settings-back" aria-label="Back">${ICONS.back}</button>
        <div class="screen-title">Settings</div>
        <div style="width:48px"></div>
      </div>
      <div class="panel">
        <div class="line"><span>Sound effects</span><button class="switch" id="set-sound"></button></div>
        <div class="line"><span>Music</span><button class="switch" id="set-music"></button></div>
        <div class="line"><span>Vibration</span><button class="switch" id="set-haptics"></button></div>
      </div>
      <div class="panel">
        <h3>About</h3>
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
            <button class="icon-btn" id="dev-minus10">−10</button>
            <button class="icon-btn" id="dev-minus">−</button>
            <div class="num" id="dev-level">1</div>
            <button class="icon-btn" id="dev-plus">+</button>
            <button class="icon-btn" id="dev-plus10">+10</button>
          </div>
        </div>
        <button class="btn" id="dev-go">Play this level</button>
        <button class="btn secondary" id="dev-unlock">Unlock up to this level</button>
        <div class="line"><span>Coins: <b id="dev-coins">0</b></span><button class="btn secondary" id="dev-add-coins">+500</button></div>
        <div class="line"><span>Hints <b id="dev-hints">0</b> · Undos <b id="dev-undos">0</b></span><button class="btn secondary" id="dev-add-tools">+5 each</button></div>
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
        <div class="pill total-stars" id="complete-total">${ICONS.star}<span>0</span></div>
        <h2 id="complete-title">Level complete!</h2>
        <div class="big-stars" id="complete-stars"></div>
        <div class="rewards" id="complete-rewards"></div>
        <div class="coin-total">${ICONS.coin}<span id="complete-coins">0</span></div>
        <p id="complete-text"></p>
        <button class="btn big green" id="complete-next">Next level</button>
        <button class="btn secondary" id="complete-map">Map</button>
      </div>
    </div>

    <div class="overlay" id="ov-failed">
      <div class="card">
        <h2>Out of hearts</h2>
        <p>The kites got tangled. Retrying is always free!</p>
        <button class="btn big green" id="failed-heart">${ICONS.heart}<span>Extra heart</span><span class="price">${EXTRA_HEART_COST}${ICONS.coin}</span></button>
        <button class="btn big" id="failed-retry">Retry</button>
        <button class="btn secondary" id="failed-map">Map</button>
      </div>
    </div>

    <div class="overlay" id="ov-gift">
      <div class="card">
        <div class="gift-icon">${ICONS.gift}</div>
        <h2>Welcome gift!</h2>
        <p>A little something to start your kite journey.</p>
        <div class="gift-list">
          <div>${ICONS.coin}<b>${START_GIFT.coins}</b> coins</div>
          <div>${ICONS.bulb}<b>${START_GIFT.hints}</b> hints</div>
          <div class="undo-icon">${ICONS.undo}<b>${START_GIFT.undos}</b> undos</div>
        </div>
        <button class="btn big green" id="gift-ok">Thank you!</button>
      </div>
    </div>

    <div class="toast" id="toast"></div>
  `;
}

function showScreen(name: ScreenName): void {
  screen = name;
  document.querySelectorAll('.screen').forEach((el) => el.classList.toggle('active', el.id === name));
  closeOverlays();
  if (name === 'map') showMap();
  if (name === 'dev') renderDev();
  if (name === 'settings') renderSettings();
  setLoop(name === 'game');
}

type OverlayName = 'pause' | 'complete' | 'failed' | 'gift';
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

function playableLevel(): number {
  return Math.min(save.currentLevel, save.unlockedLevel, MAX_LEVEL);
}

function showMap(): void {
  renderMap({ onLevel: (n) => startLevel(n) });
  $('#map-coins span').textContent = String(save.coins);
  $('#map-stars span').textContent = String(totalStars());
  const n = playableLevel();
  const flame = levelKind(n) === 'spike' ? ICONS.flame : '';
  $('#map-play').innerHTML = `${flame}<span>Play level ${n}</span>`;
  audio.playMusic(cityForLevel(n).music);
}

// ---------- Game ----------

const canvas = document.getElementById('sky') as HTMLCanvasElement;
const renderer = new Renderer(canvas);
renderer.onFirework = () => audio.firework();

const MAX_HEARTS = 3;
const TIPS: Record<number, string> = {
  1: 'Tap a kite to let it fly away!',
  2: 'A kite flies only if nothing is in its way.',
  3: 'Tapping a blocked kite costs a heart. Plan your order!',
  4: 'Stuck? Tap Hint. Made a mistake? Undo takes it back.',
  5: 'Release kites quickly in a row for a combo and bonus coins!',
};

type Action = { type: 'release'; kite: Kite; coin: number } | { type: 'mistake' };

interface PlayState {
  level: number;
  board: Board;
  hearts: number;
  mistakes: number;
  ended: boolean;
  combo: number;
  lastRelease: number;
  comboBonus: number;
  history: Action[];
}

let play: PlayState | null = null;

function startLevel(level: number): void {
  const data = getLevel(level);
  play = {
    level,
    board: Board.fromLevel(data),
    hearts: MAX_HEARTS,
    mistakes: 0,
    ended: false,
    combo: 0,
    lastRelease: 0,
    comboBonus: 0,
    history: [],
  };
  save.currentLevel = level;
  void persist();
  const city = cityForLevel(level);
  renderer.setCity(city);
  renderer.reset();
  audio.playMusic(city.music);
  const flame = levelKind(level) === 'spike' ? ICONS.flame : '';
  $('#game-level').innerHTML = `${flame}<span>Level ${level}</span>`;
  $('#game-tip').textContent = TIPS[level] ?? (levelKind(level) === 'spike' ? 'Hard level! Bonus coins if you clear it.' : '');
  $('#combo-text').className = 'combo-text';
  renderHearts();
  renderTools();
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

function renderTools(): void {
  $('#game-coins span').textContent = String(save.coins);
  const hb = $('#hint-badge');
  hb.innerHTML = save.hints > 0 ? String(save.hints) : `${HINT_COST}${ICONS.coin}`;
  hb.classList.toggle('price', save.hints === 0);
  const ub = $('#undo-badge');
  ub.innerHTML = save.undos > 0 ? String(save.undos) : `${UNDO_COST}${ICONS.coin}`;
  ub.classList.toggle('price', save.undos === 0);
  const canUndo = !!play && !play.ended && play.history.length > 0;
  $('#tool-undo').classList.toggle('disabled', !canUndo);
  $('#tool-hint').classList.toggle('disabled', !play || play.ended);
}

function layoutBoard(): void {
  renderer.resize();
  const top = $('#combo-meter').getBoundingClientRect().bottom + 6;
  const tip = $('#game-tip');
  const tools = $('#game .tools').getBoundingClientRect().top;
  const bottom = (tip.textContent ? tip.getBoundingClientRect().top : tools) - 8;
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
  if (!blocker) releaseKite(kite);
  else mistake(kite, blocker);
}

function releaseKite(kite: Kite): void {
  if (!play) return;
  const now = performance.now();
  play.combo = play.lastRelease && now - play.lastRelease < COMBO_WINDOW_MS ? play.combo + 1 : 1;
  play.lastRelease = now;
  const coin = comboCoin(play.combo);
  play.comboBonus += coin;
  play.history.push({ type: 'release', kite, coin });
  play.board.remove(kite.id);
  if (renderer.hintId === kite.id) renderer.hintId = null;
  renderer.launch(kite, play.combo);
  audio.whoosh(play.combo);
  haptics.release();
  save.stats.kitesReleased++;
  save.stats.bestCombo = Math.max(save.stats.bestCombo, play.combo);
  if (play.combo >= 3) showCombo(play.combo);
  restartComboMeter();
  renderTools();
  if (play.board.isEmpty) void winLevel();
}

function mistake(kite: Kite, blocker: Kite): void {
  if (!play) return;
  renderer.bump(kite, blocker);
  play.hearts--;
  play.mistakes++;
  play.combo = 0;
  play.lastRelease = 0;
  play.history.push({ type: 'mistake' });
  stopComboMeter();
  audio.bump();
  audio.heartLost();
  haptics.mistake();
  renderHearts(play.hearts);
  renderTools();
  if (play.hearts <= 0) void loseLevel();
}

// Combo meter: a bar that drains over the combo window.
function restartComboMeter(): void {
  if (!play || play.combo < 2) {
    stopComboMeter();
    return;
  }
  const meter = $('#combo-meter');
  const fill = $('#combo-fill');
  meter.classList.add('on');
  fill.getAnimations().forEach((a) => a.cancel());
  fill.animate([{ transform: 'scaleX(1)' }, { transform: 'scaleX(0)' }], { duration: COMBO_WINDOW_MS, easing: 'linear', fill: 'forwards' }).onfinish = () =>
    meter.classList.remove('on');
}

function stopComboMeter(): void {
  $('#combo-meter').classList.remove('on');
}

function showCombo(n: number): void {
  const el = $('#combo-text');
  el.textContent = `Whoosh x${n}!`;
  el.className = 'combo-text';
  void el.offsetWidth; // restart the animation
  el.className = `combo-text show${n >= 6 ? ' hot' : ''}`;
  audio.combo(n);
}

function useHint(): void {
  if (!play || play.ended) return;
  if (renderer.hintId !== null && play.board.kites.has(renderer.hintId)) {
    toast('Tap the glowing kite!');
    return;
  }
  if (save.hints > 0) save.hints--;
  else if (save.coins >= HINT_COST) save.coins -= HINT_COST;
  else return toast(`A hint costs ${HINT_COST} coins. Finish levels to earn more!`);
  // Pick a kite that can fly now, preferring the one that frees the most others.
  const board = play.board;
  const free = board.freeKites();
  let best = free[0];
  let bestScore = -1;
  for (const f of free) {
    let opens = 0;
    for (const k of board.kites.values()) if (k.id !== f.id && board.blockerOf(k)?.id === f.id) opens++;
    if (opens > bestScore) {
      best = f;
      bestScore = opens;
    }
  }
  renderer.hintId = best ? best.id : null;
  audio.hint();
  haptics.tick();
  void persist();
  renderTools();
}

function useUndo(): void {
  if (!play || play.ended) return;
  const last = play.history[play.history.length - 1];
  if (!last) return toast('Nothing to undo yet.');
  if (save.undos > 0) save.undos--;
  else if (save.coins >= UNDO_COST) save.coins -= UNDO_COST;
  else return toast(`Undo costs ${UNDO_COST} coins. Finish levels to earn more!`);
  play.history.pop();
  if (last.type === 'release') {
    play.board.add(last.kite);
    play.comboBonus -= last.coin;
    save.stats.kitesReleased = Math.max(0, save.stats.kitesReleased - 1);
    renderer.popIn(last.kite);
  } else {
    play.hearts = Math.min(MAX_HEARTS, play.hearts + 1);
    play.mistakes = Math.max(0, play.mistakes - 1);
    renderHearts();
  }
  play.combo = 0;
  play.lastRelease = 0;
  stopComboMeter();
  audio.undo();
  haptics.tick();
  void persist();
  renderTools();
}

async function winLevel(): Promise<void> {
  if (!play) return;
  play.ended = true;
  const state = play;
  stopComboMeter();
  renderTools();

  const stars = starsFor(state.mistakes);
  const kind = levelKind(state.level);
  const firstClear = state.level >= save.unlockedLevel;
  const reward = coinsFor({ stars, kind, firstClear, comboBonus: state.comboBonus });
  const oldStars = save.stars[state.level] ?? 0;
  const oldTotalStars = totalStars();
  const oldCoins = save.coins;

  // Save first, so nothing is lost if the app closes during the celebration.
  save.stars[state.level] = Math.max(oldStars, stars);
  save.coins += reward.total;
  save.stats.levelsCompleted++;
  save.stats.threeStarStreak = stars === 3 ? save.stats.threeStarStreak + 1 : 0;
  save.stats.bestThreeStarStreak = Math.max(save.stats.bestThreeStarStreak, save.stats.threeStarStreak);
  save.unlockedLevel = Math.max(save.unlockedLevel, state.level + 1);
  save.currentLevel = Math.min(state.level + 1, MAX_LEVEL);
  void persist();

  await wait(450);
  if (play !== state) return;
  renderer.celebrate();
  audio.win();
  haptics.success();
  await wait(1000);
  if (play !== state) return;

  $('#complete-title').textContent = stars === 3 ? 'Perfect!' : 'Level complete!';
  $('#complete-text').textContent = '';
  const totalEl = $('#complete-total span');
  totalEl.textContent = String(oldTotalStars);
  const starBox = $('#complete-stars');
  starBox.innerHTML = [0, 1, 2].map((i) => `<div class="big-star" data-i="${i}">${ICONS.starEmpty}</div>`).join('');
  const lines: [string, number][] = [['Level cleared', reward.base]];
  if (reward.starBonus) lines.push([`${stars} stars`, reward.starBonus]);
  if (reward.hardBonus) lines.push(['Hard level', reward.hardBonus]);
  if (reward.comboBonus) lines.push(['Combos', reward.comboBonus]);
  if (!firstClear) lines[0][0] = 'Replay';
  $('#complete-rewards').innerHTML = lines.map(([label, v]) => `<div class="reward-line"><span>${label}</span><b>+${v}</b></div>`).join('');
  const coinEl = $('#complete-coins');
  coinEl.textContent = String(oldCoins);
  showOverlay('complete');

  // Stars pop in one by one; new stars fly into the total.
  let total = oldTotalStars;
  for (let i = 0; i < stars; i++) {
    await wait(260);
    if (overlay !== 'complete' || play !== state) return;
    const slot = starBox.querySelector<HTMLElement>(`[data-i="${i}"]`)!;
    slot.innerHTML = ICONS.star;
    slot.classList.add('pop');
    audio.star(i);
    if (i >= oldStars) {
      void flyIcon(ICONS.star, slot, $('#complete-total')).then(() => {
        total++;
        totalEl.textContent = String(total);
      });
    }
  }
  await wait(300);
  if (overlay !== 'complete') return;
  await countUp(coinEl, oldCoins, save.coins, 700, () => audio.coinTick());
}

async function loseLevel(): Promise<void> {
  if (!play) return;
  play.ended = true;
  const state = play;
  renderTools();
  void persist();
  await wait(700);
  if (play !== state) return;
  audio.fail();
  haptics.fail();
  const btn = $('#failed-heart');
  btn.classList.toggle('disabled', save.coins < EXTRA_HEART_COST);
  showOverlay('failed');
}

function buyExtraHeart(): void {
  if (!play || !play.ended || play.hearts > 0) return;
  if (save.coins < EXTRA_HEART_COST) return toast(`You need ${EXTRA_HEART_COST} coins. Retry is always free!`);
  save.coins -= EXTRA_HEART_COST;
  play.hearts = 1;
  play.ended = false;
  void persist();
  closeOverlays();
  renderHearts();
  renderTools();
  audio.hint();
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

// ---------- Settings ----------

function applySettings(): void {
  audio.setSound(save.settings.sound);
  audio.setMusic(save.settings.music);
  setHaptics(save.settings.haptics);
}

function renderSettings(): void {
  $('#set-sound').classList.toggle('on', save.settings.sound);
  $('#set-music').classList.toggle('on', save.settings.music);
  $('#set-haptics').classList.toggle('on', save.settings.haptics);
}

function toggleSetting(key: 'sound' | 'music' | 'haptics'): void {
  save.settings[key] = !save.settings[key];
  applySettings();
  renderSettings();
  void persist();
  if (key === 'haptics' && save.settings.haptics) haptics.tick();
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
    devLevel = playableLevel();
    showScreen('dev');
  } else if (versionTaps >= 4) {
    toast(`${7 - versionTaps} more taps for developer menu`);
  }
}

function renderDev(): void {
  devLevel = Math.min(Math.max(1, devLevel), MAX_LEVEL);
  $('#dev-level').textContent = String(devLevel);
  $('#dev-coins').textContent = String(save.coins);
  $('#dev-hints').textContent = String(save.hints);
  $('#dev-undos').textContent = String(save.undos);
  $('#dev-day').textContent = String(save.dayOffset);
}

// ---------- Wiring ----------

function wire(): void {
  const on = (id: string, fn: () => void) =>
    $(id).addEventListener('click', () => {
      if (!id.startsWith('#tool')) audio.click();
      fn();
    });

  on('#map-play', () => startLevel(playableLevel()));
  on('#map-settings', () => showScreen('settings'));
  on('#map-version', onVersionTap);
  on('#settings-back', () => showScreen('map'));
  on('#settings-version', onVersionTap);
  on('#set-sound', () => toggleSetting('sound'));
  on('#set-music', () => toggleSetting('music'));
  on('#set-haptics', () => toggleSetting('haptics'));

  on('#game-pause', () => {
    if (play && !play.ended) showOverlay('pause');
  });
  on('#tool-hint', useHint);
  on('#tool-undo', useUndo);
  on('#pause-resume', closeOverlays);
  on('#pause-restart', () => play && startLevel(play.level));
  on('#pause-map', () => showScreen('map'));
  on('#complete-next', () => play && startLevel(Math.min(play.level + 1, MAX_LEVEL)));
  on('#complete-map', () => showScreen('map'));
  on('#failed-heart', buyExtraHeart);
  on('#failed-retry', () => play && startLevel(play.level));
  on('#failed-map', () => showScreen('map'));
  on('#gift-ok', () => {
    save.giftShown = true;
    void persist();
    closeOverlays();
    showMap();
  });

  on('#dev-back', () => showScreen('map'));
  const step = (d: number) => () => {
    devLevel += d;
    renderDev();
  };
  on('#dev-minus10', step(-10));
  on('#dev-minus', step(-1));
  on('#dev-plus', step(1));
  on('#dev-plus10', step(10));
  on('#dev-go', () => {
    save.unlockedLevel = Math.max(save.unlockedLevel, devLevel);
    startLevel(devLevel);
  });
  on('#dev-unlock', () => {
    save.unlockedLevel = Math.max(save.unlockedLevel, devLevel);
    save.currentLevel = devLevel;
    void persist();
    toast(`Levels up to ${devLevel} unlocked`);
  });
  on('#dev-add-coins', () => {
    save.coins += 500;
    void persist();
    renderDev();
  });
  on('#dev-add-tools', () => {
    save.hints += 5;
    save.undos += 5;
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
    applySettings();
    play = null;
    toast('Progress reset');
    showScreen('map');
    showOverlay('gift');
  });

  canvas.addEventListener('pointerdown', (e) => onTap(e.clientX, e.clientY));
  // Sound may only start after the first tap.
  window.addEventListener('pointerdown', () => audio.unlock(), { capture: true });
  window.addEventListener('resize', () => {
    if (screen === 'game') layoutBoard();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) audio.suspend();
    else audio.resume();
  });

  if (Capacitor.isNativePlatform()) {
    void CapApp.addListener('backButton', () => {
      if (overlay === 'pause' || overlay === 'gift') return closeOverlays();
      if (overlay) return showScreen('map');
      if (screen === 'game') {
        if (play && !play.ended) showOverlay('pause');
        return;
      }
      if (screen === 'map') return void CapApp.exitApp();
      showScreen('map');
    });
    // Pause the game and the music when the app goes to the background.
    void CapApp.addListener('pause', () => {
      audio.suspend();
      if (screen === 'game' && play && !play.ended && !overlay) showOverlay('pause');
    });
    void CapApp.addListener('resume', () => audio.resume());
  }
}

async function boot(): Promise<void> {
  await loadSave();
  applySettings();
  buildDom();
  wire();
  showScreen('map');
  if (!save.giftShown) showOverlay('gift');
}

void boot();
