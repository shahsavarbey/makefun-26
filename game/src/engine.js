import { createRandom } from './random.js';
import { bearingDeg, clamp } from './config.js';
import {
  AIRCRAFT,
  ISLANDS,
  COURSES,
  aircraftById,
  islandById,
  courseById,
  runwayFor,
  terrainHeightAt
} from './data.js';

export function newGame(seed = 12345) {
  return {
    seed,
    screen: 'title',
    courseIdx: 0,
    aircraftIdx: 0,
    view: 'chase',
    showHowto: false,
    soundOn: true,
    autopilot: false,
    totalScore: 0,
    stars: Array(24).fill(0),
    completed: Array(24).fill(false),
    bestTimes: Array(24).fill(0),
    flights: 0,
    landings: 0,
    mouse: { x: 640, y: 360, down: false },
    message: '',
    banner: '',
    bannerT: 0,
    log: [],
    particles: [],
    floaters: [],
    flight: null,
    lastSummary: null,
    time: 0
  };
}

export function buildRings(course) {
  const rng = createRandom(course.seed);
  const fromIsland = ISLANDS[course.from];
  const toIsland = ISLANDS[course.to];
  const numRings = course.rings || 8;
  const rings = [];

  const startX = fromIsland.x;
  const startZ = fromIsland.z;
  const endX = toIsland.x;
  const endZ = toIsland.z;

  const dx = endX - startX;
  const dz = endZ - startZ;
  const routeDist = Math.sqrt(dx * dx + dz * dz);
  const nx = -dz / routeDist;
  const nz = dx / routeDist;

  for (let i = 0; i < numRings; i++) {
    const tMin = 0.14;
    const tMax = 0.86;
    const t = tMin + (i / Math.max(1, numRings - 1)) * (tMax - tMin);
    
    // Smooth lateral offset using sine/cosine from rng
    const latOffsetMax = Math.min(700, routeDist * 0.25);
    const latFactor = Math.sin(t * Math.PI * 1.5 + rng.range(0, 3)) * rng.range(0.4, 1.0);
    const lateral = latFactor * latOffsetMax;

    const rx = startX + dx * t + nx * lateral;
    const rz = startZ + dz * t + nz * lateral;

    const groundH = terrainHeightAt(rx, rz);
    
    // Alt profile 420..1150 ft with smooth variation, never below terrainHeightAt + 340
    const baseAlt = 420 + Math.sin(t * Math.PI * 2.2 + rng.range(0, 2)) * 360 + (i / numRings) * 200;
    const minAlt = groundH + 340;
    const alt = Math.max(baseAlt, minAlt);

    rings.push({
      x: rx,
      z: rz,
      alt: Math.round(alt),
      radius: 95,
      passed: false,
      index: i
    });
  }

  return rings;
}

export function startFlight(game, courseIdx, aircraftIdx) {
  game.courseIdx = courseIdx;
  game.aircraftIdx = aircraftIdx;
  game.screen = 'flying';
  game.autopilot = false;

  const course = COURSES[courseIdx] || COURSES[0];
  const aircraft = AIRCRAFT[aircraftIdx] || AIRCRAFT[0];
  const rings = buildRings(course);

  // Start airborne 1400 m behind the first ring along the route line
  const firstRing = rings[0];
  const secondRing = rings[1] || { x: course.to ? ISLANDS[course.to].x : firstRing.x, z: course.to ? ISLANDS[course.to].z : firstRing.z - 1000 };
  const rdx = secondRing.x - firstRing.x;
  const rdz = secondRing.z - firstRing.z;
  const rdist = Math.sqrt(rdx * rdx + rdz * rdz);
  const dirX = rdist > 1 ? rdx / rdist : 0;
  const dirZ = rdist > 1 ? rdz / rdist : -1;

  const startX = firstRing.x - dirX * 1400;
  const startZ = firstRing.z - dirZ * 1400;
  const startAlt = Math.max(firstRing.alt, terrainHeightAt(startX, startZ) + 380, 650);
  const heading = bearingDeg(dirX, dirZ);

    game.flight = {
      x: startX,
      z: startZ,
      alt: startAlt,
      speed: aircraft.cruise,
      throttle: 0.62,
      pitch: 0,
      roll: 0,
      heading,
      fuel: aircraft.fuel,
      hull: aircraft.hull,
      gearDown: true,
      time: 0,
      score: 0,
      ringsPassed: 0,
      nextRing: 0,
      rings,
      apPhase: 'rings',
      apSign: 0,
      wind: course.wind,
      windDir: course.windDir,
      traffic: generateTraffic(game.seed + courseIdx * 100, course),
      trail: [],
      grounded: false,
      lastRingTime: -99,
      trailTimer: 0
    };

  game.message = course.blurb || `Course ${courseIdx + 1}: ${course.name}`;
  game.banner = `COURSE ${courseIdx + 1}: ${course.name.toUpperCase()}`;
  game.bannerT = 2.2;
  game.flights++;

  game.log = [];
  addLog(game, `Course: ${course.name} (${course.rings} rings, Wind ${course.wind}kts @ ${course.windDir}°).`);
  addLog(game, `Aircraft: ${aircraft.name} (${aircraft.kind}, Cruise ${aircraft.cruise}kts).`);
  addLog(game, `Takeoff successful. Route loaded. Good luck, pilot!`);

  return game;
}

function generateTraffic(seed, course) {
  const rng = createRandom(seed);
  const list = [];
  const fromIsland = ISLANDS[course.from];
  const colors = ['#ef233c', '#00b4a2', '#ffb703', '#ff5d8f', '#ffffff'];

  for (let i = 0; i < 5; i++) {
    const angle = rng.range(0, Math.PI * 2);
    const dist = rng.range(600, 1800);
    const x = fromIsland.x + Math.cos(angle) * dist;
    const z = fromIsland.z + Math.sin(angle) * dist;
    const kind = rng.chance(0.3) ? 'balloon' : 'plane';
    list.push({
      x,
      z,
      alt: rng.range(500, 1400),
      heading: rng.range(0, 359),
      speed: kind === 'balloon' ? 18 : rng.range(90, 150),
      kind,
      color: colors[i % colors.length],
      orbitAngle: angle,
      orbitDist: dist,
      orbitCenter: { x: fromIsland.x, z: fromIsland.z }
    });
  }
  return list;
}

export function currentCourse(game) {
  return COURSES[game.courseIdx] || COURSES[0];
}

export function currentAircraft(game) {
  return AIRCRAFT[game.aircraftIdx] || AIRCRAFT[0];
}

export function nextTarget(game) {
  const f = game.flight;
  if (!f) return { x: 0, z: 0, alt: 500, kind: 'ring', label: 'Start' };

  if (f.nextRing < f.rings.length) {
    const r = f.rings[f.nextRing];
    return {
      x: r.x,
      z: r.z,
      alt: r.alt,
      kind: 'ring',
      label: `Ring ${f.nextRing + 1}/${f.rings.length}`
    };
  }

  const course = currentCourse(game);
  const destIsland = ISLANDS[course.to] || ISLANDS[0];
  const rw = runwayFor(destIsland);
  return {
    x: rw.x,
    z: rw.z,
    alt: rw.elevation + 6,
    kind: 'runway',
    label: `${destIsland.name} Runway`
  };
}

export function distanceTo(game, target) {
  const f = game.flight;
  if (!f) return 0;
  const dx = target.x - f.x;
  const dz = target.z - f.z;
  return Math.sqrt(dx * dx + dz * dz);
}

export function bearingTo(game, target) {
  const f = game.flight;
  if (!f) return 0;
  const dx = target.x - f.x;
  const dz = target.z - f.z;
  return bearingDeg(dx, dz);
}

export function autopilotInput(game) {
  const f = game.flight;
  if (!f) return { pitch: 0, roll: 0, throttleDelta: 0, brake: false, boost: false };

  const aircraft = currentAircraft(game);
  if (!f.apPhase) f.apPhase = 'rings';

  const course = currentCourse(game);
  const destIsland = ISLANDS[course.to] || ISLANDS[0];
  const rw = runwayFor(destIsland);
  const h = (rw.heading * Math.PI) / 180;

  function steerTo(tx, tz, targetAltVal, desiredSpeed) {
    const dx = tx - f.x;
    const dz = tz - f.z;
    const brg = bearingDeg(dx, dz);
    let errHead = brg - f.heading;
    while (errHead > 180) errHead -= 360;
    while (errHead < -180) errHead += 360;

    let rollInput = clamp(errHead / 32, -1, 1);
    if (Math.abs(errHead) < 15) {
      rollInput *= (Math.abs(errHead) / 15);
    }

    if (f.apPhase !== 'final') {
      targetAltVal = Math.max(targetAltVal, terrainHeightAt(f.x, f.z) + 300);
    }

    const altErr = targetAltVal - f.alt;
    let pitchInput;
    if (f.apPhase === 'final') {
      pitchInput = altErr < -140 ? clamp(-0.10 + altErr / 220, -0.72, 0.5) : clamp(-0.10 + altErr / 220, -0.42, 0.5);
    } else {
      pitchInput = clamp(0.16 + altErr / 300, -0.55, 0.45);
    }

    const desiredThrottle = clamp(desiredSpeed / aircraft.maxSpeed, 0.15, 1);
    const throttleDelta = clamp((desiredThrottle - f.throttle) * 3, -1, 1);
    const brake = f.speed > desiredSpeed + 35;

    return { pitch: pitchInput, roll: rollInput, throttleDelta, brake, boost: false };
  }

  if (f.apPhase === 'rings') {
    if (f.nextRing < f.rings.length) {
      const ring = f.rings[f.nextRing];
      return steerTo(ring.x, ring.z, ring.alt, aircraft.cruise);
    } else {
      f.apPhase = 'fix';
      f.apSign = 0;
    }
  }

  if (f.apPhase === 'fix') {
    const rdx = f.x - rw.x;
    const rdz = f.z - rw.z;
    if (!f.apSign) {
      const along = rdx * Math.sin(h) - rdz * Math.cos(h);
      f.apSign = along >= 0 ? 1 : -1;
    }
    const eh = rw.heading + (f.apSign > 0 ? 180 : 0);
    const ehRad = (eh * Math.PI) / 180;
    const edirX = Math.sin(ehRad);
    const edirZ = -Math.cos(ehRad);
    const fixX = rw.x - edirX * 1700;
    const fixZ = rw.z - edirZ * 1700;

    const distFix = Math.sqrt((fixX - f.x) ** 2 + (fixZ - f.z) ** 2);
    if (distFix < 700) {
      f.apPhase = 'final';
    }

    return steerTo(fixX, fixZ, rw.elevation + 620, Math.max(aircraft.stall + 45, 125));
  }

  if (f.apPhase === 'final') {
    const rdx = f.x - rw.x;
    const rdz = f.z - rw.z;
    const eh = rw.heading + (f.apSign > 0 ? 180 : 0);
    const ehRad = (eh * Math.PI) / 180;
    const edirX = Math.sin(ehRad);
    const edirZ = -Math.cos(ehRad);

    const alongE = rdx * edirX + rdz * edirZ;
    const crossE = rdx * Math.cos(ehRad) + rdz * Math.sin(ehRad);

    let errHead = eh - f.heading;
    while (errHead > 180) errHead -= 360;
    while (errHead < -180) errHead += 360;

    if ((alongE > 450 && !f.grounded && f.alt > rw.elevation + 120) || (alongE > -700 && Math.abs(errHead) > 75)) {
      f.apPhase = 'fix';
      f.apSign = 0;
      const fixX = rw.x - edirX * 1700;
      const fixZ = rw.z - edirZ * 1700;
      return steerTo(fixX, fixZ, rw.elevation + 620, Math.max(aircraft.stall + 45, 125));
    }

    let aimX, aimZ;
    if (Math.abs(crossE) <= 40) {
      aimX = rw.x + edirX * 350;
      aimZ = rw.z + edirZ * 350;
    } else {
      const alongTarget = alongE + 340;
      aimX = rw.x + edirX * alongTarget;
      aimZ = rw.z + edirZ * alongTarget;
    }

    const thresholdX = rw.x - edirX * 150;
    const thresholdZ = rw.z - edirZ * 150;

    const remaining = Math.max(0, -150 - alongE);
    let targetAlt = rw.elevation + clamp(remaining * 0.30, 14, 620);
    if (Math.abs(crossE) > 200) {
      targetAlt = Math.max(targetAlt, terrainHeightAt(f.x, f.z) + 220);
    } else if (alongE < -650) {
      targetAlt = Math.max(targetAlt, terrainHeightAt(f.x, f.z) + 150);
    }
    const desiredSpeed = Math.max(aircraft.stall + 26, 102);

    let result = steerTo(aimX, aimZ, targetAlt, desiredSpeed);
    if (alongE > -450) {
      const wrapDeg = (deg) => {
        let d = deg;
        while (d > 180) d -= 360;
        while (d < -180) d += 360;
        return d;
      };
      result.roll = clamp(wrapDeg(eh - f.heading) / 40, -0.3, 0.3);
    }
    result.roll = clamp(result.roll, -0.7, 0.7);
    return result;
  }

  return { pitch: 0, roll: 0, throttleDelta: 0, brake: false, boost: false };
}

export function updateGame(game, dt, inputRaw) {
  const events = [];
  game.time += dt;

  if (game.bannerT > 0) {
    game.bannerT -= dt;
    if (game.bannerT < 0) game.bannerT = 0;
  }

  // Update floaters
  for (let i = game.floaters.length - 1; i >= 0; i--) {
    let fl = game.floaters[i];
    fl.y -= dt * 25;
    fl.life -= dt;
    if (fl.life <= 0) {
      game.floaters.splice(i, 1);
    }
  }

  // Update particles
  for (let i = game.particles.length - 1; i >= 0; i--) {
    let p = game.particles[i];
    p.x += p.vx * dt;
    p.z += p.vz * dt;
    p.alt += p.vy * dt;
    p.life -= dt;
    if (p.life <= 0) {
      game.particles.splice(i, 1);
    }
  }

  if (game.screen !== 'flying' || !game.flight) {
    return events;
  }

  const f = game.flight;
  f.time += dt;
  const aircraft = currentAircraft(game);
  const course = currentCourse(game);

  let input = inputRaw;
  if (game.autopilot) {
    input = autopilotInput(game);
  }

  // Traffic update
  for (let i = 0; i < f.traffic.length; i++) {
    const tr = f.traffic[i];
    if (tr.kind === 'balloon') {
      tr.alt += Math.sin(game.time + i) * dt * 2;
      tr.heading += dt * 5;
    } else {
      tr.orbitAngle += dt * 0.08;
      tr.x = tr.orbitCenter.x + Math.cos(tr.orbitAngle) * tr.orbitDist;
      tr.z = tr.orbitCenter.z + Math.sin(tr.orbitAngle) * tr.orbitDist;
      tr.heading = (tr.orbitAngle * 180) / Math.PI + 90;
    }
  }

  // Ground check
  let groundAlt = terrainHeightAt(f.x, f.z);

  if (f.grounded) {
    f.speed = Math.max(0, f.speed - 30 * dt);
    f.pitch = 0;
    f.roll = 0;
    f.alt = groundAlt + 6;

    if (input.throttleDelta > 0 && f.throttle > 0.75 && f.speed > aircraft.stall + 15) {
      f.grounded = false;
      f.alt += 30;
      events.push('takeoff');
      addLog(game, 'Airborne again!');
    } else if (f.speed <= 1) {
      // Check if destination runway reached and all rings passed
      const destIsland = ISLANDS[course.to];
      const rw = runwayFor(destIsland);
      const distRw = Math.sqrt((f.x - rw.x) ** 2 + (f.z - rw.z) ** 2);
      if (f.nextRing >= f.rings.length && distRw < 1200) {
        game.landings++;
        events.push('complete');
        completeFlight(game);
        return events;
      }
    }

    return events;
  }

  // Flight physics
  const targetRoll = input.roll * 58;
  f.roll += (targetRoll - f.roll) * Math.min(1, dt * 5);

  const turnFactor = (f.speed / Math.max(50, aircraft.cruise));
  f.heading += (f.roll / 58) * aircraft.turn * dt * turnFactor;
  while (f.heading < 0) f.heading += 360;
  while (f.heading >= 360) f.heading -= 360;

  const targetPitch = input.pitch * 16;
  f.pitch += (targetPitch - f.pitch) * Math.min(1, dt * 5);

  let thDelta = (input.throttleDelta || 0) * 0.55 * dt;
  f.throttle = clamp(f.throttle + thDelta, 0, 1);

  let targetSpeed = f.throttle * aircraft.maxSpeed;
  if (input.brake) targetSpeed *= 0.55;
  if (input.boost) targetSpeed *= 1.18;

  let accelRate = aircraft.accel * 12;
  if (f.speed < targetSpeed) {
    f.speed = Math.min(targetSpeed, f.speed + accelRate * dt);
  } else {
    f.speed = Math.max(targetSpeed, f.speed - accelRate * 1.5 * dt);
  }

  // Climbing slows speed, diving accelerates
  f.speed -= f.pitch * 1.1 * dt;

  // Stall check
  if (f.speed < aircraft.stall) {
    f.pitch = Math.max(-25, f.pitch - 15 * dt);
    f.alt -= 35 * dt;
    game.message = 'STALL WARNING - LOWER NOSE!';
    events.push('stall');
    if (Math.floor(f.time * 2) !== Math.floor((f.time - dt) * 2) && (Math.floor(f.time * 2) % 3 === 0)) {
      addLog(game, 'Warning: Stall! Pitch nose down to recover airspeed.');
    }
  }

  // Vertical speed ft/s
  let vspeed = Math.sin((f.pitch * Math.PI) / 180) * f.speed * 1.55 * (aircraft.climb / 1.1) + clamp(f.speed - aircraft.cruise, -40, 40) * 0.12;
  f.alt += vspeed * dt;
  f.alt = clamp(f.alt, 0, 3200);

  // Horizontal velocity & wind
  const radH = (f.heading * Math.PI) / 180;
  const spdMps = f.speed * 0.514444;
  let vx = Math.sin(radH) * spdMps;
  let vz = -Math.cos(radH) * spdMps;

  const windMps = f.wind * 0.514444;
  const windRad = ((f.windDir + 180) * Math.PI) / 180;
  vx += Math.sin(windRad) * windMps * 0.6;
  vz += -Math.cos(windRad) * windMps * 0.6;

  f.x += vx * dt;
  f.z += vz * dt;

  // Ground check
  groundAlt = terrainHeightAt(f.x, f.z);
  if (f.alt < groundAlt + 6) {
    if (vspeed > 3) {
      f.alt = groundAlt + 6;
    }
  }

  // Fuel consumption
  const prevFuel = f.fuel;
  let fuelBurn = dt * (0.16 + f.throttle * 0.5 + (input.boost ? 0.5 : 0)) * (68 / aircraft.fuel);
  f.fuel -= fuelBurn;
  if (f.fuel <= 0) {
    f.fuel = 0;
    f.throttle = 0;
    game.message = 'OUT OF FUEL - GLIDE!';
    if (prevFuel > 0) {
      events.push('warning');
    }
  }

  // Out of bounds check
  if (Math.abs(f.x) > 10500 || Math.abs(f.z) > 9000) {
    game.message = 'Turn back to the archipelago!';
    events.push('warning');
    f.heading += (f.x > 0 ? -45 : 45) * dt;
  }

  // Trail particles
  f.trailTimer += dt;
  if (f.trailTimer >= 0.05) {
    f.trailTimer = 0;
    f.trail.push({ x: f.x, z: f.z, alt: f.alt, life: 3.5 });
    if (f.trail.length > 120) f.trail.shift();
  }

  for (let i = f.trail.length - 1; i >= 0; i--) {
    f.trail[i].life -= dt;
    if (f.trail[i].life <= 0) f.trail.splice(i, 1);
  }

  // Ring check
  if (f.nextRing < f.rings.length) {
    const ring = f.rings[f.nextRing];
    const dx = ring.x - f.x;
    const dz = ring.z - f.z;
    const dAlt = ring.alt - f.alt;
    const dist3d = Math.sqrt(dx * dx + dz * dz + (dAlt * 0.3) ** 2);

    if (dist3d < ring.radius + 35) {
      ring.passed = true;
      f.ringsPassed++;
      f.nextRing++;
      const timeSinceLast = f.time - f.lastRingTime;
      f.lastRingTime = f.time;
      const pts = Math.round(250 + Math.max(0, 150 - timeSinceLast * 4));
      f.score += pts;

      game.banner = `RING ${f.nextRing}/${f.rings.length} +${pts}`;
      game.bannerT = 1.8;
      events.push('ring');

      addLog(game, `Passed Ring ${f.nextRing}/${f.rings.length}! +${pts} pts.`);
      addHubParticles(game, f.x, f.alt, f.z, '#ffb703', 25);
      addFloater(game, 640, 240, `+${pts} RING`, '#ffb703');
    } else if (dist3d < ring.radius + 90) {
      game.message = 'Thread the glowing ring!';
    }
  }

  // Ground / Runway collision check
  const groundAltCollision = terrainHeightAt(f.x, f.z);
  if (f.alt <= groundAltCollision + 6 && vspeed <= 3) {
    const destIsland = ISLANDS[course.to];
    const rw = runwayFor(destIsland);
    const onRunwayCheck = onRunway(game, destIsland);
    const gentle = f.speed < 165 && f.pitch > -9 && Math.abs(f.roll) < 26;

    if (onRunwayCheck && gentle) {
      f.grounded = true;
      f.alt = groundAltCollision + 6;
      f.pitch = 0;
      f.roll = 0;
      events.push('landed');
      game.landings++;
      addLog(game, `Landed safely at ${destIsland.name} runway.`);
      addFloater(game, 640, 200, 'SAFE LANDING', '#37c94e');

      if (f.nextRing >= f.rings.length) {
        completeFlight(game);
        events.push('complete');
      }
    } else {
      // Crash or ditch
      f.hull -= Math.round(f.speed * 0.4 + Math.abs(vspeed) * 0.3);
      if (groundAltCollision === 0) {
        crashFlight(game, 'You ditched in the lagoon.');
        events.push('crashed');
      } else if (f.hull <= 0) {
        crashFlight(game, 'Aircraft hull failure.');
        events.push('crashed');
      } else {
        crashFlight(game, 'Hard impact with terrain.');
        events.push('crashed');
      }
    }
  } else if (f.hull <= 0) {
    crashFlight(game, 'Critical structural failure.');
    events.push('crashed');
  }

  return events;
}

function onRunway(game, island) {
  const f = game.flight;
  if (!f) return false;
  const rw = runwayFor(island);
  const rdx = f.x - rw.x;
  const rdz = f.z - rw.z;
  const h = (rw.heading * Math.PI) / 180;
  const along = rdx * Math.sin(h) - rdz * Math.cos(h);
  const cross = rdx * Math.cos(h) + rdz * Math.sin(h);

  return Math.abs(along) <= rw.length / 2 + 160 && Math.abs(cross) <= rw.width / 2 + 115;
}

export function completeFlight(game) {
  game.screen = 'complete';
  const f = game.flight;
  const course = currentCourse(game);
  const aircraft = currentAircraft(game);

  const parTime = course.parTime;
  const time = f.time;
  const allRings = f.ringsPassed >= f.rings.length;
  const hullPct = (f.hull / aircraft.hull) * 100;

  let stars = 1;
  if (allRings && time <= parTime && hullPct >= 55) {
    stars = 3;
  } else if (time <= parTime * 1.35) {
    stars = 2;
  }

  const ringScore = f.score;
  const timeBonus = Math.max(0, Math.round((parTime - time) * 12));
  const hullBonus = Math.round(f.hull * 4);
  const fuelBonus = Math.round(f.fuel * 3);
  const landingBonus = 500;
  const total = ringScore + timeBonus + hullBonus + fuelBonus + landingBonus;

  game.totalScore += total;
  if (stars > game.stars[game.courseIdx]) {
    game.stars[game.courseIdx] = stars;
  }
  game.completed[game.courseIdx] = true;

  if (game.bestTimes[game.courseIdx] === 0 || time < game.bestTimes[game.courseIdx]) {
    game.bestTimes[game.courseIdx] = Math.round(time);
  }

  game.lastSummary = {
    result: 'complete',
    courseIdx: game.courseIdx,
    aircraftIdx: game.aircraftIdx,
    time: Math.round(time),
    parTime,
    rings: f.ringsPassed,
    ringsTotal: f.rings.length,
    score: total,
    stars,
    hull: Math.round(f.hull),
    fuel: Math.round(f.fuel),
    breakdown: {
      ringScore,
      timeBonus,
      hullBonus,
      fuelBonus,
      landingBonus,
      total
    }
  };

  game.banner = 'MISSION COMPLETE';
  game.bannerT = 3.0;

  addLog(game, `Mission Complete! Course ${course.name} finished in ${Math.round(time)}s with ${stars} stars. Score: ${total}`);
  addHubParticles(game, f.x, f.alt, f.z, '#ffb703', 60);
}

export function crashFlight(game, reason) {
  game.screen = 'crashed';
  const f = game.flight;
  const course = currentCourse(game);

  game.lastSummary = {
    result: 'crashed',
    reason,
    courseIdx: game.courseIdx,
    aircraftIdx: game.aircraftIdx,
    time: f ? Math.round(f.time) : 0,
    rings: f ? f.ringsPassed : 0,
    ringsTotal: f ? f.rings.length : course.rings,
    score: f ? f.score : 0,
    stars: 0
  };

  game.banner = 'FLIGHT OVER';
  game.bannerT = 3.0;

  if (f) {
    addHubParticles(game, f.x, f.alt, f.z, '#ef233c', 40);
  }
  addLog(game, `Flight Crashed: ${reason}`);
}

export function addLog(game, text) {
  game.log.unshift({ text, time: Math.round(game.time) });
  if (game.log.length > 9) {
    game.log.pop();
  }
}

export function addFloater(game, x, y, text, color = '#ffffff') {
  game.floaters.push({
    x,
    y,
    text,
    color,
    life: 1.8
  });
}

function addHubParticles(game, x, alt, z, color, count) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const spd = Math.random() * 120 + 30;
    game.particles.push({
      x,
      z,
      alt,
      vx: Math.cos(angle) * spd,
      vz: Math.sin(angle) * spd,
      vy: Math.random() * 80 - 20,
      life: Math.random() * 1.5 + 0.8,
      color
    });
  }
}

export function serializeGame(game) {
  return JSON.stringify({
    courseIdx: game.courseIdx,
    aircraftIdx: game.aircraftIdx,
    view: game.view,
    soundOn: game.soundOn,
    totalScore: game.totalScore,
    stars: game.stars,
    completed: game.completed,
    bestTimes: game.bestTimes,
    flights: game.flights,
    landings: game.landings
  });
}

export function deserializeGame(jsonStr, seed = 12345) {
  const game = newGame(seed);
  try {
    const data = JSON.parse(jsonStr);
    if (typeof data.courseIdx === 'number') game.courseIdx = data.courseIdx;
    if (typeof data.aircraftIdx === 'number') game.aircraftIdx = data.aircraftIdx;
    if (typeof data.view === 'string') game.view = data.view;
    if (typeof data.soundOn === 'boolean') game.soundOn = data.soundOn;
    if (typeof data.totalScore === 'number') game.totalScore = data.totalScore;
    if (Array.isArray(data.stars) && data.stars.length === 24) game.stars = data.stars;
    if (Array.isArray(data.completed) && data.completed.length === 24) game.completed = data.completed;
    if (Array.isArray(data.bestTimes) && data.bestTimes.length === 24) game.bestTimes = data.bestTimes;
    if (typeof data.flights === 'number') game.flights = data.flights;
    if (typeof data.landings === 'number') game.landings = data.landings;
  } catch (e) {
    // fallback to new game
  }
  return game;
}
