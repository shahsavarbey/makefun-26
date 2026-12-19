import { bearingDeg, clamp } from './config.js';
import { newGame, startFlight, completeFlight, crashFlight, buildRings } from './engine.js';
import { COURSES, ISLANDS, AIRCRAFT, runwayFor } from './data.js';

function richGame(game) {
  game.totalScore = 48250;
  game.flights = 31;
  game.landings = 19;
  game.courseIdx = 7;
  game.aircraftIdx = 2;
  for (let i = 0; i < 9; i++) {
    game.completed[i] = true;
    game.stars[i] = (i % 2 === 0) ? 3 : 2;
    game.bestTimes[i] = COURSES[i].parTime - 12;
  }
  return game;
}

export function stageShot(name, game) {
  richGame(game);
  const course = COURSES[7];
  const aircraft = AIRCRAFT[2];

  if (name === 'cover') {
    startFlight(game, 7, 2);
    // Mid-flight: mark rings 0..3 passed, ringsPassed=4, nextRing=4
    const rings = game.flight.rings;
    for (let i = 0; i < 4 && i < rings.length; i++) {
      rings[i].passed = true;
    }
    game.flight.ringsPassed = 4;
    game.flight.nextRing = 4;
    game.flight.score = 3860;
    game.flight.time = 96;
    game.flight.fuel = aircraft.fuel * 0.71;
    game.flight.hull = aircraft.hull * 0.88;
    game.flight.throttle = 0.78;
    game.flight.gearDown = false;
    game.view = 'chase';
    game.screen = 'flying';
    game.time = 12.5;

    // Position plane 780 m before ring 4 along direction ring4->ring5
    const r4 = rings[4] || rings[3];
    const r5 = rings[5] || rings[4];
    const rdx = r5.x - r4.x;
    const rdz = r5.z - r4.z;
    const rdist = Math.sqrt(rdx * rdx + rdz * rdz);
    const dirX = rdist > 1 ? rdx / rdist : 0;
    const dirZ = rdist > 1 ? rdz / rdist : -1;

    game.flight.x = r4.x - dirX * 780;
    game.flight.z = r4.z - dirZ * 780;
    game.flight.alt = r4.alt - 40;
    game.flight.heading = bearingDeg(dirX, dirZ);
    game.flight.speed = 168;
    game.flight.pitch = 3;
    game.flight.roll = -9;

    game.banner = 'RING 5 OF ' + rings.length + ' - THREAD IT!';
    game.bannerT = 1.6;
    game.message = 'Next ring 0.78 km - climb through the gold gate';
    game.floaters = [{ x: 580, y: 240, text: '+420', color: '#ffb703', life: 1.5 }];
    game.particles = [{ x: r4.x, z: r4.z, alt: r4.alt, vx: 10, vz: 10, vy: 5, life: 1.0, color: '#ffb703' }];
  } else if (name === 'title') {
    game.screen = 'title';
    game.showHowto = false;
    game.flight = null;
    game.view = 'chase';
  } else if (name === 'approach') {
    startFlight(game, 7, 2);
    const rings = game.flight.rings;
    for (let i = 0; i < rings.length; i++) {
      rings[i].passed = true;
    }
    game.flight.ringsPassed = rings.length;
    game.flight.nextRing = rings.length;
    game.flight.score = 5940;
    game.flight.time = 171;
    game.flight.fuel = aircraft.fuel * 0.54;
    game.flight.hull = aircraft.hull * 0.92;
    game.flight.throttle = 0.42;
    game.flight.gearDown = true;
    game.view = 'cockpit';
    game.screen = 'flying';
    game.time = 20.25;

    const destIsland = ISLANDS[course.to];
    const rw = runwayFor(destIsland);
    const radHeading = (rw.heading * Math.PI) / 180;
    const sinH = Math.sin(radHeading);
    const cosH = Math.cos(radHeading);

    game.flight.x = rw.x - sinH * 1750;
    game.flight.z = rw.z + cosH * 1750;
    game.flight.alt = rw.elevation + 480;
    game.flight.heading = rw.heading;
    game.flight.speed = 112;
    game.flight.pitch = -3;
    game.flight.roll = 2;

    game.banner = 'FINAL APPROACH - GEAR DOWN';
    game.bannerT = 1.6;
    game.message = 'Final approach 1.75 km - line up with the runway, flare gently, touch down under 165 kt';
  } else if (name === 'complete') {
    startFlight(game, 7, 2);
    const rings = game.flight.rings;
    for (let i = 0; i < rings.length; i++) {
      rings[i].passed = true;
    }
    game.flight.ringsPassed = rings.length;
    game.flight.nextRing = rings.length;
    game.flight.time = 168;
    game.flight.score = 8420;
    game.flight.hull = aircraft.hull * 0.92;
    game.flight.fuel = aircraft.fuel * 0.54;
    game.view = 'chase';
    game.time = 30.5;

    const destIsland = ISLANDS[course.to];
    game.flight.x = destIsland.x;
    game.flight.z = destIsland.z - 400;
    game.flight.alt = 700;
    game.flight.heading = 0;

    game.screen = 'complete';
    game.lastSummary = {
      result: 'complete',
      courseIdx: 7,
      aircraftIdx: 2,
      time: 168,
      parTime: course.parTime,
      rings: rings.length,
      ringsTotal: rings.length,
      score: 8420,
      stars: 3,
      hull: Math.round(game.flight.hull),
      fuel: Math.round(game.flight.fuel),
      breakdown: {
        ringScore: 4200,
        timeBonus: 1440,
        hullBonus: 1280,
        fuelBonus: 500,
        landingBonus: 1000,
        total: 8420
      }
    };
    game.stars[7] = 3;
    game.completed[7] = true;
    game.banner = '';
  }
  return game;
}
