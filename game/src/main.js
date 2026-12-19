import { VIEW, SAVE_KEY, LAYOUT, inRect, clamp } from './config.js';
import { AIRCRAFT, COURSES } from './data.js';
import { newGame, startFlight, updateGame, autopilotInput, serializeGame, deserializeGame, addLog } from './engine.js';
import { createAudio } from './audio.js';
import { createInput } from './input.js';
import { drawScene } from './render.js';
import { stageShot } from './shots.js';

document.addEventListener('DOMContentLoaded', () => {
  const canvas = document.getElementById('game');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Check query parameter 'shot'
  const params = new URLSearchParams(window.location.search);
  const shotName = params.get('shot');
  const seedParam = params.get('seed');
  const seedNum = seedParam ? parseInt(seedParam, 10) : 12345;

  let game;
  try {
    const saved = localStorage.getItem(SAVE_KEY);
    game = saved ? deserializeGame(saved, seedNum) : newGame(seedNum);
  } catch (e) {
    game = newGame(seedNum);
  }

  if (shotName) {
    stageShot(shotName, game);
    drawScene(ctx, game);
    window.__shotReady = true;
    return;
  }

  game.screen = 'title';
  game.soundOn = true;

  const input = createInput(canvas);
  const audio = createAudio();

  let prevKeys = new Set();
  let lastSaveTime = 0;

  function handleClicks() {
    const clicks = input.consumeClicks();
    for (let i = 0; i < clicks.length; i++) {
      const c = clicks[i];
      if (c.up) continue;

      if (game.soundOn) {
        audio.start();
      }

      const screen = game.screen;

      if (screen === 'title') {
        if (game.showHowto) {
          game.showHowto = false;
          audio.click();
          continue;
        }

        if (inRect(c.x, c.y, LAYOUT.BUTTONS.fly)) {
          audio.click();
          audio.start();
          startFlight(game, game.courseIdx || 0, game.aircraftIdx || 0);
          audio.takeoff();
        } else if (inRect(c.x, c.y, LAYOUT.BUTTONS.howto)) {
          audio.click();
          game.showHowto = !game.showHowto;
        } else if (inRect(c.x, c.y, LAYOUT.BUTTONS.sound)) {
          game.soundOn = audio.toggle();
          audio.click();
        } else if (inRect(c.x, c.y, LAYOUT.BUTTONS.prevPlane)) {
          audio.click();
          game.aircraftIdx = (game.aircraftIdx - 1 + AIRCRAFT.length) % AIRCRAFT.length;
          game.currentAircraft = AIRCRAFT[game.aircraftIdx];
        } else if (inRect(c.x, c.y, LAYOUT.BUTTONS.nextPlane)) {
          audio.click();
          game.aircraftIdx = (game.aircraftIdx + 1) % AIRCRAFT.length;
          game.currentAircraft = AIRCRAFT[game.aircraftIdx];
        } else if (inRect(c.x, c.y, LAYOUT.BUTTONS.prevCourse)) {
          audio.click();
          game.courseIdx = (game.courseIdx - 1 + COURSES.length) % COURSES.length;
          game.currentCourse = COURSES[game.courseIdx];
        } else if (inRect(c.x, c.y, LAYOUT.BUTTONS.nextCourse)) {
          audio.click();
          game.courseIdx = (game.courseIdx + 1) % COURSES.length;
          game.currentCourse = COURSES[game.courseIdx];
        } else {
          // Check course grid cells (0..23)
          for (let ci = 0; ci < 24; ci++) {
            if (inRect(c.x, c.y, LAYOUT.courseCellRect(ci))) {
              audio.click();
              game.courseIdx = ci;
              game.currentCourse = COURSES[ci];
              break;
            }
          }
        }
      } else if (screen === 'flying') {
        if (inRect(c.x, c.y, LAYOUT.BUTTONS.pause)) {
          audio.click();
          game.screen = 'paused';
        } else if (inRect(c.x, c.y, LAYOUT.BUTTONS.view)) {
          audio.click();
          game.view = game.view === 'cockpit' ? 'chase' : 'cockpit';
        } else if (inRect(c.x, c.y, LAYOUT.BUTTONS.menu)) {
          audio.click();
          game.screen = 'title';
          game.flight = null;
        }
      } else if (screen === 'paused') {
        if (inRect(c.x, c.y, LAYOUT.BUTTONS.resume)) {
          audio.click();
          game.screen = 'flying';
        } else if (inRect(c.x, c.y, LAYOUT.BUTTONS.restart)) {
          audio.click();
          startFlight(game, game.courseIdx, game.aircraftIdx);
          audio.takeoff();
        } else if (inRect(c.x, c.y, LAYOUT.BUTTONS.quit)) {
          audio.click();
          game.screen = 'title';
          game.flight = null;
        }
      } else if (screen === 'complete') {
        if (inRect(c.x, c.y, LAYOUT.BUTTONS.again)) {
          audio.click();
          startFlight(game, game.courseIdx, game.aircraftIdx);
          audio.takeoff();
        } else if (inRect(c.x, c.y, LAYOUT.BUTTONS.nextCourseBtn)) {
          audio.click();
          let nextCi = Math.min(COURSES.length - 1, game.courseIdx + 1);
          startFlight(game, nextCi, game.aircraftIdx);
          audio.takeoff();
        } else if (inRect(c.x, c.y, LAYOUT.BUTTONS.toMenu)) {
          audio.click();
          game.screen = 'title';
          game.flight = null;
        }
      } else if (screen === 'crashed') {
        if (inRect(c.x, c.y, LAYOUT.BUTTONS.retry)) {
          audio.click();
          startFlight(game, game.courseIdx, game.aircraftIdx);
          audio.takeoff();
        } else if (inRect(c.x, c.y, LAYOUT.BUTTONS.toMenu)) {
          audio.click();
          game.screen = 'title';
          game.flight = null;
        }
      }
    }
  }

  function handleKeys() {
    // Edge detection helpers
    function keyPressed(k) {
      return input.keys.has(k) && !prevKeys.has(k);
    }

    if (game.screen === 'title') {
      if (keyPressed('enter') || keyPressed('space')) {
        if (game.showHowto) {
          game.showHowto = false;
        } else {
          audio.start();
          startFlight(game, game.courseIdx, game.aircraftIdx);
          audio.takeoff();
        }
      }
      if (keyPressed('escape') && game.showHowto) {
        game.showHowto = false;
      }
      if (keyPressed('arrowleft')) {
        game.courseIdx = (game.courseIdx - 1 + COURSES.length) % COURSES.length;
      }
      if (keyPressed('arrowright')) {
        game.courseIdx = (game.courseIdx + 1 + COURSES.length) % COURSES.length;
      }
      // '1'..'8' aircraft select
      for (let i = 1; i <= 8; i++) {
        if (keyPressed(i.toString())) {
          game.aircraftIdx = (i - 1) % AIRCRAFT.length;
        }
      }
      if (keyPressed('n')) {
        game.soundOn = audio.toggle();
      }
    } else if (game.screen === 'flying') {
      if (keyPressed('p') || keyPressed('escape')) {
        game.screen = 'paused';
      }
      if (keyPressed('v')) {
        game.view = game.view === 'cockpit' ? 'chase' : 'cockpit';
      }
      if (keyPressed('g')) {
        if (game.flight) {
          game.flight.gearDown = !game.flight.gearDown;
          game.message = `Landing gear ${game.flight.gearDown ? 'DOWN' : 'UP'}`;
        }
      }
      if (keyPressed('u')) {
        game.autopilot = !game.autopilot;
        game.message = `Autopilot ${game.autopilot ? 'ENGAGED' : 'DISENGAGED'}`;
        addLog(game, `Autopilot ${game.autopilot ? 'engaged' : 'disengaged'}.`);
      }
      if (keyPressed('m')) {
        game.screen = 'title';
        game.flight = null;
      }
      if (keyPressed('r')) {
        startFlight(game, game.courseIdx, game.aircraftIdx);
        audio.takeoff();
      }
      if (keyPressed('n')) {
        game.soundOn = audio.toggle();
      }
    } else if (game.screen === 'paused') {
      if (keyPressed('p') || keyPressed('escape')) {
        game.screen = 'flying';
      }
      if (keyPressed('m')) {
        game.screen = 'title';
        game.flight = null;
      }
    } else if (game.screen === 'complete') {
      if (keyPressed('enter') || keyPressed('space')) {
        let nextCi = Math.min(COURSES.length - 1, game.courseIdx + 1);
        startFlight(game, nextCi, game.aircraftIdx);
        audio.takeoff();
      }
    } else if (game.screen === 'crashed') {
      if (keyPressed('enter') || keyPressed('space') || keyPressed('r')) {
        startFlight(game, game.courseIdx, game.aircraftIdx);
        audio.takeoff();
      }
    }

    prevKeys = new Set(input.keys);
  }

  let lastTime = performance.now();

  function gameLoop(now) {
    let dt = (now - lastTime) / 1000;
    lastTime = now;
    if (dt > 0.05) dt = 0.05;
    if (dt < 0) dt = 0;

    handleClicks();
    handleKeys();

    // Flight input from keys
    let pitch = (input.isDown('arrowup') || input.isDown('w') ? 1 : 0) + (input.isDown('arrowdown') || input.isDown('s') ? -1 : 0);
    let roll = (input.isDown('arrowright') || input.isDown('d') ? 1 : 0) + (input.isDown('arrowleft') || input.isDown('a') ? -1 : 0);
    let throttleDelta = (input.isDown('shift') || input.isDown('r') ? 1 : 0) + (input.isDown('control') || input.isDown('f') ? -1 : 0);
    let brake = input.isDown(' ');
    let boost = input.isDown('b');

    // Mouse steering if flying and mouse down and not on buttons
    if (game.screen === 'flying' && game.mouse && game.mouse.down) {
      if (game.mouse.x > 260 && game.mouse.x < 1020 && game.mouse.y > 70 && game.mouse.y < 640) {
        roll += clamp((game.mouse.x - 640) / 260, -1, 1);
        pitch += clamp((360 - game.mouse.y) / 220, -1, 1);
      }
    }

    const flightInput = {
      pitch: clamp(pitch, -1, 1),
      roll: clamp(roll, -1, 1),
      throttleDelta,
      brake,
      boost
    };

    game.currentCourse = COURSES[game.courseIdx] || COURSES[0];
    game.currentAircraft = AIRCRAFT[game.aircraftIdx] || AIRCRAFT[0];

    if (game.screen === 'flying' && game.flight) {
      game.courseRings = game.flight.rings;
      game.nextRingIndex = game.flight.nextRing;
      game.score = game.flight.score;
      game.flightTime = game.flight.time;

      const events = updateGame(game, dt, flightInput);

      if (game.soundOn) {
        for (let i = 0; i < events.length; i++) {
          let ev = events[i];
          if (ev === 'ring') audio.ring();
          else if (ev === 'complete') audio.complete();
          else if (ev === 'crashed') audio.crash();
          else if (ev === 'stall' || ev === 'warning') audio.warning();
          else if (ev === 'landed') audio.landing();
          else if (ev === 'takeoff') audio.takeoff();
        }
        audio.setEngine(game.flight.throttle, game.flight.speed, game.screen === 'flying');
      } else {
        audio.setEngine(0, 0, false);
      }
    } else {
      game.time += dt;
      audio.setEngine(0, 0, false);
    }

    // Draw scene
    drawScene(ctx, game);

    // Save throttled (~2s)
    if (now - lastSaveTime > 2000) {
      lastSaveTime = now;
      try {
        localStorage.setItem(SAVE_KEY, serializeGame(game));
      } catch (e) {}
    }

    requestAnimationFrame(gameLoop);
  }

  requestAnimationFrame(gameLoop);
});
