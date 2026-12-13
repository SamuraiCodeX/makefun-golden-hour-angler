// Golden Hour Angler — the wiring. The loop, the input and the phase changes
// live here; the fishing rules live in fishing.js and all drawing in
// render.js. Open the page with ?shot=cast|bite|fight|daylog to freeze one
// screenshot scene instead of playing.

import { CANVAS_WIDTH, CANVAS_HEIGHT, DAY_SECONDS, CATCHES_PER_DAY } from './config.js';
import { makeRandom } from './random.js';
import { startCast, lockCast, updateWaiting, updateBite, updateCasting, updateFight, strike, endDay, startDay } from './fishing.js';
import { drawFrame, zoneAt, BUTTONS, GEAR_BAR } from './render.js';
import { buyItem, shopItems, shopRowRect } from './shop.js';
import { drawButton, pointInRect } from './log.js';
import { buildShotState, baseState } from './shots.js';
import { sfx, setMuted, isMuted } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
const shotSeed = Number(params.get('seed') || 7);

// A brand-new state for a day of fishing. The seed comes from the clock so
// no two days play the same; screenshot scenes use a fixed seed instead.
function newState() {
  const state = baseState((Date.now() % 2147483647) || 7);
  state.onEvent = (event) => {
    if (event === 'nibble') sfx.nibble();
    else if (event === 'bite') sfx.bite();
    else if (event === 'strike') sfx.cast();
    else if (event === 'caught') sfx.caught();
    else if (event === 'snapped') sfx.snap();
    else if (event === 'buy' || event === 'equip') sfx.buy();
  };
  state.phase = 'menu';
  return state;
}

let state = newState();
let shotMode = null;
if (shotName) {
  shotMode = buildShotState(shotName, shotSeed);
  state = shotMode;
  state.onEvent = null;
  state.nowMs = 1200;
}

let lastT = performance.now();
let reeling = false;

function setStatus(text) {
  if (statusEl) statusEl.textContent = text;
}

function describePhase() {
  const hints = {
    menu: 'Golden Hour Angler — press Enter or click Start Day 1.',
    spot: 'Pick a spot and a bait, then cast with Space or a click on the water.',
    casting: 'Lock the cast power!',
    waiting: 'Waiting for a bite… watch the bobber.',
    bite: 'Fish on! Strike now!',
    fight: 'Reel it in — keep the tension out of the red.',
    caught: 'Caught! Click to keep fishing.',
    escaped: state.escapeReason,
    snapped: state.escapeReason,
    dayend: `Day ${state.day} is done — worth ${state.dayWorth} coins.`,
  };
  setStatus(hints[state.phase] || '');
}

// ---- input ---------------------------------------------------------------

function canvasPos(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * (CANVAS_WIDTH / rect.width),
    y: (event.clientY - rect.top) * (CANVAS_HEIGHT / rect.height),
  };
}

function toggleShop() {
  if (state.phase === 'menu') return;
  state.shopOpen = !state.shopOpen;
  if (state.shopOpen) state.shopMessage = '';
  sfx.click();
}

function toggleHelp() {
  state.helpOpen = !state.helpOpen;
  sfx.click();
}

function toggleMute() {
  state.muted = !state.muted;
  setMuted(state.muted);
  sfx.click();
}

function handleZone(zone) {
  if (!zone) return false;
  if (zone === 'shop') {
    toggleShop();
    return true;
  }
  if (zone === 'mute') {
    toggleMute();
    return true;
  }
  if (zone === 'help') {
    toggleHelp();
    return true;
  }
  if (zone === 'start') {
    startDay(state, 1);
    sfx.click();
    return true;
  }
  if (zone === 'nextDay') {
    state.shopOpen = false;
    startDay(state, state.day + 1);
    sfx.click();
    return true;
  }
  if (zone === 'dayShop') {
    state.shopOpen = true;
    return true;
  }
  if (zone.startsWith('spot:')) {
    state.spot = zone.slice(5);
    sfx.click();
    return true;
  }
  if (zone.startsWith('bait:')) {
    const id = zone.slice(5);
    if (state.ownedBaits.includes(id)) {
      state.bait = id;
      sfx.click();
    } else {
      state.shopOpen = true;
      state.shopMessage = 'That bait is in the Tackle Shop — buy it with your coins.';
    }
    return true;
  }
  if (zone.startsWith('shoprow:')) {
    const items = shopItems(state);
    const item = items[Number(zone.slice(8))];
    if (item) state.shopMessage = buyItem(state, item);
    return true;
  }
  return false;
}

canvas.addEventListener('pointerdown', (event) => {
  if (shotMode) return;
  const { x, y } = canvasPos(event);
  if (state.shopOpen) {
    // Clicking a shop row buys; clicking outside the panel closes it.
    const zone = zoneAt(state, x, y);
    if (zone && zone.startsWith('shoprow:')) {
      handleZone(zone);
      return;
    }
    const p = { x: 330, y: 130, w: 620, h: 540 };
    if (!pointInRect(x, y, p)) {
      state.shopOpen = false;
    }
    return;
  }
  if (state.helpOpen) {
    state.helpOpen = false;
    return;
  }
  if (state.phase === 'menu') {
    if (handleZone(zoneAt(state, x, y))) return;
  } else if (state.phase === 'dayend') {
    if (handleZone(zoneAt(state, x, y))) return;
  } else if (state.phase === 'caught') {
    state.phase = 'spot';
    state.caughtT = 0;
    if (state.catches.length >= CATCHES_PER_DAY) endDay(state);
    return;
  } else if (state.phase === 'spot' || state.phase === 'casting' || state.phase === 'waiting' || state.phase === 'bite') {
    const zone = zoneAt(state, x, y);
    if (zone && handleZone(zone)) return;
    if (state.phase === 'spot') {
      // A click on the water casts; a click on the gear bar does not.
      if (y > 360 && y < 720) {
        startCast(state);
        sfx.cast();
      }
    } else if (state.phase === 'casting') {
      lockCast(state);
      sfx.plip();
    } else if (state.phase === 'bite') {
      strike(state);
    }
    return;
  }
  if (state.phase === 'fight') {
    reeling = true;
  }
});

window.addEventListener('pointerup', () => {
  reeling = false;
});

window.addEventListener('keydown', (event) => {
  if (shotMode) return;
  if (event.repeat) return;
  const k = event.key.toLowerCase();
  if (k === ' ') {
    event.preventDefault();
    if (state.phase === 'menu') startDay(state, 1);
    else if (state.phase === 'spot') {
      startCast(state);
      sfx.cast();
    } else if (state.phase === 'casting') {
      lockCast(state);
      sfx.plip();
    } else if (state.phase === 'bite') strike(state);
    else if (state.phase === 'fight') reeling = true;
    else if (state.phase === 'caught') {
      state.phase = 'spot';
      if (state.catches.length >= CATCHES_PER_DAY) endDay(state);
    } else if (state.phase === 'dayend') {
      state.shopOpen = false;
      startDay(state, state.day + 1);
    }
  } else if (k === '1' || k === '2' || k === '3') {
    const spots = ['reeds', 'deep', 'lilies'];
    state.spot = spots[Number(k) - 1];
    sfx.click();
  } else if (k === 'b') {
    const order = ['worm', 'spinner', 'fly'];
    const next = order[(order.indexOf(state.bait) + 1) % order.length];
    if (state.ownedBaits.includes(next)) state.bait = next;
    else {
      state.shopOpen = true;
      state.shopMessage = 'That bait is in the Tackle Shop — buy it with your coins.';
    }
  } else if (k === 's') {
    toggleShop();
  } else if (k === 'm') {
    toggleMute();
  } else if (k === 'h') {
    toggleHelp();
  } else if (k === 'escape') {
    state.shopOpen = false;
    state.helpOpen = false;
  } else if (k === 'enter') {
    if (state.phase === 'menu') startDay(state, 1);
    else if (state.phase === 'dayend') {
      state.shopOpen = false;
      startDay(state, state.day + 1);
    }
  }
});

window.addEventListener('keyup', (event) => {
  if (event.key === ' ') reeling = false;
});

// ---- loop -----------------------------------------------------------------

function frame(now) {
  const dt = Math.min(0.05, (now - lastT) / 1000);
  lastT = now;
  // Screenshot scenes freeze time so every render matches the last.
  const t = shotMode ? 1200 : now;
  state.nowMs = t;

  if (!shotMode) {
    // The day clock runs while fishing, never in menus or the shop.
    if (!state.shopOpen && !state.helpOpen && state.phase !== 'menu' && state.phase !== 'dayend') {
      state.secondsLeft -= dt;
      if (state.secondsLeft <= 0) {
        state.secondsLeft = 0;
        if (state.phase !== 'caught') endDay(state);
      }
    }
    if (state.phase === 'casting') updateCasting(state, dt);
    else if (state.phase === 'waiting') updateWaiting(state, dt);
    else if (state.phase === 'bite') updateBite(state, dt);
    else if (state.phase === 'fight') {
      updateFight(state, dt, reeling);
      if (reeling && Math.random() < dt * 6) sfx.reel();
    } else if (state.phase === 'caught') {
      state.caughtT += dt;
      if (state.caughtT > 6) {
        state.phase = 'spot';
        if (state.catches.length >= CATCHES_PER_DAY) endDay(state);
      }
    } else if (state.phase === 'escaped' || state.phase === 'snapped') {
      state.escapeT += dt;
      if (state.escapeT > 2.6) state.phase = 'spot';
    }
    // Ripples fade: drop the ones whose life is over.
    state.ripples = state.ripples.filter((r) => now - r.born < r.life);
    if (state.bobberDip === 1 && state.phase !== 'waiting') state.bobberDip = 0;
    describePhase();
  }

  drawFrame(ctx, state, t);
  requestAnimationFrame(frame);
}

// Expose the state for play-testing from the console.
window.__game = { get state() { return state; }, startDay, buildShotState };

describePhase();
requestAnimationFrame(frame);
