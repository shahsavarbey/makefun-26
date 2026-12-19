import { VIEW, FONT, PALETTE, LAYOUT, SCOPE_TEXT, inRect, formatTime, pad3 } from './config.js';
import { ISLANDS, AIRCRAFT, COURSES, runwayFor, terrainHeightAt } from './data.js';
import {
  roundRect,
  panel,
  label,
  drawSky,
  drawCloud,
  drawSea,
  drawTree,
  drawHouse,
  drawLighthouse,
  drawBoat,
  drawBalloon,
  drawRingGate,
  drawAircraft,
  drawCockpit,
  drawGauge,
  drawCompassTape,
  drawMinimap,
  drawStatBar
} from './art.js';

function detHash(x, z, seed = 1) {
  let n = Math.sin(x * 12.9898 + z * 78.233 + seed * 43.7583) * 43758.5453123;
  return n - Math.floor(n);
}

export function drawButton(ctx, rect, text, active = false, hovered = false) {
  ctx.save();
  let grad = ctx.createLinearGradient(rect.x, rect.y, rect.x, rect.y + rect.h);
  if (active) {
    grad.addColorStop(0, '#ffb703');
    grad.addColorStop(1, '#fb8500');
  } else if (hovered) {
    grad.addColorStop(0, '#35b6ff');
    grad.addColorStop(1, '#0b6fd6');
  } else {
    grad.addColorStop(0, '#12304a');
    grad.addColorStop(1, '#081d30');
  }

  ctx.fillStyle = grad;
  roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 8);
  ctx.fill();

  ctx.strokeStyle = active ? '#ffffff' : hovered ? '#ffb703' : '#12304a';
  ctx.lineWidth = 2.5;
  roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 8);
  ctx.stroke();

  let textColor = active ? '#12304a' : '#fffdf4';
  let fontSize = Math.min(18, Math.max(12, Math.floor(rect.h * 0.38)));
  label(ctx, text, rect.x + rect.w / 2, rect.y + rect.h / 2, fontSize, textColor, 'center', 'bold');
  ctx.restore();
}

export function drawScene(ctx, game) {
  const w = VIEW.w;
  const h = VIEW.h;
  const time = (game && game.time) || 0;
  const flight = game && game.flight;

  ctx.fillStyle = PALETTE.navy;
  ctx.fillRect(0, 0, w, h);

  if (!flight || game.screen === 'menu' || game.screen === 'title') {
    drawTitleSelectScreen(ctx, game);
    return;
  }

  const roll = flight.roll || 0;
  const pitch = flight.pitch || 0;
  const heading = flight.heading || 0;
  const headingRad = (heading * Math.PI) / 180;
  const alt = flight.alt || 1000;
  const isCockpit = game.view === 'cockpit';
  const course = COURSES[game.courseIdx] || COURSES[0];
  const aircraft = AIRCRAFT[game.aircraftIdx] || AIRCRAFT[0];

  let horizonY = 300 + pitch * 4.2 + (isCockpit ? 26 : 0);

  ctx.save();
  ctx.translate(640, 360);
  ctx.rotate((-roll * 0.35 * Math.PI) / 180);
  ctx.translate(-640, -360);

  drawSky(ctx, w, h, horizonY, time, course.weather || 'clear');

  const cloudCount = 20;
  for (let i = 0; i < cloudCount; i++) {
    let cx = flight.x + (detHash(i, 1, 10) - 0.5) * 12000;
    let cz = flight.z + (detHash(i, 2, 10) - 0.5) * 12000;
    let cAlt = 1500 + detHash(i, 3, 10) * 1500;

    let dx = cx - flight.x;
    let dz = cz - flight.z;
    let fwd = dx * Math.sin(headingRad) - dz * Math.cos(headingRad);
    if (fwd > 50 && fwd < 15000) {
      let right = dx * Math.cos(headingRad) + dz * Math.sin(headingRad);
      let focal = 780;
      let scX = 640 + right / fwd * focal;
      let scY = horizonY + ((alt + 90) - cAlt) * 0.30 / fwd * focal * 0.30;
      let scale = focal / fwd * 2.2;
      if (scX > -300 && scX < w + 300 && scY > -200 && scY < horizonY + 50) {
        drawCloud(ctx, scX, scY, Math.min(6, Math.max(0.5, scale)), 0.8);
      }
    }
  }

  drawSea(ctx, w, h, horizonY, time);

  const drawables = [];

  const islands = ISLANDS;
  for (let i = 0; i < islands.length; i++) {
    const isl = islands[i];
    let dx = isl.x - flight.x;
    let dz = isl.z - flight.z;
    let fwd = dx * Math.sin(headingRad) - dz * Math.cos(headingRad);
    if (fwd < 30) continue;

    let right = dx * Math.cos(headingRad) + dz * Math.sin(headingRad);
    let focal = 780;
    let screenX = 640 + right / fwd * focal;
    let screenY = horizonY + ((alt + 90) - 0) * 0.30 / fwd * focal * 0.30;
    let scale = focal / fwd;
    let rx = Math.min(950, isl.radius * scale);
    if (rx < 2) continue;

    drawables.push({
      type: 'island',
      fwd,
      island: isl,
      screenX,
      screenY,
      scale,
      rx
    });
  }

  // Traffic / boats / balloons
  if (flight.traffic) {
    for (let i = 0; i < flight.traffic.length; i++) {
      let tr = flight.traffic[i];
      let dx = tr.x - flight.x;
      let dz = tr.z - flight.z;
      let fwd = dx * Math.sin(headingRad) - dz * Math.cos(headingRad);
      if (fwd < 40) continue;

      let right = dx * Math.cos(headingRad) + dz * Math.sin(headingRad);
      let focal = 780;
      let screenX = 640 + right / fwd * focal;
      let screenY = horizonY + ((alt + 90) - tr.alt) * 0.30 / fwd * focal * 0.30;
      let scale = focal / fwd;

      if (screenX > -200 && screenX < w + 200 && screenY > horizonY - 100 && screenY < h) {
        drawables.push({
          type: tr.kind === 'balloon' ? 'balloon' : (tr.alt <= 10 ? 'boat' : 'trafficPlane'),
          fwd,
          screenX,
          screenY,
          scale,
          traffic: tr,
          index: i
        });
      }
    }
  }

  // Rings from flight.rings
  const flightRings = flight.rings || [];
  const nextRingIdx = flight.nextRing || 0;

  for (let i = 0; i < flightRings.length; i++) {
    const ring = flightRings[i];
    let dx = ring.x - flight.x;
    let dz = ring.z - flight.z;
    let fwd = dx * Math.sin(headingRad) - dz * Math.cos(headingRad);
    if (fwd < 20) continue;

    let right = dx * Math.cos(headingRad) + dz * Math.sin(headingRad);
    let focal = 780;
    let screenX = 640 + right / fwd * focal;
    let screenY = horizonY + ((alt + 90) - ring.alt) * 0.30 / fwd * focal * 0.30;
    let scale = focal / fwd;

    let baseRadius = ring.radius || 95;
    let rx = Math.max(8, Math.min(175, baseRadius * scale));
    let ry = rx * 0.82;

    if (screenX > -300 && screenX < w + 300 && screenY > -200 && screenY < h + 200) {
      if (fwd < 450 && (ring.passed || i < nextRingIdx)) {
        continue;
      }
      drawables.push({
        type: 'ring',
        fwd,
        ring,
        index: i,
        screenX,
        screenY,
        rx,
        ry,
        active: i === nextRingIdx,
        passed: ring.passed || i < nextRingIdx
      });
    }
  }

  drawables.sort((a, b) => b.fwd - a.fwd);

  for (let item of drawables) {
    if (item.type === 'island') {
      renderIsland(ctx, item, time, game, flight, headingRad, horizonY);
    } else if (item.type === 'boat') {
      drawBoat(ctx, item.screenX, item.screenY, Math.max(0.4, Math.min(2.5, item.scale * 1.2)), PALETTE.pink, 1);
    } else if (item.type === 'balloon') {
      drawBalloon(ctx, item.screenX, item.screenY, Math.max(0.4, Math.min(2.5, item.scale * 1.5)), PALETTE.gold, PALETTE.red);
    } else if (item.type === 'trafficPlane') {
      drawAircraft(ctx, item.screenX, item.screenY, Math.max(0.3, Math.min(1.8, item.scale * 0.9)), AIRCRAFT[item.index % AIRCRAFT.length], 0, 0, time);
    } else if (item.type === 'ring') {
      let colors = [PALETTE.gold, PALETTE.orange, PALETTE.teal, PALETTE.pink, PALETTE.purple];
      let col = item.passed ? '#37c94e' : (item.active ? colors[item.index % colors.length] : 'rgba(255,255,255,0.4)');
      drawRingGate(ctx, item.screenX, item.screenY, item.rx, item.ry, col, item.index + 1, item.active, time);

      if (item.active) {
        ctx.save();
        let pillarGrad = ctx.createLinearGradient(item.screenX, item.screenY - item.ry, item.screenX, item.screenY - item.ry - 120);
        pillarGrad.addColorStop(0, 'rgba(255, 183, 3, 0.7)');
        pillarGrad.addColorStop(1, 'rgba(255, 183, 3, 0)');
        ctx.fillStyle = pillarGrad;
        ctx.fillRect(item.screenX - 3, item.screenY - item.ry - 120, 6, 120);

        let distKm = (item.fwd / 1000).toFixed(2);
        label(ctx, `${distKm} km`, item.screenX, item.screenY - item.ry - 34, 12, PALETTE.gold, 'center', 'bold');
        ctx.restore();
      }
    }
  }

  // Guide line to next ring, or destination runway when rings done
  let guideTarget = null;
  if (flightRings && nextRingIdx < flightRings.length) {
    guideTarget = flightRings[nextRingIdx];
  } else {
    let destIsl = ISLANDS[course.to];
    let rw = runwayFor(destIsl);
    guideTarget = { x: rw.x, z: rw.z, alt: rw.elevation + 10 };
  }

  if (guideTarget) {
    let dx = guideTarget.x - flight.x;
    let dz = guideTarget.z - flight.z;
    let fwd = dx * Math.sin(headingRad) - dz * Math.cos(headingRad);
    if (fwd > 20) {
      let right = dx * Math.cos(headingRad) + dz * Math.sin(headingRad);
      let focal = 780;
      let tx = 640 + right / fwd * focal;
      let ty = horizonY + ((alt + 90) - guideTarget.alt) * 0.30 / fwd * focal * 0.30;

      ctx.strokeStyle = 'rgba(255, 183, 3, 0.75)';
      ctx.lineWidth = 3;
      ctx.setLineDash([6, 8]);
      ctx.beginPath();
      ctx.moveTo(640, 492);
      ctx.lineTo(tx, ty);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  if (isCockpit) {
    drawCockpit(ctx, w, h, aircraft, flight);
  } else {
    drawAircraft(ctx, 640, 492, 1.28, aircraft, roll, pitch, time);

    if (flight.trail && flight.trail.length > 1) {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (let i = 0; i < flight.trail.length; i++) {
        let pt = flight.trail[i];
        let dx = pt.x - flight.x;
        let dz = pt.z - flight.z;
        let fwd = dx * Math.sin(headingRad) - dz * Math.cos(headingRad);
        if (fwd < 20) continue;
        let right = dx * Math.cos(headingRad) + dz * Math.sin(headingRad);
        let focal = 780;
        let sx = 640 + right / fwd * focal;
        let sy = horizonY + ((alt + 90) - pt.alt) * 0.30 / fwd * focal * 0.30;
        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.stroke();
    }
  }

  ctx.restore();

  drawFlightHUD(ctx, game, flight, w, h);

  if (game.screen === 'complete') {
    drawCompleteOverlay(ctx, game, w, h);
  } else if (game.screen === 'crashed') {
    drawCrashedOverlay(ctx, game, w, h);
  } else if (game.screen === 'paused') {
    drawPausedOverlay(ctx, game, w, h);
  }
}

// Island rendering with projected runway QUAD and capped house/tree scale
function renderIsland(ctx, item, time, game, flight = null, headingRad = 0, horizonY = 300) {
  const isl = item.island;
  const screenX = item.screenX;
  const screenY = item.screenY;
  const rx = Math.min(950, item.rx);
  const ry = rx * 0.26;

  ctx.save();
  ctx.translate(screenX, screenY);

  // Foam ring
  ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
  ctx.beginPath();
  ctx.ellipse(0, 0, rx * 1.02, ry * 1.05, 0, 0, Math.PI * 2);
  ctx.fill();

  // Sand ellipse (rim, not main body)
  ctx.fillStyle = isl.sand || PALETTE.sand;
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Grass ellipse dominant (rx*0.90, ry*0.86, slight upward offset)
  ctx.fillStyle = isl.grass || PALETTE.grass;
  ctx.beginPath();
  ctx.ellipse(0, -ry * 0.12, rx * 0.90, ry * 0.86, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Darker green shadow crescent on lower half
  ctx.save();
  ctx.fillStyle = 'rgba(24, 74, 45, 0.28)';
  ctx.beginPath();
  ctx.ellipse(0, ry * 0.15, rx * 0.82, ry * 0.65, 0, 0, Math.PI);
  ctx.fill();
  ctx.restore();

  // Deterministic texture: 26 small darker-green dots and 10 sand dots scattered on grass ellipse when rx > 120
  if (rx > 120) {
    ctx.save();
    for (let d = 0; d < 26; d++) {
      let hxVal = (detHash(d, isl.seed, 3) - 0.5) * (rx * 1.4);
      let hyVal = -ry * 0.12 + (detHash(d, isl.seed, 4) - 0.5) * (ry * 1.2);
      ctx.fillStyle = '#215c32';
      ctx.beginPath();
      ctx.arc(hxVal, hyVal, 2.5 + detHash(d, isl.seed, 5) * 2, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let s = 0; s < 10; s++) {
      let sxVal = (detHash(s, isl.seed, 6) - 0.5) * (rx * 1.4);
      let syVal = -ry * 0.12 + (detHash(s, isl.seed, 7) - 0.5) * (ry * 1.2);
      ctx.fillStyle = PALETTE.sand;
      ctx.beginPath();
      ctx.arc(sxVal, syVal, 2 + detHash(s, isl.seed, 8) * 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Hill / peak: shrink peak ellipse to rx*0.34 / ry*0.34 and offset it up less
  let hillH = (isl.height || 400) * item.scale * 0.22;
  ctx.fillStyle = isl.peak ? isl.peak[0] : PALETTE.grassDark;
  ctx.beginPath();
  ctx.ellipse(0, -ry * 0.28 - hillH * 0.2, rx * 0.34, ry * 0.34, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (isl.type === 'volcano') {
    ctx.fillStyle = '#9b2226';
    ctx.beginPath();
    ctx.ellipse(0, -ry * 0.35 - hillH * 0.3, rx * 0.12, ry * 0.12, 0, 0, Math.PI * 2);
    ctx.fill();
    for (let s = 0; s < 3; s++) {
      let smokeY = -ry * 0.5 - hillH * 0.4 - s * 14 - Math.sin(time * 3 + s) * 6;
      ctx.fillStyle = 'rgba(255,255,255,0.6)';
      ctx.beginPath();
      ctx.arc((s - 1) * 10, smokeY, 8 + s * 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Houses (scale capped at 0.55)
  if (rx > 40) {
    let houseCount = Math.min(10, Math.floor(isl.town / 4));
    for (let h = 0; h < houseCount; h++) {
      let hAngle = h * (Math.PI * 2 / houseCount) + isl.seed;
      let hDist = rx * 0.45 * (0.3 + detHash(h, isl.seed, 1) * 0.5);
      let hx = Math.cos(hAngle) * hDist;
      let hy = Math.sin(hAngle) * hDist * 0.3 - ry * 0.3;
      let houseScale = Math.min(0.55, Math.max(0.2, item.scale * 0.55));
      drawHouse(ctx, hx, hy, houseScale, h % 2 === 0 ? PALETTE.red : PALETTE.orange);
    }
  }

  // Trees (scale capped at 0.5)
  if (rx > 30) {
    let treeCount = Math.min(12, Math.floor(isl.trees / 12));
    for (let t = 0; t < treeCount; t++) {
      let tAngle = t * (Math.PI * 2 / treeCount) + isl.seed * 2;
      let tDist = rx * 0.55 * detHash(t, isl.seed, 2);
      let tx = Math.cos(tAngle) * tDist;
      let ty = Math.sin(tAngle) * tDist * 0.3 - ry * 0.35;
      let treeKind = isl.type === 'pine' ? 'pine' : 'palm';
      let treeScale = Math.min(0.5, Math.max(0.2, item.scale * 0.5));
      drawTree(ctx, tx, ty, treeScale, treeKind);
    }
  }

  if (isl.lighthouse && rx > 50) {
    drawLighthouse(ctx, rx * 0.35, -ry * 0.4, Math.min(0.6, Math.max(0.3, item.scale * 0.6)));
  }

  // Runway: projected QUAD if flight != null, else small strip
  if (rx > 60) {
    const rw = runwayFor(isl);
    const course = COURSES[game.courseIdx] || COURSES[0];
    const isDest = (course && ISLANDS[course.to].id === isl.id);
    const allRingsPassed = flight && flight.rings && flight.nextRing >= flight.rings.length;

    if (flight && headingRad !== undefined) {
      // Compute 4 corners of runway in world coords
      const hRad = (rw.heading * Math.PI) / 180;
      const sinH = Math.sin(hRad);
      const cosH = Math.cos(hRad);
      const halfL = rw.length / 2;
      const halfW = rw.width / 2;

      // Corners: front-left, front-right, back-right, back-left relative to runway center (rw.x, rw.z)
      // Direction vector: (sinH, -cosH), Side vector: (cosH, sinH)
      const cornersWorld = [
        { x: rw.x + sinH * halfL + cosH * halfW, z: rw.z - cosH * halfL + sinH * halfW },
        { x: rw.x + sinH * halfL - cosH * halfW, z: rw.z - cosH * halfL - sinH * halfW },
        { x: rw.x - sinH * halfL - cosH * halfW, z: rw.z + cosH * halfL - sinH * halfW },
        { x: rw.x - sinH * halfL + cosH * halfW, z: rw.z + cosH * halfL + sinH * halfW }
      ];

      let projectedCorners = [];
      let skipQuad = false;

      for (let c of cornersWorld) {
        let dx = c.x - flight.x;
        let dz = c.z - flight.z;
        let fwd = dx * Math.sin(headingRad) - dz * Math.cos(headingRad);
        if (fwd < 40) {
          skipQuad = true;
          break;
        }
        let right = dx * Math.cos(headingRad) + dz * Math.sin(headingRad);
        let focal = 780;
        let px = 640 + right / fwd * focal;
        let py = horizonY + ((flight.alt + 90) - rw.elevation) * 0.30 / fwd * focal * 0.30;
        projectedCorners.push({ x: px - screenX, y: py - screenY, fwd });
      }

      if (!skipQuad && projectedCorners.length === 4) {
        ctx.save();
        // Asphalt quad
        ctx.fillStyle = '#212529';
        ctx.beginPath();
        ctx.moveTo(projectedCorners[0].x, projectedCorners[0].y);
        for (let i = 1; i < 4; i++) {
          ctx.lineTo(projectedCorners[i].x, projectedCorners[i].y);
        }
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        // White centreline dashes along quad centre line
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.setLineDash([8, 8]);
        ctx.beginPath();
        let midFrontX = (projectedCorners[0].x + projectedCorners[1].x) / 2;
        let midFrontY = (projectedCorners[0].y + projectedCorners[1].y) / 2;
        let midBackX = (projectedCorners[2].x + projectedCorners[3].x) / 2;
        let midBackY = (projectedCorners[2].y + projectedCorners[3].y) / 2;
        ctx.moveTo(midFrontX, midFrontY);
        ctx.lineTo(midBackX, midBackY);
        ctx.stroke();
        ctx.setLineDash([]);

        // Threshold bars & amber edge dots
        ctx.fillStyle = '#ffb703';
        ctx.beginPath();
        ctx.arc(projectedCorners[0].x, projectedCorners[0].y, 3, 0, Math.PI * 2);
        ctx.arc(projectedCorners[1].x, projectedCorners[1].y, 3, 0, Math.PI * 2);
        ctx.arc(projectedCorners[2].x, projectedCorners[2].y, 3, 0, Math.PI * 2);
        ctx.arc(projectedCorners[3].x, projectedCorners[3].y, 3, 0, Math.PI * 2);
        ctx.fill();

        // Gold outline + LAND HERE tag if dest and all rings passed
        if (isDest && allRingsPassed) {
          ctx.strokeStyle = '#ffb703';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(projectedCorners[0].x, projectedCorners[0].y);
          for (let i = 1; i < 4; i++) {
            ctx.lineTo(projectedCorners[i].x, projectedCorners[i].y);
          }
          ctx.closePath();
          ctx.stroke();

          let centreX = (midFrontX + midBackX) / 2;
          let centreY = (midFrontY + midBackY) / 2;
          label(ctx, 'LAND HERE!', centreX, centreY - 25, 14, PALETTE.gold, 'center', 'bold');
        }

        ctx.restore();
      } else {
        // Fallback strip
        ctx.save();
        ctx.fillStyle = '#212529';
        ctx.beginPath();
        ctx.ellipse(0, ry * 0.1, rx * 0.35, ry * 0.18, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.restore();
      }
    } else {
      // Title backdrop call passes null flight -> skip runway quad, draw small strip
      ctx.save();
      ctx.fillStyle = '#212529';
      ctx.beginPath();
      ctx.ellipse(0, ry * 0.1, rx * 0.35, ry * 0.18, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();
    }
  }

  if (rx >= 90 && rx <= 700) {
    label(ctx, isl.name, 0, ry + 16, Math.min(14, Math.max(9, Math.floor(rx * 0.12))), '#fffdf4', 'center', 'bold');
  }

  ctx.restore();
}

// Flight HUD rendering
function drawFlightHUD(ctx, game, flight, w, h) {
  const course = COURSES[game.courseIdx] || COURSES[0];
  const aircraft = AIRCRAFT[game.aircraftIdx] || AIRCRAFT[0];
  const nextRingIdx = flight.nextRing || 0;
  const totalRings = flight.rings ? flight.rings.length : 0;

  panel(ctx, 16, 12, w - 32, 48, PALETTE.panel, PALETTE.gold);
  label(ctx, 'SKY HARBOR', 36, 36, 16, PALETTE.gold, 'left', 'bold');
  let courseTitle = course ? `COURSE ${game.courseIdx + 1}: ${course.name}` : 'Free Flight';
  let aircraftName = aircraft ? aircraft.name : 'Aircraft';
  label(ctx, `${courseTitle} | ${aircraftName}`, 240, 36, 14, '#fffdf4', 'left', 'bold');

  let score = flight.score || 0;
  let timeSec = flight.time || 0;
  let parSec = course ? course.parTime : 120;
  let ringsPassed = flight.ringsPassed || 0;
  let ringsStr = `RINGS ${ringsPassed}/${totalRings}`;

  label(ctx, `SCORE: ${score}`, 780, 36, 14, PALETTE.gold, 'left', 'bold');
  label(ctx, `TIME: ${formatTime(timeSec)} / ${formatTime(parSec)}`, 930, 36, 14, '#fffdf4', 'left', 'bold');
  label(ctx, ringsStr, 1140, 36, 14, ringsPassed >= totalRings ? '#37c94e' : '#fffdf4', 'right', 'bold');

  drawCompassTape(ctx, 640, 84, 280, flight.heading || 0);

  // Left instrument panel
  panel(ctx, 16, 72, 240, 320, PALETTE.panel, PALETTE.gold);
  label(ctx, 'FLIGHT INSTRUMENTS', 136, 92, 12, PALETTE.gold, 'center', 'bold');

  drawGauge(ctx, 76, 160, 48, flight.speed || 140, 0, 300, 'AIRSPEED', 'KT', '#35b6ff');
  drawGauge(ctx, 180, 160, 48, flight.alt || 1200, 0, 5000, 'ALTITUDE', 'FT', '#37c94e');

  let fuelFrac = (flight.fuel || 0) / aircraft.fuel;
  let hullFrac = (flight.hull || 0) / aircraft.hull;
  drawStatBar(ctx, 32, 230, 208, 22, fuelFrac, '#fb8500', 'FUEL', `${Math.round(fuelFrac * 100)}%`);
  drawStatBar(ctx, 32, 260, 208, 22, hullFrac, '#ef233c', 'HULL', `${Math.round(hullFrac * 100)}%`);
  drawStatBar(ctx, 32, 290, 208, 22, flight.throttle || 0.8, '#ffb703', 'THR', `${Math.round((flight.throttle || 0.8) * 100)}%`);

  let vs = Math.round(flight.climb || 0);
  let windSpd = course ? course.wind : 5;
  let windDir = course ? course.windDir : 180;
  label(ctx, `VERT SPD: ${vs > 0 ? '+' : ''}${vs} FPM`, 136, 335, 11, '#fffdf4', 'center', 'bold');
  label(ctx, `WIND: ${windSpd} kt @ ${pad3(windDir)} DEG`, 136, 362, 11, '#fffdf4', 'center', 'bold');

  // Right panel: drawn FIRST before buttons, then buttons, then minimap/text
  panel(ctx, w - 276, 64, 260, 340, PALETTE.panel, PALETTE.gold);

  // PAUSE/VIEW/MENU buttons at y64..200 at x1148
  drawButton(ctx, LAYOUT.BUTTONS.pause, 'PAUSE', true, false);
  drawButton(ctx, LAYOUT.BUTTONS.view, game.view === 'cockpit' ? 'CHASE' : 'COCKPIT', true, false);
  drawButton(ctx, LAYOUT.BUTTONS.menu, 'MENU', true, false);

  // Minimap below buttons: rect {x:w-264, y:212, w:236, h:104} inside panel
  drawMinimap(ctx, { x: w - 264, y: 212, w: 236, h: 104 }, ISLANDS, flight.rings || [], nextRingIdx, flight, course ? ISLANDS[course.to] : null);

  // Next-target box & gear text below minimap inside panel
  let nextTargetText = nextRingIdx < totalRings ? `NEXT RING ${nextRingIdx + 1}/${totalRings}` : 'LAND AT RUNWAY';
  let targetDist = '1.24 km';
  let targetBearing = '087';
  let targetNode = null;
  if (flight.rings && nextRingIdx < totalRings) {
    targetNode = flight.rings[nextRingIdx];
  } else {
    let destIsl = ISLANDS[course.to];
    let rw = runwayFor(destIsl);
    targetNode = { x: rw.x, z: rw.z };
  }
  if (targetNode) {
    let dx = targetNode.x - flight.x;
    let dz = targetNode.z - flight.z;
    let distM = Math.sqrt(dx * dx + dz * dz);
    targetDist = distM > 1000 ? `${(distM / 1000).toFixed(2)} km` : `${Math.round(distM)} m`;
    let brg = pad3(Math.round(Math.atan2(dx, -dz) * 180 / Math.PI));
    if (Number(brg) < 0) brg = pad3(Number(brg) + 360);
    targetBearing = brg;
  }
  label(ctx, `${nextTargetText}`, w - 146, 330, 12, PALETTE.gold, 'center', 'bold');
  label(ctx, `DIST: ${targetDist} | BRG: ${targetBearing}°`, w - 146, 350, 11, '#fffdf4', 'center', 'bold');
  label(ctx, `GEAR: ${flight.gearDown ? 'DOWN' : 'UP'}`, w - 146, 372, 11, '#fffdf4', 'center', 'bold');

  // Footer uses SCOPE_TEXT
  ctx.fillStyle = '#081d30';
  ctx.fillRect(0, h - 36, w, 36);
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, h - 36);
  ctx.lineTo(w, h - 36);
  ctx.stroke();

  label(ctx, SCOPE_TEXT, w / 2, h - 18, 12, '#fffdf4', 'center', 'bold');
  label(ctx, 'CONTROLS: WASD / Arrows to Pitch & Roll | Q/E Rudder | Shift/Ctrl Throttle | V View | P Pause', w / 2, h - 56, 11, PALETTE.gold, 'center', 'bold');

  // Banner big centred at y~150 when bannerT > 0
  if (game.bannerT > 0 && game.banner) {
    ctx.save();
    let bannerAlpha = Math.min(1, game.bannerT);
    ctx.globalAlpha = bannerAlpha;
    ctx.font = 'bold 22px sans-serif';
    let textMetrics = ctx.measureText(game.banner);
    let bannerW = Math.ceil(textMetrics.width) + 36;
    let bannerH = 46;
    let bannerX = (w - bannerW) / 2;
    let bannerY = 132 - bannerH / 2;

    ctx.fillStyle = 'rgba(8, 29, 48, 0.85)';
    roundRect(ctx, bannerX, bannerY, bannerW, bannerH, 8);
    ctx.fill();
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 2;
    roundRect(ctx, bannerX, bannerY, bannerW, bannerH, 8);
    ctx.stroke();

    label(ctx, game.banner, w / 2, 132, 22, PALETTE.gold, 'center', 'bold');
    ctx.restore();
  }

  // Message centred above controls hint
  if (game.message) {
    label(ctx, game.message, w / 2, h - 82, 14, PALETTE.orange, 'center', 'bold');
  }

  // Floaters if present
  if (game.floaters) {
    for (let fl of game.floaters) {
      label(ctx, fl.text, fl.x, fl.y, 16, fl.color || '#ffffff', 'center', 'bold');
    }
  }

  // Plain warning labels without warning sign emojis
  if (flight.speed < aircraft.stall) {
    let flash = Math.floor(game.time * 8) % 2 === 0;
    if (flash) {
      label(ctx, 'STALL WARNING - LOWER NOSE', 640, 195, 22, PALETTE.red, 'center', 'bold');
    }
  }
  if (flight.fuel < 15) {
    let flash = Math.floor(game.time * 6) % 2 === 0;
    if (flash) {
      label(ctx, 'LOW FUEL WARNING', 640, 225, 20, PALETTE.orange, 'center', 'bold');
    }
  }
}

// Title screen rendering
function drawTitleSelectScreen(ctx, game) {
  const w = VIEW.w;
  const h = VIEW.h;
  const time = game.time || 0;

  drawSky(ctx, w, h, 320, time, 'clear');
  drawSea(ctx, w, h, 320, time);

  for (let i = 0; i < ISLANDS.length; i++) {
    let isl = ISLANDS[i];
    let px = (i * 240 + time * 10) % (w + 300) - 150;
    let py = 260 + Math.sin(i + time * 0.2) * 20;
    renderIsland(ctx, { island: isl, screenX: px, screenY: py, rx: 90, scale: 0.35 }, time, game, null, 0, 320);
  }

  panel(ctx, 24, 16, w - 48, 110, PALETTE.panel, PALETTE.gold);
  label(ctx, 'SKY HARBOR', w / 2, 48, 36, PALETTE.gold, 'center', 'bold');
  label(ctx, 'AZURE ARCHIPELAGO AIR RALLY', w / 2, 78, 15, '#fffdf4', 'center', 'bold');

  let totalFlights = game.flights || 0;
  let totalLandings = game.landings || 0;
  let totalStarsEarned = (game.stars || []).reduce((a, b) => a + b, 0);
  let totalScoreVal = game.totalScore || 0;
  label(ctx, `SCORE: ${totalScoreVal} | STARS: ${totalStarsEarned}/72 | FLIGHTS: ${totalFlights} | LANDINGS: ${totalLandings}`, w / 2, 102, 11, PALETTE.gold, 'center', 'bold');

  // Left aircraft card: AIRCRAFT[game.aircraftIdx], scale 0.60 centred in card, blurb wrapped to ~2 lines of ~38 chars at size 10 inside card, stat bars below without overlap
  const cardR = LAYOUT.aircraftCardRect();
  panel(ctx, cardR.x, cardR.y, cardR.w, cardR.h, PALETTE.panel, PALETTE.gold);
  const aircraft = AIRCRAFT[game.aircraftIdx] || AIRCRAFT[0];

  label(ctx, aircraft.name, cardR.x + cardR.w / 2, cardR.y + 22, 15, PALETTE.gold, 'center', 'bold');
  label(ctx, `${aircraft.kind} | ${aircraft.seats} Seats`, cardR.x + cardR.w / 2, cardR.y + 40, 11, '#fffdf4', 'center', 'bold');

  // Aircraft drawn at scale 0.60 centred in card at y ~ 100
  drawAircraft(ctx, cardR.x + cardR.w / 2, cardR.y + 105, 0.60, aircraft, 0, 0, time);

  // Stat bars below aircraft without overlap (y starting at 155)
  drawStatBar(ctx, cardR.x + 14, cardR.y + 152, cardR.w - 28, 16, aircraft.maxSpeed / 300, '#35b6ff', 'SPEED', `${aircraft.maxSpeed} kt`);
  drawStatBar(ctx, cardR.x + 14, cardR.y + 172, cardR.w - 28, 16, aircraft.turn / 50, '#ffb703', 'TURN', `${aircraft.turn}°/s`);
  drawStatBar(ctx, cardR.x + 14, cardR.y + 192, cardR.w - 28, 16, aircraft.climb / 2, '#37c94e', 'CLIMB', `${aircraft.climb}g`);
  drawStatBar(ctx, cardR.x + 14, cardR.y + 212, cardR.w - 28, 16, aircraft.hull / 180, '#ef233c', 'HULL', `${aircraft.hull}`);

  // Blurb wrapped to ~2 lines of ~38 chars at size 10
  let blurbText = aircraft.blurb || '';
  let line1 = blurbText.slice(0, 38);
  let line2 = blurbText.slice(38, 76);
  label(ctx, line1, cardR.x + cardR.w / 2, cardR.y + 242, 10, '#fffdf4', 'center', 'bold');
  if (line2) {
    label(ctx, line2, cardR.x + cardR.w / 2, cardR.y + 258, 10, '#fffdf4', 'center', 'bold');
  }

  drawButton(ctx, LAYOUT.BUTTONS.prevPlane, '< PLANE', false, false);
  drawButton(ctx, LAYOUT.BUTTONS.nextPlane, 'PLANE >', false, false);

  // Centre panel: Course = COURSES[game.courseIdx]; centre panel shows "COURSE n: name", from -> to island names (plain '->' text, no arrow emoji), blurb, rings count, par, wind, weather, reward, difficulty as filled/empty dots (no star emoji)
  const mapR = LAYOUT.mapRect();
  panel(ctx, mapR.x, mapR.y, mapR.w, mapR.h, PALETTE.panel, PALETTE.gold);
  const course = COURSES[game.courseIdx] || COURSES[0];
  const fromIsland = ISLANDS[course.from] || ISLANDS[0];
  const toIsland = ISLANDS[toIslandIndex(course)] || ISLANDS[1];

  // Minimap on title: pass rings=[] but plane at from island and dest island; also draw a gold line from->to if easy via minimap dest ring only
  drawMinimap(ctx, { x: mapR.x + 16, y: mapR.y + 16, w: mapR.w - 32, h: 170 }, ISLANDS, [], 0, { x: fromIsland.x, z: fromIsland.z, heading: 0 }, toIsland);

  label(ctx, `COURSE ${game.courseIdx + 1}: ${course.name}`, mapR.x + mapR.w / 2, mapR.y + 202, 15, PALETTE.gold, 'center', 'bold');
  label(ctx, `${fromIsland.name} -> ${toIsland.name}`, mapR.x + mapR.w / 2, mapR.y + 224, 13, '#fffdf4', 'center', 'bold');

  let courseBlurb1 = (course.blurb || '').slice(0, 52);
  let courseBlurb2 = (course.blurb || '').slice(52, 104);
  label(ctx, courseBlurb1, mapR.x + mapR.w / 2, mapR.y + 246, 11, '#fffdf4', 'center', 'bold');
  if (courseBlurb2) {
    label(ctx, courseBlurb2, mapR.x + mapR.w / 2, mapR.y + 262, 11, '#fffdf4', 'center', 'bold');
  }

  let diffDots = '●'.repeat(course.difficulty) + '○'.repeat(5 - course.difficulty);
  let infoLine = `RINGS: ${course.rings} | PAR: ${formatTime(course.parTime)} | WIND: ${course.wind}kt | WEATHER: ${course.weather} | REWARD: $${course.reward}`;
  label(ctx, infoLine, mapR.x + mapR.w / 2, mapR.y + 286, 11, PALETTE.gold, 'center', 'bold');
  label(ctx, `DIFFICULTY: ${diffDots}`, mapR.x + mapR.w / 2, mapR.y + 308, 11, '#37c94e', 'center', 'bold');

  drawButton(ctx, LAYOUT.BUTTONS.prevCourse, '< COURSE', false, false);
  drawButton(ctx, LAYOUT.BUTTONS.nextCourse, 'COURSE >', false, false);

  // Right panel: Course grid: selected = game.courseIdx (gold), completed = game.completed[i] (green) with small star count text under number when game.stars[i]>0
  panel(ctx, 954, 150, 302, 330, PALETTE.panel, PALETTE.gold);
  label(ctx, 'SELECT COURSE (1 - 24)', 1105, 172, 12, PALETTE.gold, 'center', 'bold');

  for (let i = 0; i < 24; i++) {
    let cellR = LAYOUT.courseCellRect(i);
    let isSelected = (game.courseIdx === i);
    let isCompleted = game.completed && game.completed[i];
    let starsCount = (game.stars && game.stars[i]) || 0;

    ctx.save();
    ctx.fillStyle = isSelected ? '#ffb703' : isCompleted ? '#37c94e' : '#0e3b62';
    roundRect(ctx, cellR.x, cellR.y, cellR.w, cellR.h, 6);
    ctx.fill();
    ctx.strokeStyle = isSelected ? '#ffffff' : '#12304a';
    ctx.lineWidth = isSelected ? 3 : 1.5;
    roundRect(ctx, cellR.x, cellR.y, cellR.w, cellR.h, 6);
    ctx.stroke();

    label(ctx, `${i + 1}`, cellR.x + cellR.w / 2, cellR.y + cellR.h / 2 - (starsCount > 0 ? 5 : 0), 13, isSelected ? '#12304a' : '#fffdf4', 'center', 'bold');
    if (starsCount > 0) {
      label(ctx, `${starsCount}★`, cellR.x + cellR.w / 2, cellR.y + cellR.h / 2 + 10, 9, isSelected ? '#12304a' : '#ffb703', 'center', 'bold');
    }
    ctx.restore();
  }

  drawButton(ctx, LAYOUT.BUTTONS.fly, 'TAKE OFF', true, false);
  drawButton(ctx, LAYOUT.BUTTONS.howto, 'HOW TO FLY', false, false);
  drawButton(ctx, LAYOUT.BUTTONS.sound, game.soundOn ? 'SOUND: ON' : 'SOUND: OFF', false, false);

  if (game.showHowto) {
    drawHowtoOverlay(ctx, w, h);
  }

  ctx.fillStyle = '#081d30';
  ctx.fillRect(0, h - 36, w, 36);
  label(ctx, SCOPE_TEXT, w / 2, h - 18, 12, '#fffdf4', 'center', 'bold');
}

function toIslandIndex(course) {
  return course.to || 1;
}

// Howto Overlay
function drawHowtoOverlay(ctx, w, h) {
  ctx.save();
  ctx.fillStyle = 'rgba(8, 29, 48, 0.92)';
  ctx.fillRect(0, 0, w, h);

  panel(ctx, w / 2 - 350, h / 2 - 240, 700, 480, PALETTE.panel, PALETTE.gold);
  label(ctx, 'HOW TO FLY SKY HARBOR', w / 2, h / 2 - 200, 22, PALETTE.gold, 'center', 'bold');

  let instructions = [
    '1. Objective: Fly your aircraft through all navigational ring gates from start island to destination island.',
    '2. Flight Controls: WASD or Arrow Keys to pitch and roll. Q/E for rudder yaw.',
    '3. Throttle: Shift to increase throttle, Ctrl to decrease throttle. Watch your airspeed!',
    '4. Stall Warning: If airspeed drops below stall speed, push nose down immediately to recover.',
    '5. Navigation: Follow the dotted guide line and compass tape toward the active ring gate.',
    '6. Landing: After passing all rings, land smoothly on destination island runway without crashing.',
    '7. Views: Press V to toggle between Chase View and Cockpit View with lit instrument gauges.'
  ];

  for (let i = 0; i < instructions.length; i++) {
    label(ctx, instructions[i], w / 2 - 320, h / 2 - 140 + i * 32, 13, '#fffdf4', 'left', 'bold');
  }

  label(ctx, 'Click anywhere or press ESC to close', w / 2, h / 2 + 200, 12, PALETTE.gold, 'center', 'bold');
  ctx.restore();
}

// Complete Overlay: use game.lastSummary, dim only rgba(8,29,48,0.55) so the world shows behind
function drawCompleteOverlay(ctx, game, w, h) {
  ctx.save();
  ctx.fillStyle = 'rgba(8, 29, 48, 0.55)';
  ctx.fillRect(0, 0, w, h);

  panel(ctx, w / 2 - 320, h / 2 - 230, 640, 460, PALETTE.panel, PALETTE.gold);
  label(ctx, 'MISSION COMPLETE', w / 2, h / 2 - 185, 26, PALETTE.gold, 'center', 'bold');

  let sum = game.lastSummary || { stars: 3, rings: 10, ringsTotal: 10, time: 84, parTime: 110, hull: 95, fuel: 70, score: 1850, breakdown: { ringScore: 1000, timeBonus: 300, hullBonus: 380, fuelBonus: 210, landingBonus: 500, total: 2390 } };
  let bd = sum.breakdown || { ringScore: 0, timeBonus: 0, hullBonus: 0, fuelBonus: 0, landingBonus: 0, total: sum.score };

  label(ctx, `${sum.stars || 3} STARS`, w / 2, h / 2 - 140, 22, '#37c94e', 'center', 'bold');

  let lines = [
    `Rings Passed: ${sum.rings} / ${sum.ringsTotal}`,
    `Flight Time: ${formatTime(sum.time)} (Par: ${formatTime(sum.parTime)})`,
    `Ring Score: +${bd.ringScore} | Time Bonus: +${bd.timeBonus}`,
    `Hull Bonus: +${bd.hullBonus} | Fuel Bonus: +${bd.fuelBonus}`,
    `Landing Bonus: +${bd.landingBonus}`,
    `TOTAL SCORE: ${sum.score} POINTS`
  ];

  for (let i = 0; i < lines.length; i++) {
    label(ctx, lines[i], w / 2, h / 2 - 95 + i * 28, 14, i === lines.length - 1 ? PALETTE.gold : '#fffdf4', 'center', 'bold');
  }

  drawButton(ctx, LAYOUT.BUTTONS.again, 'FLY AGAIN', true, false);
  drawButton(ctx, LAYOUT.BUTTONS.nextCourseBtn, 'NEXT COURSE', false, false);
  ctx.restore();
}

// Crashed Overlay: reason/rings/time/score from lastSummary
function drawCrashedOverlay(ctx, game, w, h) {
  ctx.save();
  ctx.fillStyle = 'rgba(8, 29, 48, 0.55)';
  ctx.fillRect(0, 0, w, h);

  panel(ctx, w / 2 - 320, h / 2 - 200, 640, 400, PALETTE.panel, PALETTE.red);
  label(ctx, 'FLIGHT OVER', w / 2, h / 2 - 150, 28, PALETTE.red, 'center', 'bold');

  let sum = game.lastSummary || {};
  let reason = sum.reason || 'Aircraft crashed into terrain or stalled.';
  label(ctx, reason, w / 2, h / 2 - 90, 16, '#fffdf4', 'center', 'bold');
  label(ctx, `Rings Passed: ${sum.rings || 0}/${sum.ringsTotal || 0} | Time: ${formatTime(sum.time || 0)} | Score: ${sum.score || 0}`, w / 2, h / 2 - 45, 13, PALETTE.gold, 'center', 'bold');
  label(ctx, 'Tip: Maintain safe airspeed and pitch angle when navigating rings and terrain.', w / 2, h / 2, 12, '#fffdf4', 'center', 'bold');

  drawButton(ctx, LAYOUT.BUTTONS.retry, 'TRY AGAIN', true, false);
  drawButton(ctx, LAYOUT.BUTTONS.toMenu, 'MENU', false, false);
  ctx.restore();
}

// Paused unchanged
function drawPausedOverlay(ctx, game, w, h) {
  ctx.save();
  ctx.fillStyle = 'rgba(8, 29, 48, 0.75)';
  ctx.fillRect(0, 0, w, h);

  panel(ctx, w / 2 - 220, h / 2 - 180, 440, 360, PALETTE.panel, PALETTE.gold);
  label(ctx, 'PAUSED', w / 2, h / 2 - 130, 24, PALETTE.gold, 'center', 'bold');

  drawButton(ctx, LAYOUT.BUTTONS.resume, 'RESUME', true, false);
  drawButton(ctx, LAYOUT.BUTTONS.restart, 'RESTART', false, false);
  drawButton(ctx, LAYOUT.BUTTONS.quit, 'QUIT TO MENU', false, false);
  ctx.restore();
}
