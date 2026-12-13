// Golden Hour Angler — the fishing itself. A small state machine that runs
// the cast, the wait, the bite and the fight. It only mutates the state it is
// handed and reads chance from the state's random source, so the same seed
// replays the same fish.
//
// Phases: 'spot' -> 'casting' -> 'waiting' -> 'fight' -> 'caught' (or
// 'escaped' / 'snapped'), then back to 'spot'. 'dayend' and 'shop' pause it.

import { SPOTS, BAITS, RODS, SPECIES, FIGHT, WAITING, DAY_SECONDS, coinsForCatch, dayPart } from './config.js';

export function rodById(id) {
  return RODS.find((r) => r.id === id) ?? RODS[0];
}

export function baitById(id) {
  return BAITS.find((b) => b.id === id) ?? BAITS[0];
}

export function spotById(id) {
  return SPOTS.find((s) => s.id === id) ?? SPOTS[0];
}

// Pick the fish that bites: only species that live in this spot, feed at
// this time of day, and like this bait. Rarer fish weigh less in the draw.
function pickBitingSpecies(state) {
  const part = dayPart(state.secondsLeft);
  const entries = [];
  for (const sp of SPECIES) {
    if (!sp.spots.includes(state.spot)) continue;
    if (!sp.times.includes(part)) continue;
    const baitMult = sp.bite[state.bait] ?? 0.3;
    const rarityW = sp.rarity === 'common' ? 1 : sp.rarity === 'uncommon' ? 0.45 : 0.16;
    entries.push([sp, baitMult * rarityW]);
  }
  if (entries.length === 0) return SPECIES[0];
  return state.rng.weighted(entries);
}

// Start a cast: the power meter runs and the player locks it with a click.
export function startCast(state) {
  state.phase = 'casting';
  state.castPower = 0;
  state.castDir = 1;
  state.castLocked = false;
}

// Lock the power and send the line out. Distance grows with power and rod.
export function lockCast(state) {
  const rod = rodById(state.rod);
  state.castLocked = true;
  state.bobberDip = 0; // a past bite must not leave the new bobber plunged
  const power = 0.35 + state.castPower * 0.65;
  state.castDistance = Math.round((26 + power * 34) * rod.cast);
  const spot = spotById(state.spot);
  state.bobber = { x: spot.x + state.rng.range(-30, 30), y: spot.y + state.rng.range(-8, 8) };
  state.phase = 'waiting';
  state.waitT = 0;
  state.nibblesDone = 0;
  state.nextNibbleAt = state.rng.range(WAITING.nibbleMinS, WAITING.nibbleMaxS);
  state.bitingSpecies = pickBitingSpecies(state);
  state.fishShadow = { angle: state.rng.range(0, Math.PI * 2), dist: 90, speed: state.rng.range(0.3, 0.6) };
  state.ripples.push({ x: state.bobber.x, y: state.bobber.y, born: state.nowMs, life: 1400, maxR: 46 });
}

// One tick of the wait: the power meter, the circling shadow, nibbles, bite.
export function updateWaiting(state, dt) {
  state.waitT += dt;
  // The shadow circles the bobber, closing in as the bite nears.
  const sh = state.fishShadow;
  if (sh) {
    sh.angle += dt * sh.speed;
    sh.dist = Math.max(26, sh.dist - dt * 14);
  }
  // Nibble: the bobber dips a little, a few times, before the real bite.
  if (state.nibblesDone < WAITING.nibbleDips && state.waitT >= state.nextNibbleAt) {
    state.nibblesDone++;
    state.bobberDip = 1;
    state.nextNibbleAt = state.waitT + state.rng.range(0.9, 1.6);
    state.ripples.push({ x: state.bobber.x, y: state.bobber.y, born: state.nowMs, life: 900, maxR: 26 });
    if (state.onEvent) state.onEvent('nibble');
  }
  // The bite: bobber plunges, splash, and a short window to strike.
  if (state.nibblesDone >= WAITING.nibbleDips && state.waitT >= state.nextNibbleAt + 0.4) {
    state.phase = 'bite';
    state.biteT = 0;
    state.bobberDip = 2;
    state.ripples.push({ x: state.bobber.x, y: state.bobber.y, born: state.nowMs, life: 1200, maxR: 60 });
    if (state.onEvent) state.onEvent('bite');
  }
}

// The bite window: strike in time or the fish lets go and swims off.
export function updateBite(state, dt) {
  state.biteT += dt;
  if (state.biteT > WAITING.biteWindowS) {
    state.phase = 'escaped';
    state.escapeReason = 'It let go — strike faster next time!';
    state.escapeT = 0;
    if (state.onEvent) state.onEvent('escaped');
  }
}

// Strike! Hook the fish and start the fight.
export function strike(state) {
  const sp = state.bitingSpecies;
  const rod = rodById(state.rod);
  const weight = +(sp.weightKg[0] + state.rng.next() * (sp.weightKg[1] - sp.weightKg[0])).toFixed(2);
  state.fish = {
    species: sp,
    weightKg: weight,
    distance: state.castDistance,
    stamina: 100,
    runT: 0,
    nextRunIn: state.rng.range(2.5, 5),
    running: false,
    leapT: -1,
  };
  state.tension = 0.25;
  state.snapT = 0;
  state.phase = 'fight';
  state.ripples.push({ x: state.bobber.x, y: state.bobber.y, born: state.nowMs, life: 1100, maxR: 70 });
  if (state.onEvent) state.onEvent('strike');
}

// One tick of the fight. `reeling` is true while the player holds the reel.
// Tension is the whole game: reel to gain ground, rest to let it fall, and
// never sit in the red or the line snaps.
export function updateFight(state, dt, reeling) {
  const f = state.fish;
  const rod = rodById(state.rod);
  const greenEdge = rod.green;

  // The fish runs in bursts: distance grows, tension climbs.
  f.nextRunIn -= dt;
  if (f.nextRunIn <= 0 && !f.running && f.stamina > 15) {
    f.running = true;
    f.runT = state.rng.range(0.8, 1.6);
  }
  if (f.running) {
    f.runT -= dt;
    if (f.runT <= 0) {
      f.running = false;
      f.nextRunIn = state.rng.range(2.5, 5.5);
    }
  }

  if (reeling) {
    f.distance -= FIGHT.reelSpeedM * rod.line * dt;
    state.tension += (FIGHT.tensionRise / 100) * dt;
    f.stamina -= dt * 14;
  } else {
    f.distance += FIGHT.fishEscapeM * dt;
    state.tension -= (FIGHT.tensionFall / 100) * dt;
  }
  if (f.running) {
    f.distance += FIGHT.fishRunM * dt;
    state.tension += (FIGHT.runTensionRise / 100) * dt;
  }
  f.stamina = Math.max(0, f.stamina);
  // A tired fish stops running away.
  if (f.stamina < 20) f.distance += 0;

  state.tension = Math.max(0, Math.min(1.15, state.tension));
  // Red zone: the line is about to snap.
  if (state.tension > 0.85) {
    state.snapT += dt;
    if (state.snapT >= FIGHT.snapSeconds / rod.line) {
      // A spare line saves the catch once per day.
      if (state.spareLine > 0) {
        state.spareLine--;
        state.snapT = 0;
        state.tension = 0.5;
        state.savedByLine = true;
        if (state.onEvent) state.onEvent('saved');
      } else {
        state.phase = 'snapped';
        state.escapeReason = 'The line snapped! Ease off when it turns red.';
        state.escapeT = 0;
        if (state.onEvent) state.onEvent('snapped');
        return;
      }
    }
  } else {
    state.snapT = Math.max(0, state.snapT - dt * 2);
  }

  // The fish leaps when it is close and still strong.
  if (f.distance < 18 && f.stamina > 30 && f.leapT < 0 && state.rng.chance(dt * 0.5)) {
    f.leapT = 0;
  }
  if (f.leapT >= 0) {
    f.leapT += dt;
    if (f.leapT > 0.9) f.leapT = -1;
  }

  // Caught: the fish is at the dock.
  if (f.distance <= 0) {
    const coins = coinsForCatch(f.species, f.weightKg, state.owned.includes('bucket'));
    state.lastCatch = { species: f.species, weightKg: f.weightKg, coins, day: state.day };
    state.catches.push(state.lastCatch);
    state.coins += coins;
    state.dayWorth += coins;
    state.phase = 'caught';
    state.caughtT = 0;
    state.ripples.push({ x: state.bobber.x, y: state.bobber.y, born: state.nowMs, life: 1500, maxR: 90 });
    if (state.onEvent) state.onEvent('caught');
  }
}

// The cast power meter sweeps back and forth while the player aims.
export function updateCasting(state, dt) {
  state.castPower += state.castDir * dt * 1.4;
  if (state.castPower >= 1) {
    state.castPower = 1;
    state.castDir = -1;
  } else if (state.castPower <= 0) {
    state.castPower = 0;
    state.castDir = 1;
  }
}

// End the day: called when the clock runs out or the catch limit is hit.
export function endDay(state) {
  state.phase = 'dayend';
  state.dayendT = 0;
  if (state.onEvent) state.onEvent('dayend');
}

// Start the next day with a fresh clock and fresh water.
export function startDay(state, day) {
  state.day = day;
  state.secondsLeft = DAY_SECONDS;
  state.catches = [];
  state.dayWorth = 0;
  state.spareLine = state.owned.includes('line') ? 1 : 0;
  state.savedByLine = false;
  state.phase = 'spot';
  state.fish = null;
  state.bobber = null;
  state.lastCatch = null;
  state.ripples = [];
  if (state.onEvent) state.onEvent('newday');
}
