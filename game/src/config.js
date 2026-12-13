// Golden Hour Angler — game configuration: one place for every number the
// game tunes. Species, spots, gear, prices and the sky palettes for each
// part of the day live here so balance changes never touch the logic.

export const CANVAS_WIDTH = 1280;
export const CANVAS_HEIGHT = 800;

// The water starts below this y; the sky, hills and sun live above it.
export const WATER_Y = 360;

// A day lasts this long (seconds). The four parts of the day split it evenly.
export const DAY_SECONDS = 180;
export const CATCHES_PER_DAY = 8;

export const DAY_PARTS = ['Dawn', 'Morning', 'Midday', 'Dusk'];
export const DAY_PART_NAMES = { Dawn: 'Dawn', Morning: 'Morning', Midday: 'Midday', Dusk: 'Dusk' };

// Sky palettes, one per part of the day: [top, horizon, sun, sunGlow].
export const SKY = {
  Dawn: { top: '#2e3a67', horizon: '#e8956d', sun: '#ffd9a0', glow: 'rgba(255, 190, 120, 0.55)', water: '#3d5a80', waterDeep: '#22384f' },
  Morning: { top: '#7ec8e3', horizon: '#cfeef7', sun: '#fff3b0', glow: 'rgba(255, 240, 170, 0.45)', water: '#3f8fb5', waterDeep: '#256180' },
  Midday: { top: '#4aa8dd', horizon: '#bfe8f5', sun: '#fffbe0', glow: 'rgba(255, 250, 210, 0.4)', water: '#2f7ea8', waterDeep: '#1d5270' },
  Dusk: { top: '#3a2b5c', horizon: '#ff9a5c', sun: '#ffb347', glow: 'rgba(255, 150, 80, 0.6)', water: '#4a4a7a', waterDeep: '#2c2c50' },
};

// Three places to fish. Each has a spot on the water, a depth, and the
// species that like it. Spots matter: the rare fish do not visit every spot.
export const SPOTS = [
  { id: 'reeds', name: 'Reeds', x: 300, y: 520, labelX: 300, labelY: 640, depth: 'shallow', hint: 'calm water, small fish' },
  { id: 'deep', name: 'Deep Center', x: 640, y: 560, labelX: 640, labelY: 690, depth: 'deep', hint: 'big fish patrol here' },
  { id: 'lilies', name: 'Lily Pads', x: 980, y: 520, labelX: 980, labelY: 640, depth: 'medium', hint: 'bass hide under pads' },
];

// Baits change which species bite: each bait multiplies a species' bite
// chance. Worm is free and general; Spinner and Fly are bought in the shop.
export const BAITS = [
  { id: 'worm', name: 'Worm', price: 0, icon: '~', blurb: 'everyday bait, every fish nibbles' },
  { id: 'spinner', name: 'Spinner', price: 45, icon: '◎', blurb: 'flashy — bass and catfish love it' },
  { id: 'fly', name: 'Dry Fly', price: 70, icon: '✿', blurb: 'delicate — koi cannot resist it' },
];

// Rods change the cast and the fight: longer casts reach bigger fish, and a
// stronger line widens the safe (green) tension zone and slows the snap.
export const RODS = [
  { id: 'bamboo', name: 'Bamboo Rod', price: 0, cast: 1.0, line: 1.0, green: 0.60, blurb: 'grandpa\u2019s old rod, honest and light' },
  { id: 'fiber', name: 'Fiberglass Rod', price: 60, cast: 1.25, line: 1.3, green: 0.68, blurb: 'longer casts, kinder line' },
  { id: 'carbon', name: 'Carbon Rod', price: 150, cast: 1.5, line: 1.6, green: 0.76, blurb: 'pro rod — casts far, forgives much' },
];

// The fish of Danau Senja. weightKg is [min, max]; value is coins per kilo
// at average weight; bite maps bait id -> multiplier; times lists the parts
// of the day the species feeds in; spot lists where it lives.
export const SPECIES = [
  {
    id: 'bluegill', name: 'Sunny Bluegill', body: '#e8a13c', belly: '#f6d488', fin: '#c47f1e',
    weightKg: [0.1, 0.4], valuePerKg: 22, rarity: 'common',
    spots: ['reeds', 'lilies'], times: ['Dawn', 'Morning', 'Midday', 'Dusk'],
    bite: { worm: 1.0, spinner: 0.5, fly: 0.8 }, size: 46,
  },
  {
    id: 'carp', name: 'Sunset Carp', body: '#d97b29', belly: '#f0b26b', fin: '#a85416',
    weightKg: [0.5, 1.8], valuePerKg: 16, rarity: 'common',
    spots: ['deep', 'reeds'], times: ['Morning', 'Midday'],
    bite: { worm: 1.0, spinner: 0.4, fly: 0.3 }, size: 74,
  },
  {
    id: 'bass', name: 'Emerald Bass', body: '#4d7c4a', belly: '#cfe3a8', fin: '#33552f',
    weightKg: [0.8, 2.5], valuePerKg: 18, rarity: 'uncommon',
    spots: ['lilies', 'deep'], times: ['Morning', 'Dusk'],
    bite: { worm: 0.5, spinner: 1.0, fly: 0.5 }, size: 82,
  },
  {
    id: 'catfish', name: 'Mud Catfish', body: '#5a5a6e', belly: '#b9b9c9', fin: '#3c3c50',
    weightKg: [1.5, 4.0], valuePerKg: 14, rarity: 'uncommon',
    spots: ['deep'], times: ['Dusk', 'Dawn'],
    bite: { worm: 0.6, spinner: 1.0, fly: 0.2 }, size: 96,
  },
  {
    id: 'koi', name: 'Golden Koi', body: '#f2f2f2', belly: '#ffd9a0', fin: '#e07840',
    weightKg: [0.3, 0.9], valuePerKg: 85, rarity: 'rare',
    spots: ['reeds'], times: ['Dawn', 'Dusk'],
    bite: { worm: 0.4, spinner: 0.2, fly: 1.0 }, size: 62,
  },
];

// Fight tuning: how fast tension and distance move.
export const FIGHT = {
  reelSpeedM: 7, // metres per second while reeling
  fishEscapeM: 2.2, // metres per second the fish gains while you rest
  fishRunM: 9, // extra metres per second during a run
  tensionRise: 26, // per second while reeling
  tensionFall: 34, // per second while resting
  runTensionRise: 22, // extra tension per second during a run
  snapSeconds: 1.2, // cumulative seconds in the red zone before the line snaps
  yellowAt: 0.6, // tension fraction where green turns yellow (rod widens it)
};

// Waiting tuning: how long until the first nibble, and how a bite plays out.
export const WAITING = {
  nibbleMinS: 2.5,
  nibbleMaxS: 7,
  nibbleDips: 3, // small dips before the real bite
  biteWindowS: 1.6, // seconds to strike after the big bite before it lets go
};

// Prices in the shop beyond rods and baits.
export const SHOP_EXTRA = [
  { id: 'line', name: 'Spare Line', price: 25, blurb: 'one free snap-save per day' },
  { id: 'bucket', name: 'Lucky Bucket', price: 40, blurb: '+10% coins on every catch' },
];

// Coins for a catch: valuePerKg * weight, rounded, then bucket bonus.
export function coinsForCatch(species, weightKg, hasBucket) {
  const base = Math.max(2, Math.round(species.valuePerKg * weightKg));
  return hasBucket ? Math.round(base * 1.1) : base;
}

// Which part of the day the clock is in, from seconds left in the day.
export function dayPart(secondsLeft) {
  const elapsed = DAY_SECONDS - secondsLeft;
  const idx = Math.min(3, Math.floor(elapsed / (DAY_SECONDS / 4)));
  return DAY_PARTS[idx];
}

// Format seconds as M:SS for the HUD clock.
export function formatClock(secondsLeft) {
  const s = Math.max(0, Math.ceil(secondsLeft));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
