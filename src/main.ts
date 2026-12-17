import './style.css';
import './theme.css';
import { App as CapApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { ads } from './ads';
import { audio } from './audio';
import { IS_TEST_BUILD, PRIVACY_POLICY_URL, VERSION_LABEL } from './build-info';
import { cityForLevel } from './cities';
import { Board, playableKites, type BlockInfo, type Dir, type Kite, type LevelData } from './game/board';
import { generateDailyChallenge, type Mechanic } from './game/generator';
import { Renderer } from './game/render';
import { COMBO_WINDOW_MS, EXTRA_HEART_COST, HINT_COST, UNDO_COST, coinsFor, comboCoin, starsFor } from './game/rewards';
import { haptics, setHaptics } from './haptics';
import { initPerf, isLite, noteFrame, setLite } from './perf';
import { getLevel, levelKind, MAX_LEVEL } from './levels';
import type { Achievement } from './meta/achievements';
import { SKIES, SKINS, SKIN_BY_ID, SKY_BY_ID, trophyFor } from './meta/catalog';
import {
  CHALLENGE_REWARD,
  STREAK_MILESTONES,
  STREAK_SAVER_COST,
  calendarClaimable,
  canSaveStreak,
  challengeDone,
  challengePlayable,
  challengeUnlocked,
  claimCalendar,
  playedToday,
  recordChallenge,
  resetBrokenStreak,
  useStreakSaver,
  visibleStreak,
} from './meta/daily';
import { interstitialAllowed, noteLevelCompleted, recordInterstitial, recordRewarded, rewardedLeftToday, REWARDED_DAILY_CAP } from './meta/adRules';
import { LEVELS_PER_LEVEL_CHEST, STARS_PER_STAR_CHEST, afterWin, grantCityChests, type WinOutcome } from './meta/progress';
import { cancelReminders, requestNotificationPermission, scheduleReminders } from './notifications';
import { loadSave, persist, resetSave, save, totalStars, START_GIFT } from './save';
import { formatDay } from './meta/days';
import { today } from './today';
import { addBonusChest, chestButtonsReady, chestNext, closeChests, onChestRevealed, revealedChest, skipChestAnimation, startChests, tapChest } from './ui/chest';
import { $, ICONS, countUp, flyIcon, fmt, toast, wait } from './ui/dom';
import { renderMap } from './ui/map';
import { renderAlbum, renderCalendar, renderDaily, renderProfile, renderShop } from './ui/meta';
import { pendingTutorial, showTutorial, stopTutorial } from './ui/tutorial';
import { renderEvent } from './ui/event';
import { EVENT_LEVELS, EVENT_UNLOCK_LEVEL, FESTIVALS, activeEvent, eventLevel, eventProgress, nextEvent, recordEventWin, type ActiveEvent } from './meta/events';

// ---------- Screens ----------

type ScreenName = 'map' | 'game' | 'settings' | 'dev' | 'album' | 'shop' | 'profile' | 'daily' | 'event';
let screen: ScreenName = 'map';

const SUB_SCREENS: [ScreenName, string][] = [
  ['album', 'Album'],
  ['shop', 'Shop'],
  ['profile', 'Profile'],
  ['daily', 'Daily challenge'],
  ['event', 'Festival'],
];

function subScreen(id: ScreenName, title: string): string {
  return `<section id="${id}" class="screen sky-bg sub">
      <div class="map-header">
        <button class="icon-btn" data-back aria-label="Back">${ICONS.back}</button>
        <div class="screen-title">${title}</div>
        <div class="pill small coins-pill">${ICONS.coin}<span>0</span></div>
      </div>
      <div class="scroll-body" id="${id}-body"></div>
    </section>`;
}

function buildDom(): void {
  $('#app').innerHTML = `
    <section id="map" class="screen">
      <div class="map-scroll" id="map-scroll"></div>
      <div class="map-top">
        <button class="pill" id="map-streak">${ICONS.flame}<span>0</span></button>
        <div class="pill" id="map-stars">${ICONS.star}<span>0</span></div>
        <div class="pill" id="map-coins">${ICONS.coin}<span>0</span></div>
        <div class="spacer"></div>
        <button class="icon-btn" id="map-settings" aria-label="Settings">${ICONS.gear}</button>
      </div>
      <div class="side left">
        <button class="side-btn" id="map-calendar">${ICONS.calendar}<span>Rewards</span><i class="dot"></i></button>
        <button class="side-btn" id="map-daily">${ICONS.trophy}<span>Daily</span><i class="dot"></i></button>
        <button class="side-btn festival" id="map-event">${ICONS.festival}<span>Festival</span><i class="dot"></i></button>
        <button class="side-btn" id="map-chests">${ICONS.chest}<span>Chests</span><b class="count"></b></button>
      </div>
      <div class="side right">
        <button class="side-btn" id="map-album">${ICONS.album}<span>Album</span></button>
        <button class="side-btn" id="map-shop">${ICONS.shop}<span>Shop</span></button>
        <button class="side-btn" id="map-profile">${ICONS.profile}<span>Profile</span></button>
      </div>
      <div class="map-bottom">
        <div class="chest-bar" id="map-chestbar">${ICONS.chest}<div class="segments"></div><span></span></div>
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

    ${SUB_SCREENS.map(([id, title]) => subScreen(id, title)).join('')}

    <section id="settings" class="screen sky-bg sub">
      <div class="map-header">
        <button class="icon-btn" data-back aria-label="Back">${ICONS.back}</button>
        <div class="screen-title">Settings</div>
        <div style="width:48px"></div>
      </div>
      <div class="scroll-body">
        <div class="panel">
          <div class="line"><span>Sound effects</span><button class="switch" id="set-sound"></button></div>
          <div class="line"><span>Music</span><button class="switch" id="set-music"></button></div>
          <div class="line"><span>Vibration</span><button class="switch" id="set-haptics"></button></div>
          <div class="line"><span>Daily reminder<br><small class="muted">At most 1 a day, never at night</small></span><button class="switch" id="set-notify"></button></div>
        </div>
        <div class="panel">
          <h3>Privacy</h3>
          <div class="line"><span>Privacy options<br><small class="muted">Change your ad choices</small></span><button class="btn small secondary" id="set-privacy">Open</button></div>
          <div class="line"><span>Privacy policy</span><a class="btn small secondary" href="${PRIVACY_POLICY_URL}">Read</a></div>
        </div>
        <div class="panel">
          <h3>About</h3>
          <div class="line version-tap" id="settings-version"><span>Version</span><span class="muted">${VERSION_LABEL}</span></div>
        </div>
      </div>
    </section>

    <section id="dev" class="screen sky-bg sub">
      <div class="map-header">
        <button class="icon-btn" data-back aria-label="Back">${ICONS.back}</button>
        <div class="screen-title">Developer</div>
        <div style="width:48px"></div>
      </div>
      <div class="scroll-body">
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
          <div class="line"><span>Coins: <b id="dev-coins">0</b></span><button class="btn secondary" id="dev-add-coins">+5,000</button></div>
          <div class="line"><span>Hints <b id="dev-hints">0</b> · Undos <b id="dev-undos">0</b></span><button class="btn secondary" id="dev-add-tools">+5 each</button></div>
          <div class="line"><span>Chests waiting: <b id="dev-chests">0</b></span><button class="btn secondary" id="dev-add-chests">+3</button></div>
          <div class="line"><span>Rewarded ads today: <b id="dev-ads">0</b></span></div>
          <div class="line"><span>Day offset: <b id="dev-day">0</b></span><button class="btn secondary" id="dev-new-day">New day</button></div>
          <div class="line"><span>Festival: <b id="dev-event">By date</b></span><button class="btn secondary" id="dev-event-next">Change</button></div>
          <button class="btn secondary" id="dev-event-reset">Restart festival progress</button>
          <div class="line"><span>Glass blur: <b id="dev-blur">On</b></span><button class="btn secondary" id="dev-blur-toggle">Switch</button></div>
          <button class="btn secondary" id="dev-tutorials">Show tutorials again</button>
          <button class="btn danger" id="dev-reset">Reset all progress</button>
          <div class="muted">This menu exists only in test builds.</div>
        </div>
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
        <div class="big-stars" id="complete-stars"></div>
        <div class="earned" id="complete-earned">${ICONS.coin}<span class="earned-num">+<span id="complete-coins">0</span></span><b class="x2" id="complete-x2">×2</b></div>
        <div class="earn-chips" id="complete-rewards"></div>
        <div class="goal-chips" id="complete-goals">
          <div class="goal-chip" id="complete-goal-stars">${ICONS.star}<div class="goal-bar"><i></i></div><span></span></div>
          <div class="goal-chip lv" id="complete-goal-chest">${ICONS.chest}<div class="goal-bar"><i></i></div><span></span></div>
        </div>
        <p id="complete-text"></p>
        <button class="btn green" id="complete-chest">${ICONS.chest}<span>Open chest</span></button>
        <button class="btn ad-btn" id="complete-ad">${ICONS.play}<span>Watch an ad: more coins</span></button>
        <button class="btn big green" id="complete-next">Next level</button>
        <button class="btn secondary" id="complete-map">Map</button>
      </div>
    </div>

    <div class="overlay" id="ov-failed">
      <div class="card">
        <h2>Out of hearts</h2>
        <p>The kites got tangled. Retrying is always free!</p>
        <button class="btn big ad-btn" id="failed-ad">${ICONS.play}<span>Watch an ad: +1 heart</span></button>
        <button class="btn big green" id="failed-heart">${ICONS.heart}<span>Extra heart</span><span class="price">${fmt(EXTRA_HEART_COST)}${ICONS.coin}</span></button>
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
          <div>${ICONS.coin}<b>${fmt(START_GIFT.coins)}</b> coins</div>
          <div>${ICONS.bulb}<b>${START_GIFT.hints}</b> hints</div>
          <div class="undo-icon">${ICONS.undo}<b>${START_GIFT.undos}</b> undos</div>
        </div>
        <button class="btn big green" id="gift-ok">Thank you!</button>
      </div>
    </div>

    <div class="overlay" id="ov-tutorial">
      <div class="card">
        <div class="new-tag">New kite!</div>
        <h2 id="tut-title"></h2>
        <canvas id="tut-canvas"></canvas>
        <p id="tut-text"></p>
        <button class="btn big green" id="tut-ok">Got it!</button>
      </div>
    </div>

    <div class="overlay" id="ov-chest">
      <div class="chest-stage">
        <div class="chest-title" id="chest-title"></div>
        <button class="chest-box" id="chest-box" aria-label="Open chest"></button>
        <div class="chest-hint" id="chest-hint"></div>
        <div class="chest-cards" id="chest-cards"></div>
        <div class="chest-coins" id="chest-coins"></div>
        <div class="chest-pity" id="chest-pity"></div>
        <button class="btn ad-btn" id="chest-ad">${ICONS.play}<span>Watch an ad to open a second chest of the same type</span></button>
        <button class="btn big green" id="chest-next">Great!</button>
      </div>
    </div>

    <div class="overlay" id="ov-calendar">
      <div class="card wide">
        <h2>Daily rewards</h2>
        <p>Come back every day for a new reward. Day 7 is an Epic kite chest!</p>
        <div class="cal-grid" id="cal-grid"></div>
        <button class="btn big green" id="cal-claim">Claim</button>
        <button class="btn secondary" id="cal-close">Close</button>
      </div>
    </div>

    <div class="overlay" id="ov-streak">
      <div class="card">
        <div class="gift-icon">${ICONS.flame}</div>
        <h2>Your flame flickered</h2>
        <p id="streak-text"></p>
        <button class="btn big green" id="streak-save">${ICONS.flame}<span>Keep my streak</span><span class="price">${fmt(STREAK_SAVER_COST)}${ICONS.coin}</span></button>
        <button class="btn ad-btn" id="streak-ad">${ICONS.play}<span>Watch an ad to keep my streak</span></button>
        <button class="btn secondary" id="streak-fresh">Start a new streak</button>
      </div>
    </div>

    <div class="overlay" id="ov-confirm">
      <div class="card">
        <div class="confirm-art" id="confirm-art"></div>
        <h2 id="confirm-title"></h2>
        <p id="confirm-text"></p>
        <button class="btn big green" id="confirm-yes"></button>
        <button class="btn secondary" id="confirm-no">Cancel</button>
      </div>
    </div>

    <div class="overlay" id="ov-hint">
      <div class="card">
        <div class="gift-icon">${ICONS.bulb}</div>
        <h2>Out of hints</h2>
        <p>A hint makes a kite glow that can safely fly right now.</p>
        <button class="btn big ad-btn" id="hint-ad">${ICONS.play}<span>Watch an ad: get 1 free hint</span></button>
        <button class="btn big green" id="hint-coins"><span>Use a hint</span><span class="price">${fmt(HINT_COST)}${ICONS.coin}</span></button>
        <button class="btn secondary" id="hint-cancel">Not now</button>
      </div>
    </div>

    <div class="overlay" id="ov-notify">
      <div class="card">
        <div class="gift-icon">${ICONS.bell}</div>
        <h2>A friendly reminder?</h2>
        <p>We can send you one short reminder a day when your daily puzzle is ready or your streak needs you. Never at night, and you can turn it off any time in Settings.</p>
        <button class="btn big green" id="notify-yes">Yes, remind me</button>
        <button class="btn secondary" id="notify-no">No, thanks</button>
      </div>
    </div>

    <div class="toast" id="toast"></div>
  `;
}

function showScreen(name: ScreenName): void {
  screen = name;
  document.querySelectorAll('.screen').forEach((el) => el.classList.toggle('active', el.id === name));
  closeOverlays();
  document.querySelectorAll('.coins-pill span').forEach((el) => (el.textContent = fmt(save.coins)));
  if (name === 'map') showMap();
  if (name === 'dev') renderDev();
  if (name === 'settings') renderSettings();
  if (name === 'album') renderAlbumScreen();
  if (name === 'shop') renderShopScreen();
  if (name === 'profile') renderProfile($('#profile-body'));
  if (name === 'daily') renderDailyScreen();
  if (name === 'event') renderEventScreen();
  if (name !== 'game' && name !== 'map') $(`#${name} .scroll-body`).scrollTop = 0;
  setLoop(name === 'game');
  updateBanner();
}

function refreshCoins(): void {
  document.querySelectorAll('.coins-pill span').forEach((el) => (el.textContent = fmt(save.coins)));
}

type OverlayName = 'pause' | 'complete' | 'failed' | 'gift' | 'tutorial' | 'chest' | 'calendar' | 'streak' | 'notify' | 'hint' | 'confirm';
let overlay: OverlayName | null = null;

function showOverlay(name: OverlayName): void {
  closeOverlays();
  overlay = name;
  $(`#ov-${name}`).classList.add('active');
  updateBanner();
  renderAdButtons();
}

function closeOverlays(): void {
  if (overlay === 'tutorial') stopTutorial();
  overlay = null;
  document.querySelectorAll('.overlay').forEach((el) => el.classList.remove('active'));
  updateBanner();
}

// ---------- Ads ----------

/** Banner only on the map and shop screens, and never under a popup. */
function updateBanner(): void {
  ads.setBanner((screen === 'map' || screen === 'shop') && !overlay);
}

function canOfferAd(): boolean {
  return ads.rewardedAvailable && rewardedLeftToday(save, today()) > 0;
}

/** Show a rewarded ad. True only when the reward was earned. */
async function watchAd(): Promise<boolean> {
  if (!canOfferAd()) {
    toast('No ad available right now. Please try again later.');
    renderAdButtons();
    return false;
  }
  recordRewarded(save, today());
  void persist();
  audio.suspend();
  const ok = await ads.showRewarded();
  audio.resume();
  if (!ok) toast('The ad did not finish, so there is no reward this time.');
  renderAdButtons();
  return ok;
}

let doubleAmount = 0;
/** Coins shown as the big number on the level-complete card. */
let completeEarned = 0;
let watchedRewardedHere = false;

/** Show or hide each "watch an ad" button depending on where the player is. */
function renderAdButtons(): void {
  const can = canOfferAd();
  const show = (id: string, on: boolean) => ($(id).style.display = on ? '' : 'none');
  show('#hint-ad', can);
  show('#failed-ad', can && !!play && !play.adHeartUsed);
  show('#complete-ad', can && doubleAmount > 0);
  const chest = revealedChest();
  show('#chest-ad', can && !!chest && !chest.bonus);
  show('#streak-ad', can);
  if (doubleAmount > 0) $('#complete-ad span').textContent = `Watch an ad: +${fmt(doubleAmount)} more coins`;
}

// Messages shown one after another (achievements, milestones).
const toastQueue: string[] = [];
let toasting = false;
async function queueToast(text: string): Promise<void> {
  toastQueue.push(text);
  if (toasting) return;
  toasting = true;
  while (toastQueue.length) {
    toast(toastQueue.shift()!);
    await wait(2300);
  }
  toasting = false;
}

function announceAchievements(list: Achievement[]): void {
  for (const a of list) void queueToast(`Achievement: ${a.name}${a.name.endsWith('!') ? '' : '!'} +${fmt(a.reward)} coins`);
}

// ---------- Map ----------

function playableLevel(): number {
  return Math.min(save.currentLevel, save.unlockedLevel, MAX_LEVEL);
}

function renderChestBar(el: HTMLElement, filled: number, earned = false): void {
  const segs = el.querySelector('.segments')!;
  segs.innerHTML = Array.from({ length: LEVELS_PER_LEVEL_CHEST }, (_, i) => `<i class="${i < filled ? 'on' : ''}"></i>`).join('');
  el.querySelector('span')!.textContent = earned ? 'Chest!' : `${filled}/${LEVELS_PER_LEVEL_CHEST}`;
}

function showMap(): void {
  renderMap({ onLevel: (n) => startLevel(n) });
  const t = today();
  $('#map-coins span').textContent = fmt(save.coins);
  $('#map-stars span').textContent = String(totalStars());
  const streak = visibleStreak(save, t);
  $('#map-streak span').textContent = String(streak);
  $('#map-streak').classList.toggle('dim', !playedToday(save, t));
  $('#map-calendar').classList.toggle('has-dot', calendarClaimable(save, t));
  $('#map-daily').classList.toggle('has-dot', challengeUnlocked(save) && !challengeDone(save, t));
  $('#map-daily').classList.toggle('locked', !challengeUnlocked(save));
  // Festival button: only while a festival is on.
  const ev = currentEvent();
  const evBtn = $('#map-event');
  evBtn.style.display = ev ? '' : 'none';
  evBtn.classList.toggle('has-dot', !!ev && save.unlockedLevel >= EVENT_UNLOCK_LEVEL && eventProgress(save, ev.id).done < EVENT_LEVELS);
  const chests = $('#map-chests');
  chests.classList.toggle('has-count', save.chests.length > 0);
  chests.querySelector('.count')!.textContent = String(save.chests.length);
  renderChestBar($('#map-chestbar'), save.chestBar);
  const n = playableLevel();
  const flame = levelKind(n) === 'spike' ? ICONS.flame : '';
  $('#map-play').innerHTML = `${flame}<span>Play level ${n}</span>`;
  audio.playMusic(cityForLevel(n).music);
  // Popups that belong on the map (one at a time).
  if (!overlay) void wait(250).then(mapPopups);
}

let calendarShownDay = -1;
let streakAskedDay = -1;

/** Show the next popup the map should show, if any: gift, streak saver, daily rewards, reminder question. */
function mapPopups(): void {
  if (screen !== 'map' || overlay) return;
  const t = today();
  if (!save.giftShown) return showOverlay('gift');
  if (save.streak.lastDay < t - 1 && save.streak.count > 0) {
    if (canSaveStreak(save, t)) {
      if (streakAskedDay !== t) {
        streakAskedDay = t;
        $('#streak-text').textContent = `You missed a day, and that's okay! Your ${save.streak.count}-day streak can be restored once a week.`;
        $('#streak-save').classList.toggle('disabled', save.coins < STREAK_SAVER_COST);
        return showOverlay('streak');
      }
    } else {
      resetBrokenStreak(save, t);
      void persist();
    }
  }
  if (calendarClaimable(save, t) && calendarShownDay !== t) {
    calendarShownDay = t;
    return openCalendar();
  }
  if (!save.notify.asked && !notifyLater && save.unlockedLevel >= 4) return showOverlay('notify');
}

/** The reminder question was closed without an answer: ask again on a later start, not now. */
let notifyLater = false;

function openCalendar(): void {
  const claimable = renderCalendar($('#cal-grid'));
  $('#cal-claim').style.display = claimable ? '' : 'none';
  $('#cal-close').textContent = claimable ? 'Later' : 'Come back tomorrow';
  showOverlay('calendar');
}

function claimToday(): void {
  const reward = claimCalendar(save, today());
  if (!reward) return closeOverlays();
  void persist();
  audio.win();
  haptics.success();
  renderCalendar($('#cal-grid'));
  void queueToast(`Today's reward: ${reward.label}!`);
  closeOverlays();
  if (reward.chest) openChests('map');
  else showMap();
}

// ---------- Chests ----------

let chestReturn: 'map' | 'complete' | 'album' = 'map';

function openChests(from: 'map' | 'complete' | 'album'): void {
  chestReturn = from;
  const started = startChests((found) => {
    announceAchievements(found);
    closeOverlays();
    refreshCoins();
    if (chestReturn === 'complete') {
      $('#complete-chest').style.display = 'none';
      showOverlay('complete');
    } else if (chestReturn === 'album') {
      renderAlbumScreen();
    } else {
      showMap();
    }
  });
  if (started) showOverlay('chest');
}

// ---------- Album, shop ----------

function renderAlbumScreen(): void {
  refreshCoins();
  renderAlbum($('#album-body'), {
    openChests: () => openChests('album'),
    changed: (found) => {
      audio.win();
      void queueToast('Set complete! A new kite skin is waiting in the Shop.');
      announceAchievements(found);
      renderAlbumScreen();
    },
  });
}

function applyLook(): void {
  renderer.setLook(SKIN_BY_ID.get(save.skin) ?? SKINS[0], SKY_BY_ID.get(save.sky) ?? SKIES[0]);
}

function renderShopScreen(): void {
  refreshCoins();
  renderShop($('#shop-body'), {
    equipped: () => {
      applyLook();
      refreshCoins();
    },
    changed: (msg, found) => {
      toast(msg);
      announceAchievements(found);
      refreshCoins();
    },
    confirmBuy: (item, art, buy) => {
      const artBox = $('#confirm-art');
      artBox.innerHTML = '';
      artBox.appendChild(art);
      $('#confirm-title').textContent = `Buy ${item.name}?`;
      $('#confirm-text').textContent = `This ${item.kind} costs ${fmt(item.price)} coins. You have ${fmt(save.coins)}, so you'll have ${fmt(save.coins - item.price)} left.`;
      $('#confirm-yes').innerHTML = `<span>Buy</span><span class="price">${fmt(item.price)}${ICONS.coin}</span>`;
      confirmYes = buy;
      showOverlay('confirm');
    },
  });
}

/** What "Yes" does on the confirmation popup (set just before it opens). */
let confirmYes: (() => void) | null = null;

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
  80: 'Tap a spinner to turn it. Double-tap to let it fly!',
  100: 'Firecracker kites set off the kites next to them!',
};

type Action = { type: 'release'; kites: Kite[]; coin: number } | { type: 'mistake' };

interface PlayState {
  mode: 'level' | 'daily' | 'event';
  /** Level number, or the festival level index (0-based) in festival mode. */
  level: number;
  data: LevelData;
  /** The festival being played (festival mode only). */
  event: ActiveEvent | null;
  day: number;
  board: Board;
  totalKites: number;
  hearts: number;
  mistakes: number;
  ended: boolean;
  combo: number;
  lastRelease: number;
  comboBonus: number;
  history: Action[];
  /** The free ad heart was already used in this attempt. */
  adHeartUsed: boolean;
  /** A tutorial was shown during this level (no interstitial after it). */
  hadTutorial: boolean;
}

let play: PlayState | null = null;

function begin(data: LevelData, mode: PlayState['mode'], level: number, event: ActiveEvent | null = null): void {
  const board = Board.fromLevel(data);
  lastSpinTap = null;
  play = {
    mode,
    level,
    data,
    event,
    day: today(),
    board,
    totalKites: board.kites.size,
    hearts: MAX_HEARTS,
    mistakes: 0,
    ended: false,
    combo: 0,
    lastRelease: 0,
    comboBonus: 0,
    history: [],
    adHeartUsed: false,
    hadTutorial: false,
  };
  const city = event ? event.festival.city : cityForLevel(mode === 'daily' ? playableLevel() : level);
  renderer.setCity(city);
  applyLook();
  if (event) renderer.setLook(SKIN_BY_ID.get(save.skin) ?? SKINS[0], SKY_BY_ID.get(event.festival.sky) ?? SKIES[0]);
  renderer.setDecor(event ? event.festival.decor : null);
  renderer.reset();
  audio.playMusic(city.music);
  if (event) {
    $('#game-level').innerHTML = `${ICONS.festival}<span>Festival ${level + 1}/${EVENT_LEVELS}</span>`;
    $('#game-tip').textContent = level === 0 ? event.festival.blurb : '';
  } else if (mode === 'daily') {
    $('#game-level').innerHTML = `${ICONS.trophy}<span>Daily</span>`;
    $('#game-tip').textContent = '';
  } else {
    const flame = levelKind(level) === 'spike' ? ICONS.flame : '';
    $('#game-level').innerHTML = `${flame}<span>Level ${level}</span>`;
    $('#game-tip').textContent = TIPS[level] ?? (levelKind(level) === 'spike' ? 'Hard level! Bonus coins if you clear it.' : '');
  }
  $('#combo-text').className = 'combo-text';
  renderHearts();
  renderTools();
  showScreen('game');
  layoutBoard();
  const tut = pendingTutorial(data);
  if (tut) openTutorial(tut);
}

function startLevel(level: number): void {
  save.currentLevel = level;
  void persist();
  begin(getLevel(level), 'level', level);
}

/** The day picked on the daily challenge screen (today, or one of the 6 days before). */
let dailyDay = 0;

function renderDailyScreen(): void {
  if (!challengePlayable(dailyDay, today())) dailyDay = today();
  renderDaily(
    $('#daily-body'),
    dailyDay,
    (day) => {
      dailyDay = day;
      renderDailyScreen();
    },
    startDaily,
  );
}

function startDaily(day: number): void {
  dailyDay = day;
  begin(generateDailyChallenge(day), 'daily', 0);
  play!.day = day;
  const t = today();
  if (day !== t) $('#game-level').innerHTML = `${ICONS.trophy}<span>Daily · ${formatDay(day).replace(/(\w{3})\w*$/, '$1')}</span>`;
}

/** The festival running today (or the one previewed from the developer menu). */
function currentEvent(): ActiveEvent | null {
  return activeEvent(today(), IS_TEST_BUILD ? save.devEvent : '');
}

function startEvent(i: number): void {
  const ev = currentEvent();
  if (!ev) return showScreen('map');
  begin(eventLevel(ev, i), 'event', i, ev);
}

function renderEventScreen(): void {
  const t = today();
  renderEvent($('#event-body'), currentEvent(), t, nextEvent(t), startEvent);
}

let tutorialShown: Mechanic | null = null;

function openTutorial(m: Mechanic): void {
  tutorialShown = m;
  if (play) play.hadTutorial = true;
  showOverlay('tutorial');
  showTutorial(m);
}

function closeTutorial(): void {
  if (tutorialShown && !save.tutorials.includes(tutorialShown)) save.tutorials.push(tutorialShown);
  tutorialShown = null;
  void persist();
  closeOverlays();
  // A level may use two new kite types at once.
  if (play) {
    const next = pendingTutorial(play.data);
    if (next) openTutorial(next);
  }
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
  $('#game-coins span').textContent = fmt(save.coins);
  const hb = $('#hint-badge');
  hb.innerHTML = save.hints > 0 ? String(save.hints) : `${fmt(HINT_COST)}${ICONS.coin}`;
  hb.classList.toggle('price', save.hints === 0);
  const ub = $('#undo-badge');
  ub.innerHTML = save.undos > 0 ? String(save.undos) : `${fmt(UNDO_COST)}${ICONS.coin}`;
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

/** Two taps on the same spinner within this time count as a double-tap. */
const DOUBLE_TAP_MS = 320;
let lastSpinTap: { id: number; time: number; before: Dir } | null = null;

function onTap(x: number, y: number): void {
  if (!play || play.ended || overlay || screen !== 'game') return;
  const cell = renderer.cellAt(x, y, play.board);
  if (!cell) return;
  const kite = play.board.at(cell.r, cell.c);
  if (!kite) return;
  if (kite.spin) {
    const now = performance.now();
    const last = lastSpinTap;
    if (!last || last.id !== kite.id || now - last.time > DOUBLE_TAP_MS) {
      // Single tap: turn a quarter turn clockwise (free).
      lastSpinTap = { id: kite.id, time: now, before: kite.dir };
      play.board.rotate(kite);
      renderer.turn(kite);
      audio.click();
      haptics.tick();
      return;
    }
    // Double-tap: undo the turn from the first tap and fly the way it was pointing.
    lastSpinTap = null;
    kite.dir = last.before;
  }
  const block = play.board.blockerOf(kite);
  if (!block) releaseKite(kite);
  else mistake(kite, block);
}

function releaseKite(kite: Kite): void {
  if (!play) return;
  const board = play.board;
  const now = performance.now();
  play.combo = play.lastRelease && now - play.lastRelease < COMBO_WINDOW_MS ? play.combo + 1 : 1;
  play.lastRelease = now;
  const coin = comboCoin(play.combo);
  play.comboBonus += coin;
  const group = board.release(kite);
  play.history.push({ type: 'release', kites: group, coin });
  if (group.some((k) => k.id === renderer.hintId)) renderer.hintId = null;
  renderer.launch(group, board, play.combo);
  const fireworks = group.filter((k) => k.fire);
  for (const f of fireworks) renderer.boom(f);
  if (fireworks.length) {
    audio.firecracker();
    const extra = group.length - (kite.tie !== null ? 2 : 1);
    if (extra > 0) toast(`Boom! ${group.length} kites flew at once!`);
  }
  // Padlocks whose key just flew away open with a little burst.
  const keys = new Set(group.map((k) => k.key).filter((k): k is number => k !== null));
  let unlocked = false;
  for (const k of board.kites.values()) {
    if (k.lock !== null && keys.has(k.lock) && !board.keyHolder(k.lock)) {
      renderer.unlock(k);
      unlocked = true;
    }
  }
  audio.whoosh(play.combo);
  if (unlocked) audio.star(2);
  if (fireworks.length) haptics.mistake();
  else haptics.release();
  save.stats.kitesReleased += group.length;
  save.stats.bestCombo = Math.max(save.stats.bestCombo, play.combo);
  if (play.combo >= 3) showCombo(play.combo);
  restartComboMeter();
  renderTools();
  if (board.isEmpty) void winLevel();
}

function mistake(kite: Kite, block: BlockInfo): void {
  if (!play) return;
  renderer.bump(play.board.group(kite), block.kite);
  play.hearts--;
  play.mistakes++;
  play.combo = 0;
  play.lastRelease = 0;
  play.history.push({ type: 'mistake' });
  stopComboMeter();
  audio.bump();
  audio.heartLost();
  haptics.mistake();
  if (block.reason === 'lock') toast('Locked! First release the kite with the matching key.');
  else if (block.reason === 'loop') toast('The wind would blow this kite round in circles!');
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
  else {
    // Out of free hints: let the player choose coins or a rewarded ad.
    if (!canOfferAd() && save.coins < HINT_COST) return toast(`A hint costs ${fmt(HINT_COST)} coins. Finish levels to earn more!`);
    $('#hint-coins').classList.toggle('disabled', save.coins < HINT_COST);
    showOverlay('hint');
    return;
  }
  giveHint();
}

function buyHintWithCoins(): void {
  if (save.coins < HINT_COST) return toast(`A hint costs ${fmt(HINT_COST)} coins. Finish levels to earn more!`);
  save.coins -= HINT_COST;
  closeOverlays();
  giveHint();
}

async function hintFromAd(): Promise<void> {
  if (!(await watchAd())) return;
  closeOverlays();
  giveHint();
}

function giveHint(): void {
  if (!play || play.ended) return;
  save.stats.hintsUsed++;
  // Pick a kite that can fly now, preferring the one that frees the most others.
  const board = play.board;
  // Spinners count if turning them would let them fly.
  const free = playableKites(board);
  let best = free[0];
  let bestScore = -1;
  for (const f of free) {
    const ids = new Set(board.group(f).map((k) => k.id));
    let opens = 0;
    for (const k of board.kites.values()) {
      const b = ids.has(k.id) ? null : board.blockerOf(k);
      if (b?.kite && ids.has(b.kite.id)) opens++;
    }
    // A kite that can fly without turning is easier to understand.
    const score = opens + (board.canFly(f) ? 0.5 : 0);
    if (score > bestScore) {
      best = f;
      bestScore = score;
    }
  }
  renderer.hintId = best ? best.id : null;
  if (best?.spin) {
    const dir = board.canFly(best) ? best.dir : board.flyableDir(best);
    toast(`Turn this spinner to point ${dir}, then double-tap it.`);
  }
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
  else return toast(`Undo costs ${fmt(UNDO_COST)} coins. Finish levels to earn more!`);
  save.stats.undosUsed++;
  play.history.pop();
  if (last.type === 'release') {
    for (const k of last.kites) {
      play.board.add(k);
      renderer.popIn(k);
    }
    play.comboBonus -= last.coin;
    save.stats.kitesReleased = Math.max(0, save.stats.kitesReleased - last.kites.length);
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
  const daily = state.mode === 'daily';
  const festival = state.mode === 'event' ? state.event : null;
  const special = state.mode !== 'level';
  const kind = special ? 'normal' : levelKind(state.level);
  const firstClear = !special && state.level >= save.unlockedLevel;
  const oldStars = special ? 3 : (save.stars[state.level] ?? 0);
  let festivalText = '';
  const festivalChests: ('epic')[] = [];
  const oldTotalStars = totalStars();
  const lines: [string, number][] = [];
  let trophyMonth: string | null = null;
  let earned = 0;

  // Save first, so nothing is lost if the app closes during the celebration.
  if (daily) {
    const first = !challengeDone(save, state.day);
    if (first) {
      trophyMonth = recordChallenge(save, state.day);
      lines.push(['Daily challenge', CHALLENGE_REWARD]);
      earned += CHALLENGE_REWARD;
    }
    if (state.comboBonus) {
      save.coins += state.comboBonus;
      save.stats.coinsEarned += state.comboBonus;
      lines.push(['Combos', state.comboBonus]);
      earned += state.comboBonus;
    }
    if (!first && !state.comboBonus) lines.push(['Played for fun', 0]);
  } else if (festival) {
    const res = recordEventWin(save, festival, state.level);
    lines.push(['Festival level', res.coins]);
    earned += res.coins;
    if (state.comboBonus) {
      save.coins += state.comboBonus;
      save.stats.coinsEarned += state.comboBonus;
      lines.push(['Combos', state.comboBonus]);
      earned += state.comboBonus;
    }
    const won: string[] = [];
    // Prize coins are not part of "double your coins".
    const prizeCoins = res.rewards.reduce((sum, r) => sum + r.coins, 0);
    if (prizeCoins) lines.push(['Prize', prizeCoins]);
    for (const r of res.rewards) {
      if (r.kite) won.push(`the ${r.kite.name} kite`);
      if (r.chest) festivalChests.push('epic');
      if (r.sky) won.push(`the "${SKY_BY_ID.get(r.sky)?.name}" sky theme`);
    }
    if (won.length) festivalText = `Festival prize! You won ${won.join(' and ')}.`;
  } else {
    const reward = coinsFor({ stars, kind, firstClear, comboBonus: state.comboBonus });
    save.stars[state.level] = Math.max(oldStars, stars);
    save.coins += reward.total;
    save.stats.coinsEarned += reward.total;
    earned = reward.total;
    noteLevelCompleted(save);
    save.unlockedLevel = Math.max(save.unlockedLevel, state.level + 1);
    save.currentLevel = Math.min(state.level + 1, MAX_LEVEL);
    lines.push([firstClear ? 'Level cleared' : 'Replay', reward.base]);
    if (reward.starBonus) lines.push([`${stars} stars`, reward.starBonus]);
    if (reward.hardBonus) lines.push(['Hard level', reward.hardBonus]);
    if (reward.comboBonus) lines.push(['Combos', reward.comboBonus]);
  }
  save.stats.levelsCompleted++;
  save.stats.threeStarStreak = stars === 3 ? save.stats.threeStarStreak + 1 : 0;
  save.stats.bestThreeStarStreak = Math.max(save.stats.bestThreeStarStreak, save.stats.threeStarStreak);
  const outcome: WinOutcome = afterWin(save, { firstClear, kind, kites: state.totalKites, today: today() });
  outcome.chestsEarned.push(...festivalChests);
  const achievementCoins = outcome.achievements.reduce((sum, a) => sum + a.reward, 0);
  if (achievementCoins) lines.push([outcome.achievements.length > 1 ? 'Achievements' : 'Achievement', achievementCoins]);
  void persist();
  void scheduleReminders(save, true);

  await wait(450);
  if (play !== state) return;
  renderer.celebrate();
  audio.win();
  haptics.success();
  await wait(1000);
  if (play !== state) return;

  $('#complete-title').textContent = daily ? 'Challenge complete!' : festival ? 'Festival level done!' : stars === 3 ? 'Perfect!' : 'Level complete!';
  const cityDone = !special && outcome.chestsEarned.includes('city') ? cityForLevel(state.level) : null;
  $('#complete-text').textContent = trophyMonth
    ? `You won the ${trophyFor(trophyMonth).name}!`
    : festivalText
      ? festivalText
      : cityDone
      ? `${cityDone.name} complete! New postcard in your Album, and a big city chest.`
      : '';
  const starBox = $('#complete-stars');
  starBox.innerHTML = [0, 1, 2].map((i) => `<div class="big-star" data-i="${i}">${ICONS.starEmpty}</div>`).join('');
  // The big number is what this level earned; the chips say where it came from.
  completeEarned = lines.reduce((sum, [, v]) => sum + v, 0);
  $('#complete-earned').style.display = completeEarned > 0 ? '' : 'none';
  $('#complete-x2').style.display = 'none';
  $('#complete-rewards').innerHTML = lines.map(([label, v]) => earnChip(label, v)).join('');
  const coinEl = $('#complete-coins');
  coinEl.textContent = '0';
  $('#game-coins span').textContent = fmt(save.coins);
  // Chest goals: stars towards the next Star chest, levels towards the next Level chest.
  $('#complete-goals').style.display = special ? 'none' : '';
  const starBase = Math.floor(oldTotalStars / STARS_PER_STAR_CHEST) * STARS_PER_STAR_CHEST;
  const starGoal = $('#complete-goal-stars');
  setGoalChip(starGoal, oldTotalStars - starBase, STARS_PER_STAR_CHEST);
  const earnedLevelChest = outcome.chestsEarned.includes('level');
  setGoalChip($('#complete-goal-chest'), earnedLevelChest ? LEVELS_PER_LEVEL_CHEST : save.chestBar, LEVELS_PER_LEVEL_CHEST);
  const chestBtn = $('#complete-chest');
  chestBtn.style.display = outcome.chestsEarned.length ? '' : 'none';
  chestBtn.querySelector('span')!.textContent = outcome.chestsEarned.length > 1 ? `Open ${outcome.chestsEarned.length} chests` : 'Open chest';
  $('#complete-next').textContent = daily
    ? 'Done'
    : festival
      ? eventProgress(save, festival.id).done < EVENT_LEVELS
        ? 'Next festival level'
        : 'Done'
      : 'Next level';
  doubleAmount = earned;
  watchedRewardedHere = false;
  showOverlay('complete');

  if (outcome.streakMilestone) {
    const m = outcome.streakMilestone;
    const next = STREAK_MILESTONES.find((x) => x > m);
    void queueToast(`${m}-day streak! You earned a chest.${next ? ` Next goal: ${next} days.` : ''}`);
  }
  announceAchievements(outcome.achievements);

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
      void flyIcon(ICONS.star, slot, starGoal).then(() => {
        total++;
        setGoalChip(starGoal, total - starBase, STARS_PER_STAR_CHEST);
      });
    }
  }
  await wait(300);
  if (overlay !== 'complete') return;
  if (completeEarned > 0) await countUp(coinEl, 0, completeEarned, 700, () => audio.coinTick());
}

const CHIP_LABELS: Record<string, string> = { 'Level cleared': 'Level', Combos: 'Combo', 'Daily challenge': 'Daily', 'Festival level': 'Festival' };
function earnChip(label: string, coins: number): string {
  return `<span class="earn-chip">${CHIP_LABELS[label] ?? label}${coins ? `<b>+${fmt(coins)}</b>` : ''}</span>`;
}

/** Fill a chest-goal chip (bar + "26/30"); it turns teal when the chest is earned. */
function setGoalChip(el: HTMLElement, value: number, goal: number): void {
  const n = Math.max(0, Math.min(goal, value));
  el.querySelector<HTMLElement>('.goal-bar i')!.style.width = `${Math.round((n / goal) * 100)}%`;
  el.querySelector('span')!.textContent = `${n}/${goal}`;
  el.classList.toggle('full', n >= goal);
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

async function heartFromAd(): Promise<void> {
  if (!play || !play.ended || play.hearts > 0 || play.adHeartUsed) return;
  const state = play;
  if (!(await watchAd()) || play !== state) return;
  state.adHeartUsed = true;
  state.hearts = 1;
  state.ended = false;
  closeOverlays();
  renderHearts();
  renderTools();
  audio.hint();
}

async function doubleCoins(): Promise<void> {
  if (doubleAmount <= 0) return;
  const amount = doubleAmount;
  if (!(await watchAd())) return;
  doubleAmount = 0;
  watchedRewardedHere = true;
  save.coins += amount;
  save.stats.coinsEarned += amount;
  void persist();
  renderAdButtons();
  audio.win();
  refreshCoins();
  $('#game-coins span').textContent = fmt(save.coins);
  const shown = completeEarned;
  completeEarned += amount;
  $('#complete-rewards').insertAdjacentHTML('beforeend', earnChip('Ad bonus', amount));
  $('#complete-earned').style.display = '';
  // "×2" only when the big number really doubled (achievement coins are not doubled).
  $('#complete-x2').style.display = shown === amount ? '' : 'none';
  await countUp($('#complete-coins'), shown, completeEarned, 600, () => audio.coinTick());
}

/** Leaving the level-complete screen: the only place an interstitial may appear. */
async function afterComplete(next: () => void): Promise<void> {
  const state = play;
  if (
    state &&
    interstitialAllowed(save, {
      level: state.level,
      // No interstitials after the daily challenge or festival levels.
      daily: state.mode !== 'level',
      tutorial: state.hadTutorial,
      watchedRewarded: watchedRewardedHere,
      now: Date.now(),
      sessionStart,
    }) &&
    ads.interstitialLoaded
  ) {
    recordInterstitial(save, Date.now());
    void persist();
    closeOverlays();
    audio.suspend();
    await ads.showInterstitial();
    audio.resume();
  }
  doubleAmount = 0;
  next();
}

function buyExtraHeart(): void {
  if (!play || !play.ended || play.hearts > 0) return;
  if (save.coins < EXTRA_HEART_COST) return toast(`You need ${fmt(EXTRA_HEART_COST)} coins. Retry is always free!`);
  save.coins -= EXTRA_HEART_COST;
  play.hearts = 1;
  play.ended = false;
  void persist();
  closeOverlays();
  renderHearts();
  renderTools();
  audio.hint();
}

function retry(): void {
  if (!play) return;
  if (play.mode === 'daily') startDaily(play.day);
  else if (play.mode === 'event') startEvent(play.level);
  else startLevel(play.level);
}

function leaveGame(): void {
  showScreen(play?.mode === 'daily' ? 'daily' : play?.mode === 'event' ? 'event' : 'map');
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
  noteFrame(now - lastTime);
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
  $('#set-notify').classList.toggle('on', save.notify.enabled);
}

function toggleSetting(key: 'sound' | 'music' | 'haptics'): void {
  save.settings[key] = !save.settings[key];
  applySettings();
  renderSettings();
  void persist();
  if (key === 'haptics' && save.settings.haptics) haptics.tick();
}

async function setReminders(on: boolean): Promise<void> {
  save.notify.asked = true;
  if (on) {
    const granted = await requestNotificationPermission();
    save.notify.enabled = granted;
    if (!granted) toast('Notifications are off for Kite Escape Puzzle in your phone settings.');
    else toast('Daily reminder is on');
    void scheduleReminders(save, playedToday(save, today()));
  } else {
    save.notify.enabled = false;
    void cancelReminders();
  }
  void persist();
  renderSettings();
}

async function openPrivacyOptions(): Promise<void> {
  if (!ads.privacyOptionsRequired) {
    toast('No ad privacy choices are needed where you live.');
    return;
  }
  if (!(await ads.showPrivacyOptions())) toast('Privacy options could not open. Please try again later.');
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
  $('#dev-coins').textContent = fmt(save.coins);
  $('#dev-hints').textContent = String(save.hints);
  $('#dev-undos').textContent = String(save.undos);
  $('#dev-chests').textContent = String(save.chests.length);
  $('#dev-day').textContent = String(save.dayOffset);
  $('#dev-event').textContent = save.devEvent ? `${FESTIVALS[save.devEvent as keyof typeof FESTIVALS]?.name ?? save.devEvent} (preview)` : 'By date';
  $('#dev-blur').textContent = isLite() ? 'Off (lite mode)' : 'On';
  $('#dev-ads').textContent = `${REWARDED_DAILY_CAP - rewardedLeftToday(save, today())} / ${REWARDED_DAILY_CAP}`;
}

// ---------- Back button ----------

/**
 * Close the popup on screen the gentle way: its X button, a tap outside it, or Android back.
 * Nothing is lost: closing does what the popup's "not now" button would do.
 */
function dismissOverlay(): void {
  switch (overlay) {
    case 'tutorial':
      return closeTutorial();
    case 'chest':
      return closeChests();
    case 'pause': // = Resume
    case 'hint': // = Not now
    case 'confirm': // = Cancel (nothing is bought)
      confirmYes = null;
      return closeOverlays();
    case 'complete': // = Map
      return void afterComplete(() => showScreen('map'));
    case 'failed': // = Map
      return leaveGame();
    case 'gift':
      save.giftShown = true;
      void persist();
      break;
    case 'notify':
      notifyLater = true;
      break;
    case 'calendar': // = Later
    case 'streak': // = decide later (asked again another day)
    case null:
      break;
  }
  closeOverlays();
  if (screen === 'map') showMap();
}

/** Popups that also close with a tap outside them. Level complete / out of hearts need the X (no accidents). */
const TAP_OUTSIDE_CLOSES: OverlayName[] = ['pause', 'hint', 'gift', 'tutorial', 'calendar', 'streak', 'notify', 'confirm'];

function wireCloseButtons(): void {
  // An X in the top corner of every popup (the chest screen gets one in its corner).
  document.querySelectorAll<HTMLElement>('.overlay').forEach((ov) => {
    const host = ov.querySelector<HTMLElement>(':scope > .card') ?? ov;
    host.insertAdjacentHTML('afterbegin', `<button class="close-x" aria-label="Close">${ICONS.close}</button>`);
  });
  document.addEventListener('click', (e) => {
    const target = e.target as HTMLElement;
    if (!overlay) return;
    if (target.closest('.close-x')) {
      audio.click();
      return dismissOverlay();
    }
    if (overlay === 'chest') {
      // A tap anywhere (not on a button) skips the opening animation.
      if (!target.closest('button') || target.closest('#chest-box')) skipChestAnimation();
      return;
    }
    if (target.classList.contains('overlay') && TAP_OUTSIDE_CLOSES.includes(overlay)) dismissOverlay();
  });
}

function goBack(): void {
  if (overlay) return dismissOverlay();
  if (screen === 'game') {
    if (play && !play.ended) showOverlay('pause');
    return;
  }
  if (screen === 'map') return void CapApp.exitApp();
  if (screen === 'dev') return showScreen('settings');
  showScreen('map');
}

// ---------- Wiring ----------

function wire(): void {
  const on = (id: string, fn: () => void) =>
    $(id).addEventListener('click', () => {
      if (!id.startsWith('#tool') && id !== '#chest-box') audio.click();
      fn();
    });

  on('#map-play', () => startLevel(playableLevel()));
  on('#map-settings', () => showScreen('settings'));
  on('#map-version', onVersionTap);
  on('#map-streak', () => {
    const t = today();
    const n = visibleStreak(save, t);
    const next = STREAK_MILESTONES.find((m) => m > n);
    toast(
      playedToday(save, t)
        ? `${n}-day streak! Come back tomorrow to keep it burning.`
        : n > 0
          ? `Finish 1 level today to keep your ${n}-day streak!`
          : `Finish 1 level a day to grow your streak flame${next ? ` (first goal: ${next} days)` : ''}.`,
    );
  });
  on('#map-calendar', openCalendar);
  on('#map-daily', () => {
    dailyDay = today();
    showScreen('daily');
  });
  on('#map-event', () => showScreen('event'));
  on('#map-chests', () => {
    if (save.chests.length) openChests('map');
    else toast('No chests right now. Every 5 levels gives a chest!');
  });
  on('#map-album', () => showScreen('album'));
  on('#map-shop', () => showScreen('shop'));
  on('#map-profile', () => showScreen('profile'));
  document.querySelectorAll<HTMLElement>('[data-back]').forEach((b) =>
    b.addEventListener('click', () => {
      audio.click();
      showScreen(screen === 'dev' ? 'settings' : 'map');
    }),
  );
  on('#settings-version', onVersionTap);
  on('#set-sound', () => toggleSetting('sound'));
  on('#set-music', () => toggleSetting('music'));
  on('#set-haptics', () => toggleSetting('haptics'));
  on('#set-notify', () => void setReminders(!save.notify.enabled));

  on('#game-pause', () => {
    if (play && !play.ended) showOverlay('pause');
  });
  on('#tool-hint', useHint);
  on('#tool-undo', useUndo);
  on('#pause-resume', closeOverlays);
  on('#pause-restart', retry);
  on('#pause-map', () => showScreen('map'));
  on('#complete-next', () =>
    void afterComplete(() => {
      if (!play) return;
      if (play.mode === 'daily') showScreen('daily');
      else if (play.mode === 'event') {
        const ev = currentEvent();
        const done = ev ? eventProgress(save, ev.id).done : EVENT_LEVELS;
        if (done < EVENT_LEVELS) startEvent(done);
        else showScreen('event');
      } else startLevel(Math.min(play.level + 1, MAX_LEVEL));
    }),
  );
  on('#complete-map', () => void afterComplete(() => showScreen('map')));
  on('#complete-ad', () => void doubleCoins());
  on('#failed-ad', () => void heartFromAd());
  on('#hint-ad', () => void hintFromAd());
  on('#hint-coins', buyHintWithCoins);
  on('#hint-cancel', closeOverlays);
  on('#confirm-no', dismissOverlay);
  on('#confirm-yes', () => {
    const yes = confirmYes;
    confirmYes = null;
    closeOverlays();
    yes?.();
  });
  on('#chest-ad', async () => {
    const chest = revealedChest();
    if (!chest || chest.bonus || !chestButtonsReady()) return;
    if (await watchAd()) addBonusChest(chest.type);
    renderAdButtons();
  });
  on('#streak-ad', async () => {
    if (!canSaveStreak(save, today())) return closeOverlays();
    if (!(await watchAd())) return;
    useStreakSaver(save, today());
    void persist();
    toast('Your streak is safe. Play a level today to keep it going!');
    closeOverlays();
    showMap();
  });
  on('#set-privacy', () => void openPrivacyOptions());
  on('#complete-chest', () => openChests('complete'));
  on('#failed-heart', buyExtraHeart);
  on('#failed-retry', retry);
  on('#failed-map', leaveGame);
  on('#gift-ok', () => {
    save.giftShown = true;
    void persist();
    closeOverlays();
    showMap();
  });
  on('#tut-ok', closeTutorial);
  on('#chest-box', () => void tapChest());
  on('#chest-next', () => {
    if (chestButtonsReady()) chestNext();
  });
  on('#cal-claim', claimToday);
  on('#cal-close', () => {
    closeOverlays();
    if (screen === 'map') showMap();
  });
  on('#streak-save', () => {
    if (save.coins < STREAK_SAVER_COST) return toast(`You need ${fmt(STREAK_SAVER_COST)} coins.`);
    save.coins -= STREAK_SAVER_COST;
    useStreakSaver(save, today());
    void persist();
    toast('Your streak is safe. Play a level today to keep it going!');
    closeOverlays();
    showMap();
  });
  on('#streak-fresh', () => {
    resetBrokenStreak(save, today());
    void persist();
    closeOverlays();
    showMap();
  });
  on('#notify-yes', () => {
    closeOverlays();
    void setReminders(true).then(() => screen === 'map' && showMap());
  });
  on('#notify-no', () => {
    save.notify.asked = true;
    void persist();
    closeOverlays();
    showMap();
  });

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
    grantCityChests(save);
    void persist();
    toast(`Levels up to ${devLevel} unlocked`);
    renderDev();
  });
  on('#dev-add-coins', () => {
    save.coins += 5000;
    void persist();
    renderDev();
  });
  on('#dev-add-tools', () => {
    save.hints += 5;
    save.undos += 5;
    void persist();
    renderDev();
  });
  on('#dev-add-chests', () => {
    save.chests.push('level', 'star', 'epic');
    void persist();
    renderDev();
  });
  on('#dev-new-day', () => {
    save.dayOffset++;
    void persist();
    renderDev();
    toast('Pretending a new day started');
  });
  on('#dev-event-next', () => {
    // Off -> each festival in turn -> off. Previews run for a week from today.
    const kinds = ['', ...Object.keys(FESTIVALS)];
    save.devEvent = kinds[(kinds.indexOf(save.devEvent) + 1) % kinds.length];
    void persist();
    renderDev();
  });
  on('#dev-event-reset', () => {
    const ev = currentEvent();
    if (!ev) return toast('No festival is on. Pick one to preview first.');
    delete save.events[ev.id];
    void persist();
    toast(`${ev.festival.name} progress restarted`);
  });
  on('#dev-blur-toggle', () => {
    setLite(!isLite());
    renderDev();
  });
  on('#dev-tutorials', () => {
    save.tutorials = [];
    void persist();
    toast('Tutorials will show again');
  });
  on('#dev-reset', async () => {
    if (!window.confirm('Reset ALL progress? This cannot be undone.')) return;
    await resetSave();
    applySettings();
    applyLook();
    play = null;
    toast('Progress reset');
    showScreen('map');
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
    void CapApp.addListener('backButton', goBack);
    // Pause the game and the music when the app goes to the background.
    void CapApp.addListener('pause', () => {
      audio.suspend();
      if (screen === 'game' && play && !play.ended && !overlay) showOverlay('pause');
    });
    void CapApp.addListener('resume', () => {
      audio.resume();
      // A new day may have started while the app was in the background.
      if (screen === 'map' && !overlay) showMap();
    });
  }
}

const sessionStart = Date.now();

async function boot(): Promise<void> {
  initPerf();
  await loadSave();
  save.ads.sessions++;
  if (!save.ads.firstOpen) save.ads.firstOpen = sessionStart;
  void persist();
  applySettings();
  grantCityChests(save);
  buildDom();
  wire();
  wireCloseButtons();
  applyLook();
  showScreen('map');
  void scheduleReminders(save, playedToday(save, today()));
  onChestRevealed(renderAdButtons);
  ads.onChange(renderAdButtons);
  // Consent first (where required by law), then the ad SDK starts in the background.
  void ads.init().then(updateBanner);
  // Lets automated browser checks find a kite that can fly (test builds only).
  if (IS_TEST_BUILD) (window as unknown as Record<string, unknown>).kiteDebug = { play: () => play, renderer };
}

void boot();
