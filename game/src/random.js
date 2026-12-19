export function hashSeed(str) {
  let hash = 1779033703 ^ str.length;
  for (let i = 0; i < str.length; i++) {
    hash = Math.imul(hash ^ str.charCodeAt(i), 3432918353);
    hash = (hash << 13) | (hash >>> 19);
  }
  hash = Math.imul(hash ^ (hash >>> 16), 2246822507);
  hash = Math.imul(hash ^ (hash >>> 13), 3266489909);
  return (hash ^ (hash >>> 16)) >>> 0;
}

export function createRandom(seedInput) {
  let seedNum = 123456789;
  if (typeof seedInput === 'number') {
    seedNum = seedInput >>> 0;
  } else if (typeof seedInput === 'string') {
    seedNum = hashSeed(seedInput);
  }

  let t = seedNum >>> 0;
  let counter = 0;

  function next() {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), t | 1);
    r ^= r + Math.imul(r ^ (r >>> 7), r | 61);
    counter++;
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  }

  function advance(steps) {
    for (let i = 0; i < steps; i++) {
      next();
    }
  }

  if (typeof seedInput === 'number' || typeof seedInput === 'string') {
    // start directly from seed
  }

  return {
    get seed() {
      return seedNum;
    },
    get counter() {
      return counter;
    },
    next() {
      return next();
    },
    int(a, b) {
      let min = Math.ceil(a);
      let max = Math.floor(b);
      return Math.floor(next() * (max - min + 1)) + min;
    },
    range(a, b) {
      return a + next() * (b - a);
    },
    pick(arr) {
      if (!arr || arr.length === 0) return undefined;
      const idx = Math.floor(next() * arr.length);
      return arr[idx];
    },
    shuffle(arr) {
      const copy = arr.slice();
      for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1));
        const temp = copy[i];
        copy[i] = copy[j];
        copy[j] = temp;
      }
      return copy;
    },
    chance(p) {
      return next() < p;
    }
  };
}
