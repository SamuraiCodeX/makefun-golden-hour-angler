// Golden Hour Angler — the four screenshot scenes. Each builds a complete,
// deterministic game state from a fixed seed, so the same shot always renders
// the same frame. The game reads ?shot=<name>&seed=<n> to show one; the
// screenshot tool calls these builders directly.
//
//   cast   — the lake at dusk, line in the water, bobber out, log started
//   bite   — the bobber plunges and the FISH ON callout fires
//   fight  — a carp leaps mid-fight, tension in the yellow, distance closing
//   daylog — the sun is down: the day's log, its worth and the best catch

import { DAY_SECONDS } from './config.js';
import { makeRandom } from './random.js';
import { speciesById } from './species.js';
import { coinsForCatch } from './config.js';

export const SHOT_NAMES = ['cast', 'bite', 'fight', 'daylog'];

// A fresh state with the defaults a real game starts from.
export function baseState(seed) {
  return {
    phase: 'spot',
    day: 1,
    secondsLeft: DAY_SECONDS,
    coins: 0,
    catches: [],
    dayWorth: 0,
    spot: 'deep',
    bait: 'worm',
    rod: 'bamboo',
    ownedRods: ['bamboo'],
    ownedBaits: ['worm'],
    owned: [],
    spareLine: 0,
    savedByLine: false,
    castPower: 0,
    castDir: 1,
    castLocked: false,
    castDistance: 40,
    bobber: null,
    bobberDip: 0,
    fishShadow: null,
    fish: null,
    bitingSpecies: null,
    tension: 0.25,
    snapT: 0,
    waitT: 0,
    nibblesDone: 0,
    nextNibbleAt: 5,
    biteT: 0,
    caughtT: 0,
    escapeT: 0,
    escapeReason: '',
    dayendT: 0,
    lastCatch: null,
    ripples: [],
    muted: false,
    shopOpen: false,
    shopMessage: '',
    helpOpen: false,
    nowMs: 1200,
    rng: makeRandom(seed),
    onEvent: null,
  };
}

function fakeCatch(state, speciesId, weightKg, day = 1) {
  const sp = speciesById(speciesId);
  const coins = coinsForCatch(sp, weightKg, false);
  const c = { species: sp, weightKg, coins, day };
  state.catches.push(c);
  state.coins += coins;
  state.dayWorth += coins;
  return c;
}

// Shot 1 — the cover. Dusk, the line is out, a shadow circles the bobber,
// and the log already holds two catches so the day's worth shows.
export function shotCast(seed = 7) {
  const state = baseState(seed);
  state.phase = 'waiting';
  state.secondsLeft = 30; // dusk: the golden hour
  state.spot = 'deep';
  state.bobber = { x: 640, y: 560 };
  state.fishShadow = { angle: 0.7, dist: 60, speed: 0.4 };
  state.waitT = 4.2;
  state.nibblesDone = 1;
  state.ripples = [
    { x: 640, y: 560, born: 200, life: 1400, maxR: 46 },
    { x: 640, y: 560, born: 900, life: 1400, maxR: 30 },
  ];
  fakeCatch(state, 'bluegill', 0.32);
  fakeCatch(state, 'carp', 1.24);
  state.nowMs = 1200;
  return state;
}

// Shot 2 — the bite. The bobber is under, the splash rings spread, and the
// big red FISH ON callout fills the middle of the frame.
export function shotBite(seed = 7) {
  const state = baseState(seed);
  state.phase = 'bite';
  state.secondsLeft = 88; // midday light on the water
  state.spot = 'reeds';
  state.bobber = { x: 300, y: 520 };
  state.bobberDip = 2;
  state.biteT = 0.4;
  state.bitingSpecies = speciesById('bluegill');
  state.ripples = [
    { x: 300, y: 520, born: 700, life: 1200, maxR: 60 },
    { x: 300, y: 520, born: 1100, life: 1200, maxR: 38 },
  ];
  fakeCatch(state, 'bluegill', 0.28);
  state.nowMs = 1200;
  return state;
}

// Shot 3 — the fight. A sunset carp leaps clear of the water, the line is
// taut, tension sits in the yellow and the distance bar is half reeled in.
export function shotFight(seed = 7) {
  const state = baseState(seed);
  state.phase = 'fight';
  state.secondsLeft = 40; // dusk again: the leaping fish against orange sky
  state.spot = 'deep';
  state.bobber = { x: 640, y: 560 };
  state.castDistance = 52;
  state.fish = {
    species: speciesById('carp'),
    weightKg: 1.62,
    distance: 21,
    stamina: 55,
    runT: 0,
    nextRunIn: 3,
    running: true,
    leapT: 0.45,
  };
  state.tension = 0.72;
  state.snapT = 0;
  state.ripples = [
    { x: 640, y: 560, born: 300, life: 1500, maxR: 80 },
    { x: 640, y: 560, born: 900, life: 1200, maxR: 50 },
  ];
  fakeCatch(state, 'bluegill', 0.35);
  fakeCatch(state, 'carp', 0.94);
  state.nowMs = 1200;
  return state;
}

// Shot 4 — the day is done. The summary lists every catch, the day's worth
// is big, and the tackle shop is open beside it with rods to buy.
export function shotDaylog(seed = 7) {
  const state = baseState(seed);
  state.phase = 'dayend';
  state.secondsLeft = 0;
  fakeCatch(state, 'bluegill', 0.31);
  fakeCatch(state, 'carp', 1.42);
  fakeCatch(state, 'bass', 1.87);
  fakeCatch(state, 'bluegill', 0.38);
  fakeCatch(state, 'catfish', 2.64);
  state.shopOpen = false;
  state.shopMessage = '';
  state.nowMs = 1200;
  return state;
}

export function buildShotState(name, seed = 7) {
  switch (name) {
    case 'cast':
      return shotCast(seed);
    case 'bite':
      return shotBite(seed);
    case 'fight':
      return shotFight(seed);
    case 'daylog':
      return shotDaylog(seed);
    default:
      return shotCast(seed);
  }
}
