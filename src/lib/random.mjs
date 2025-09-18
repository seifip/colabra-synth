// Simple seeded PRNG (mulberry32)
export function createRNG(seedInput) {
  let seed = seedInput >>> 0;
  function random() {
    let t = (seed += 0x6D2B79F5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  return { random, seed };
}

export function pick(arr, rng) {
  return arr[Math.floor((rng?.random?.() ?? Math.random()) * arr.length)];
}

