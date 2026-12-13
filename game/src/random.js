// Golden Hour Angler — small seeded random helpers. Every bit of chance in
// the game flows through one of these so a fixed seed replays the same day.
// mulberry32 is tiny, fast and good enough for fish.

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// A random source with the helpers the game needs, all sharing one stream.
export function makeRandom(seed) {
  const next = mulberry32(seed);
  return {
    next,
    // Float in [min, max).
    range(min, max) {
      return min + next() * (max - min);
    },
    // Integer in [min, max] inclusive.
    int(min, max) {
      return min + Math.floor(next() * (max - min + 1));
    },
    // True with probability p.
    chance(p) {
      return next() < p;
    },
    // One element of an array.
    pick(arr) {
      return arr[Math.floor(next() * arr.length)];
    },
    // Weighted pick: entries are [value, weight].
    weighted(entries) {
      let total = 0;
      for (const [, w] of entries) total += w;
      let roll = next() * total;
      for (const [value, w] of entries) {
        roll -= w;
        if (roll <= 0) return value;
      }
      return entries[entries.length - 1][0];
    },
  };
}

// A fixed-seed random source for the screenshot scenes: same seed, same day.
export function shotRandom(seed) {
  return makeRandom(seed);
}
