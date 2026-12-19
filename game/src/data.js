import { createRandom } from './random.js';

export const AIRCRAFT = [
  {
    id: 'prop-racer',
    name: 'Sky Flash',
    kind: 'Prop Racer',
    seats: 1,
    cargoKg: 120,
    maxSpeed: 210,
    cruise: 165,
    accel: 1.35,
    turn: 36,
    climb: 1.2,
    fuel: 85,
    hull: 95,
    stall: 52,
    color: '#ef233c',
    color2: '#d90429',
    accent: '#ffb703',
    blurb: 'Agile red racer built for lightning-fast slalom hops and sharp banking turns.'
  },
  {
    id: 'teal-seaplane',
    name: 'Azure Float',
    kind: 'Seaplane',
    seats: 4,
    cargoKg: 450,
    maxSpeed: 155,
    cruise: 125,
    accel: 1.05,
    turn: 28,
    climb: 1.0,
    fuel: 120,
    hull: 130,
    stall: 46,
    color: '#00b4a2',
    color2: '#008075',
    accent: '#35b6ff',
    blurb: 'Sturdy teal floatplane crafted for coastal island hopping and calm water arrivals.'
  },
  {
    id: 'big-airliner',
    name: 'Archipelago Airliner',
    kind: 'Heavy Transport',
    seats: 32,
    cargoKg: 3500,
    maxSpeed: 240,
    cruise: 195,
    accel: 0.82,
    turn: 22,
    climb: 0.85,
    fuel: 160,
    hull: 160,
    stall: 66,
    color: '#ffffff',
    color2: '#fb8500',
    accent: '#0b2a4a',
    blurb: 'Spacious white and orange airliner designed for grand inter-island passenger tours.'
  },
  {
    id: 'purple-dart',
    name: 'Vortex Dart',
    kind: 'Jet Fighter',
    seats: 1,
    cargoKg: 80,
    maxSpeed: 260,
    cruise: 215,
    accel: 1.65,
    turn: 42,
    climb: 1.5,
    fuel: 75,
    hull: 80,
    stall: 68,
    color: '#7b2cbf',
    color2: '#5a189a',
    accent: '#ff5d8f',
    blurb: 'Sleek purple jet packing extreme top speed and razor-sharp agility at high altitudes.'
  },
  {
    id: 'green-bush',
    name: 'Forest Hopper',
    kind: 'Bush Plane',
    seats: 3,
    cargoKg: 600,
    maxSpeed: 145,
    cruise: 115,
    accel: 1.25,
    turn: 34,
    climb: 1.3,
    fuel: 100,
    hull: 140,
    stall: 42,
    color: '#37c94e',
    color2: '#178a3c',
    accent: '#ffe3a3',
    blurb: 'Rugged green utility aircraft with incredible STOL capability and tough landing gear.'
  },
  {
    id: 'pink-aerobatic',
    name: 'Sakura Stunt',
    kind: 'Aerobatic Biplane',
    seats: 1,
    cargoKg: 90,
    maxSpeed: 175,
    cruise: 140,
    accel: 1.4,
    turn: 40,
    climb: 1.25,
    fuel: 70,
    hull: 90,
    stall: 45,
    color: '#ff5d8f',
    color2: '#c9184a',
    accent: '#ffb703',
    blurb: 'Vibrant pink biplane built for sensational barrel rolls, loops, and precision gates.'
  },
  {
    id: 'yellow-cargo',
    name: 'Sun Cargo',
    kind: 'Cargo Hauler',
    seats: 2,
    cargoKg: 2200,
    maxSpeed: 160,
    cruise: 130,
    accel: 0.95,
    turn: 25,
    climb: 0.95,
    fuel: 140,
    hull: 150,
    stall: 58,
    color: '#ffb703',
    color2: '#fb8500',
    accent: '#12304a',
    blurb: 'Heavy-duty yellow cargo carrier with massive payload capacity for supply runs.'
  },
  {
    id: 'silver-comet',
    name: 'Azure Comet',
    kind: 'Comet Jet',
    seats: 6,
    cargoKg: 850,
    maxSpeed: 250,
    cruise: 205,
    accel: 1.45,
    turn: 32,
    climb: 1.4,
    fuel: 130,
    hull: 110,
    stall: 60,
    color: '#35b6ff',
    color2: '#0b6fd6',
    accent: '#ffffff',
    blurb: 'Smooth silver-blue jet combining effortless high-speed cruise with executive comfort.'
  }
];

export const ISLANDS = [
  {
    id: 'harborlight',
    name: 'Harborlight',
    x: 120,
    z: -180,
    radius: 1800,
    height: 620,
    type: 'harbor',
    sand: '#ffe3a3',
    grass: '#37c94e',
    peak: ['#d5bdaf', '#e3d5ca', '#f5ebe0'],
    town: 38,
    trees: 120,
    lighthouse: true,
    runwayHeading: 45,
    seed: 101
  },
  {
    id: 'azure-cay',
    name: 'Azure Cay',
    x: -2400,
    z: -1900,
    radius: 1200,
    height: 380,
    type: 'lagoon',
    sand: '#ffe5b4',
    grass: '#38b000',
    peak: ['#90e0ef', '#00b4d8', '#0077b6'],
    town: 16,
    trees: 85,
    lighthouse: false,
    runwayHeading: 120,
    seed: 102
  },
  {
    id: 'coral-bay',
    name: 'Coral Bay',
    x: 3200,
    z: -2100,
    radius: 1400,
    height: 440,
    type: 'coral',
    sand: '#ffdfba',
    grass: '#2ec4b6',
    peak: ['#ffb703', '#fb8500', '#e07a5f'],
    town: 22,
    trees: 95,
    lighthouse: true,
    runwayHeading: 190,
    seed: 103
  },
  {
    id: 'palmira',
    name: 'Palmira',
    x: -1600,
    z: 2200,
    radius: 1500,
    height: 510,
    type: 'palm',
    sand: '#f3c68f',
    grass: '#55a630',
    peak: ['#e9c46a', '#f4a261', '#e76f51'],
    town: 28,
    trees: 150,
    lighthouse: false,
    runwayHeading: 85,
    seed: 104
  },
  {
    id: 'gull-rock',
    name: 'Gull Rock',
    x: 4800,
    z: 1100,
    radius: 950,
    height: 290,
    type: 'pine',
    sand: '#e0a96d',
    grass: '#2b9348',
    peak: ['#6c757d', '#495057', '#343a40'],
    town: 8,
    trees: 60,
    lighthouse: true,
    runwayHeading: 310,
    seed: 105
  },
  {
    id: 'sapphire-isle',
    name: 'Sapphire Isle',
    x: -4500,
    z: -300,
    radius: 1600,
    height: 720,
    type: 'pine',
    sand: '#e9edc9',
    grass: '#38a3a5',
    peak: ['#22577a', '#38a3a5', '#57cc99'],
    town: 24,
    trees: 130,
    lighthouse: false,
    runwayHeading: 15,
    seed: 106
  },
  {
    id: 'turtle-cove',
    name: 'Turtle Cove',
    x: 1800,
    z: 3600,
    radius: 1350,
    height: 410,
    type: 'lagoon',
    sand: '#faedcd',
    grass: '#606c38',
    peak: ['#dda15e', '#bc6c25', '#9b5de5'],
    town: 18,
    trees: 100,
    lighthouse: false,
    runwayHeading: 270,
    seed: 107
  },
  {
    id: 'ember-peak',
    name: 'Ember Peak',
    x: -850,
    z: -4200,
    radius: 1900,
    height: 950,
    type: 'volcano',
    sand: '#d4a373',
    grass: '#7f4f24',
    peak: ['#9b2226', '#ae2012', '#bb3e03'],
    town: 12,
    trees: 45,
    lighthouse: false,
    runwayHeading: 220,
    seed: 108
  },
  {
    id: 'lagoon-verde',
    name: 'Lagoon Verde',
    x: 4100,
    z: -4100,
    radius: 1250,
    height: 350,
    type: 'lagoon',
    sand: '#fefae0',
    grass: '#588157',
    peak: ['#3a5a40', '#344e41', '#283618'],
    town: 14,
    trees: 80,
    lighthouse: false,
    runwayHeading: 90,
    seed: 109
  },
  {
    id: 'pearl-shoal',
    name: 'Pearl Shoal',
    x: -5200,
    z: 3800,
    radius: 1100,
    height: 310,
    type: 'coral',
    sand: '#fff1c1',
    grass: '#70e000',
    peak: ['#007f5f', '#2b9348', '#55a630'],
    town: 10,
    trees: 70,
    lighthouse: true,
    runwayHeading: 140,
    seed: 110
  },
  {
    id: 'windward',
    name: 'Windward',
    x: -3200,
    z: 4600,
    radius: 1450,
    height: 560,
    type: 'palm',
    sand: '#ffd166',
    grass: '#06d6a0',
    peak: ['#118ab2', '#073b4c', '#ef476f'],
    town: 20,
    trees: 115,
    lighthouse: false,
    runwayHeading: 330,
    seed: 111
  },
  {
    id: 'sunset-atoll',
    name: 'Sunset Atoll',
    x: 5400,
    z: 4200,
    radius: 1300,
    height: 480,
    type: 'palm',
    sand: '#ffb5a7',
    grass: '#fcd5ce',
    peak: ['#f8961e', '#f9844a', '#f3722c'],
    town: 18,
    trees: 90,
    lighthouse: true,
    runwayHeading: 60,
    seed: 112
  }
];

const COURSE_NAMES = [
  'First Light Hop',
  'Coral Slalom',
  'Volcano Circuit',
  'Harborlight Grand Tour',
  'Lagoon Leap',
  'Sapphire Crest',
  'Palmira Breeze',
  'Ember Approach',
  'Gull Rock Run',
  'Turtle Cove Glide',
  'Pearl Shoal Sprint',
  'Windward Passage',
  'Sunset Atoll Sweep',
  'Archipelago Odyssey',
  'Verde Lagoon Rally',
  'Volcano Caldera Dash',
  'Outer Reef Tour',
  'Stormy Straits Crossing',
  'Golden Horizon Run',
  'Atoll Navigator',
  'Skyline Pinnacle',
  'Mariners Beacon Quest',
  'Azure Horizon Grand Prix',
  'Ultimate Archipelago Rally'
];

function computeCourses() {
  const list = [];
  const rng = createRandom(8888);
  for (let i = 0; i < 24; i++) {
    const name = COURSE_NAMES[i];
    let from = i % ISLANDS.length;
    let to = (Math.floor(i * 1.6) + 3) % ISLANDS.length;
    if (from === to) {
      to = (to + 1) % ISLANDS.length;
    }
    const fromIsland = ISLANDS[from];
    const toIsland = ISLANDS[to];
    const dx = toIsland.x - fromIsland.x;
    const dz = toIsland.z - fromIsland.z;
    const dist = Math.sqrt(dx * dx + dz * dz);

    const rings = Math.min(14, Math.max(6, 6 + Math.floor((i / 23) * 8)));
    const cruiseSpeedMps = 140 * 0.514444;
    const flightTimeSec = dist / Math.max(30, cruiseSpeedMps);
    const parTime = Math.round(Math.max(45, flightTimeSec + rings * 8));

    const wind = Math.round(rng.range(2, 16));
    const windDir = Math.round(rng.range(0, 359));
    const weatherOptions = ['clear', 'breeze', 'golden', 'showers'];
    const weather = weatherOptions[i % weatherOptions.length];
    const reward = 500 + i * 150 + rings * 50;
    const difficulty = Math.min(5, Math.max(1, Math.floor(1 + (i / 23) * 4)));
    const seed = 5000 + i * 37;

    let blurb = `Fly from ${fromIsland.name} to ${toIsland.name} across ${rings} navigational ring gates.`;
    if (i === 0) {
      blurb = 'Gentle introductory hop between neighboring islands. Perfect for first-time pilots.';
    } else if (i === 2) {
      blurb = 'Daring circuit skirting the smoldering slopes of Ember Peak volcano.';
    } else if (i === 3) {
      blurb = 'Comprehensive grand tour visiting the central hub of Harborlight and coastal bays.';
    } else if (i === 23) {
      blurb = 'The ultimate archipelago test: endurance, precision flying, and maximum speed across distant outer atolls.';
    }

    list.push({
      id: `course-${i + 1}`,
      name,
      from,
      to,
      rings,
      parTime,
      wind,
      windDir,
      weather,
      reward,
      difficulty,
      seed,
      blurb
    });
  }
  return list;
}

export const COURSES = computeCourses();

export function aircraftById(id) {
  return AIRCRAFT.find(a => a.id === id) || AIRCRAFT[0];
}

export function islandById(id) {
  return ISLANDS.find(i => i.id === id) || ISLANDS[0];
}

export function courseById(id) {
  return COURSES.find(c => c.id === id) || COURSES[0];
}

export const AIRCRAFT_BY_ID = Object.fromEntries(AIRCRAFT.map(a => [a.id, a]));
export const ISLAND_BY_ID = Object.fromEntries(ISLANDS.map(i => [i.id, i]));
export const COURSE_BY_ID = Object.fromEntries(COURSES.map(c => [c.id, c]));

// Precompute runway data for each island
const RUNWAY_CACHE = new Map();

export function runwayFor(island) {
  if (RUNWAY_CACHE.has(island.id)) {
    return RUNWAY_CACHE.get(island.id);
  }
  const rng = createRandom(island.seed + 99);
  const angle = rng.range(0, Math.PI * 2);
  const distOffset = rng.range(0.1, 0.35) * island.radius;
  const rx = island.x + Math.cos(angle) * distOffset;
  const rz = island.z + Math.sin(angle) * distOffset;
  const heading = island.runwayHeading || 0;
  
  // Elevation based on island height & type
  let elevation = Math.round(35 + (island.seed % 45));
  if (island.type === 'volcano') {
    elevation = Math.round(80 + (island.seed % 30));
  }

  const runway = {
    x: rx,
    z: rz,
    heading,
    length: 1100,
    width: 90,
    elevation
  };
  RUNWAY_CACHE.set(island.id, runway);
  return runway;
}

export function terrainHeightAt(x, z) {
  let maxHeight = 0;

  for (let i = 0; i < ISLANDS.length; i++) {
    const isl = ISLANDS[i];
    const dx = x - isl.x;
    const dz = z - isl.z;
    const d = Math.sqrt(dx * dx + dz * dz);

    if (d < isl.radius) {
      const norm = d / isl.radius;
      const falloff = Math.pow(Math.max(0, 1 - norm * norm), 1.4);
      let h = isl.height * falloff;

      const rw = runwayFor(isl);
      const rdx = x - rw.x;
      const rdz = z - rw.z;
      const radHeading = (rw.heading * Math.PI) / 180;
      const sinH = Math.sin(radHeading);
      const cosH = Math.cos(radHeading);
      const along = rdx * sinH - rdz * cosH;
      const cross = rdx * cosH + rdz * sinH;

      let flatH = h;
      const absAlong = Math.abs(along);
      const absCross = Math.abs(cross);

      if (absAlong <= 1450 && absCross <= 680) {
        let alongT = 0;
        if (absAlong > 900) {
          alongT = (absAlong - 900) / 550;
          alongT = alongT * alongT * (3 - 2 * alongT);
        }
        let crossT = 0;
        if (absCross > 300) {
          crossT = (absCross - 300) / 380;
          crossT = crossT * crossT * (3 - 2 * crossT);
        }
        const corridorT = Math.max(alongT, crossT);
        const corridorHeight = rw.elevation * (1 - corridorT) + h * corridorT;
        flatH = Math.min(flatH, corridorHeight);
      }

      const distDisc = Math.sqrt(rdx * rdx + rdz * rdz);
      if (distDisc <= 820) {
        let discT = 0;
        if (distDisc > 460) {
          discT = (distDisc - 460) / 360;
          discT = discT * discT * (3 - 2 * discT);
        }
        const discHeight = rw.elevation * (1 - discT) + h * discT;
        flatH = Math.min(flatH, discHeight);
      }

      h = Math.min(h, flatH);

      if (h > maxHeight) {
        maxHeight = h;
      }
    }
  }

  return maxHeight;
}

export function routeDistance(course) {
  const from = ISLANDS[course.from];
  const to = ISLANDS[course.to];
  if (!from || !to) return 5000;
  const dx = to.x - from.x;
  const dz = to.z - from.z;
  return Math.sqrt(dx * dx + dz * dz);
}
