import { FONT, PALETTE } from './config.js';

export function roundRect(ctx, x, y, w, h, r) {
  if (typeof r === 'number') {
    r = { tl: r, tr: r, br: r, bl: r };
  } else {
    r = Object.assign({ tl: 0, tr: 0, br: 0, bl: 0 }, r);
  }
  ctx.beginPath();
  ctx.moveTo(x + r.tl, y);
  ctx.lineTo(x + w - r.tr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r.tr);
  ctx.lineTo(x + w, y + h - r.br);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r.br, y + h);
  ctx.lineTo(x + r.bl, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r.bl);
  ctx.lineTo(x, y + r.tl);
  ctx.quadraticCurveTo(x, y, x + r.tl, y);
  ctx.closePath();
}

export function panel(ctx, x, y, w, h, fill = PALETTE.panel, stroke = PALETTE.gold) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.35)';
  ctx.shadowBlur = 12;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 6;
  ctx.fillStyle = fill;
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 10);
  ctx.stroke();
  ctx.restore();
}

export function label(ctx, text, x, y, size, color, align = 'left', weight = 'bold') {
  ctx.save();
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';

  // Dark outline / shadow for readability
  ctx.strokeStyle = 'rgba(11, 42, 74, 0.85)';
  ctx.lineWidth = Math.max(3, Math.floor(size * 0.18));
  ctx.lineJoin = 'round';
  ctx.strokeText(text, x, y);

  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
  ctx.restore();
}

// Deterministic pseudo-random helper from index/seed
function pseudo(seed) {
  let x = Math.sin(seed * 99.13 + 1.23) * 43758.5453123;
  return x - Math.floor(x);
}

export function drawSky(ctx, w, h, horizonY, time, weather = 'clear') {
  ctx.save();
  let grad = ctx.createLinearGradient(0, 0, 0, horizonY);
  if (weather === 'golden') {
    grad.addColorStop(0, '#7b2cbf');
    grad.addColorStop(0.4, '#fb8500');
    grad.addColorStop(0.85, '#ffb703');
    grad.addColorStop(1, '#fff7e0');
  } else if (weather === 'showers' || weather === 'storm') {
    grad.addColorStop(0, '#12304a');
    grad.addColorStop(0.45, '#3a5f8a');
    grad.addColorStop(0.85, '#6a8fb0');
    grad.addColorStop(1, '#a3b8cc');
  } else {
    // clear / day
    grad.addColorStop(0, '#0b6fd6');
    grad.addColorStop(0.35, '#35b6ff');
    grad.addColorStop(0.8, '#8de2ff');
    grad.addColorStop(1, '#fffdf4');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, horizonY);

  // Big sun with glow + rays top-right area
  let sunX = w * 0.78;
  let sunY = horizonY * 0.28;
  let sunR = 56;

  let sunGrad = ctx.createRadialGradient(sunX, sunY, 5, sunX, sunY, sunR * 3);
  sunGrad.addColorStop(0, 'rgba(255, 253, 244, 0.95)');
  sunGrad.addColorStop(0.3, weather === 'golden' ? 'rgba(251, 133, 0, 0.6)' : 'rgba(255, 183, 3, 0.5)');
  sunGrad.addColorStop(1, 'rgba(255, 183, 3, 0)');
  ctx.fillStyle = sunGrad;
  ctx.beginPath();
  ctx.arc(sunX, sunY, sunR * 3, 0, Math.PI * 2);
  ctx.fill();

  // Sun disc
  ctx.fillStyle = weather === 'golden' ? '#ff7b00' : '#fffae6';
  ctx.beginPath();
  ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2);
  ctx.fill();

  // Sun rays rotating gently
  ctx.save();
  ctx.translate(sunX, sunY);
  ctx.rotate(time * 0.05);
  ctx.strokeStyle = weather === 'golden' ? 'rgba(255, 230, 150, 0.35)' : 'rgba(255, 255, 255, 0.25)';
  ctx.lineWidth = 4;
  for (let i = 0; i < 8; i++) {
    ctx.rotate(Math.PI / 4);
    ctx.beginPath();
    ctx.moveTo(sunR + 8, 0);
    ctx.lineTo(sunR + 28, 0);
    ctx.stroke();
  }
  ctx.restore();

  // Layered distant island silhouettes on the horizon
  ctx.fillStyle = weather === 'golden' ? '#5a2e52' : weather === 'showers' ? '#2c4763' : '#176b53';
  ctx.beginPath();
  ctx.moveTo(0, horizonY);
  for (let x = 0; x <= w; x += 40) {
    let hDist = Math.sin(x * 0.008 + 1.2) * 22 + Math.cos(x * 0.02) * 12;
    ctx.lineTo(x, horizonY - Math.max(4, hDist));
  }
  ctx.lineTo(w, horizonY);
  ctx.closePath();
  ctx.fill();

  // Second layer of distant islands
  ctx.fillStyle = weather === 'golden' ? '#3e1d42' : weather === 'showers' ? '#1e334a' : '#0d4a36';
  ctx.beginPath();
  ctx.moveTo(0, horizonY);
  for (let x = 0; x <= w; x += 35) {
    let hDist = Math.cos(x * 0.012 + 0.5) * 16 + Math.sin(x * 0.025) * 8;
    ctx.lineTo(x, horizonY - Math.max(2, hDist));
  }
  ctx.lineTo(w, horizonY);
  ctx.closePath();
  ctx.fill();

  // Birds (small dark arcs) drifting by time
  ctx.strokeStyle = '#0b2a4a';
  ctx.lineWidth = 2;
  for (let i = 0; i < 6; i++) {
    let bx = (w * 0.1 + (time * 15 + i * 210) % (w * 1.2)) - w * 0.1;
    let by = horizonY * 0.2 + (pseudo(i + 42) * horizonY * 0.3);
    let wingAngle = Math.sin(time * 4 + i) * 0.4;

    ctx.save();
    ctx.translate(bx, by);
    ctx.beginPath();
    ctx.moveTo(-10, 4 * wingAngle);
    ctx.quadraticCurveTo(0, -6 + 4 * wingAngle, 10, 4 * wingAngle);
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}

export function drawCloud(ctx, x, y, scale, alpha = 0.85) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  // Shadow underside
  ctx.fillStyle = 'rgba(142, 200, 235, 0.4)';
  ctx.beginPath();
  ctx.arc(-20, 10, 26, 0, Math.PI * 2);
  ctx.arc(15, 12, 32, 0, Math.PI * 2);
  ctx.arc(45, 10, 22, 0, Math.PI * 2);
  ctx.fill();

  // Main white puffs
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(-25, 0, 30, 0, Math.PI * 2);
  ctx.arc(10, -5, 38, 0, Math.PI * 2);
  ctx.arc(40, 2, 26, 0, Math.PI * 2);
  ctx.arc(-5, 10, 24, 0, Math.PI * 2);
  ctx.fill();

  // Warm highlight on top
  ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
  ctx.beginPath();
  ctx.arc(5, -16, 20, 0, Math.PI * 2);
  ctx.arc(32, -8, 14, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

export function drawSea(ctx, w, h, horizonY, time) {
  ctx.save();
  let seaH = h - horizonY;
  let seaGrad = ctx.createLinearGradient(0, horizonY, 0, h);
  seaGrad.addColorStop(0, '#0e9fd8');
  seaGrad.addColorStop(0.2, '#0a8bc2');
  seaGrad.addColorStop(0.7, '#076b9e');
  seaGrad.addColorStop(1, '#05486e');
  ctx.fillStyle = seaGrad;
  ctx.fillRect(0, horizonY, w, seaH);

  // Bright sun-glitter path from horizon center-right toward bottom
  let sunPathX = w * 0.78;
  let glitterGrad = ctx.createRadialGradient(sunPathX, horizonY, 10, w * 0.5, h, w * 0.6);
  glitterGrad.addColorStop(0, 'rgba(255, 253, 200, 0.7)');
  glitterGrad.addColorStop(0.4, 'rgba(255, 220, 100, 0.35)');
  glitterGrad.addColorStop(1, 'rgba(14, 159, 216, 0)');
  ctx.fillStyle = glitterGrad;
  ctx.fillRect(0, horizonY, w, seaH);

  // Horizontal sparkle dashes / wave arcs in rows getting denser toward bottom
  ctx.lineWidth = 2;
  let rows = 35;
  for (let r = 0; r < rows; r++) {
    let rowFrac = r / rows;
    let y = horizonY + Math.pow(rowFrac, 1.4) * seaH;
    let alpha = 0.15 + rowFrac * 0.5;
    ctx.strokeStyle = `rgba(255, 255, 255, ${alpha})`;

    let count = Math.floor(8 + rowFrac * 22);
    let speedOffset = time * (12 + rowFrac * 25);

    for (let c = 0; c < count; c++) {
      let seed = r * 100 + c;
      let xBase = (pseudo(seed) * w * 1.4 - w * 0.2 + speedOffset) % (w * 1.2);
      if (xBase < -50) xBase += w * 1.2;

      let dashLen = 10 + pseudo(seed + 1) * 30 * (1 + rowFrac);

      ctx.beginPath();
      ctx.moveTo(xBase, y);
      ctx.lineTo(xBase + dashLen, y);
      ctx.stroke();
    }
  }

  // Foam streaks near horizon
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 15; i++) {
    let fx = (pseudo(i * 33) * w + time * 8) % w;
    let fy = horizonY + pseudo(i * 17) * 40;
    ctx.beginPath();
    ctx.moveTo(fx, fy);
    ctx.quadraticCurveTo(fx + 25, fy + 4, fx + 50, fy);
    ctx.stroke();
  }

  ctx.restore();
}

export function drawTree(ctx, x, y, s, kind = 'palm') {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);

  if (kind === 'palm') {
    // Curved trunk
    ctx.strokeStyle = '#8d5b4c';
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-8, -25, -2, -50);
    ctx.stroke();

    // Coconuts
    ctx.fillStyle = '#5c3a21';
    ctx.beginPath();
    ctx.arc(-3, -48, 4, 0, Math.PI * 2);
    ctx.arc(3, -46, 3.5, 0, Math.PI * 2);
    ctx.fill();

    // Fronds
    let fronds = 6;
    for (let i = 0; i < fronds; i++) {
      ctx.save();
      ctx.translate(-2, -50);
      let angle = (i / fronds) * Math.PI - Math.PI * 0.85;
      ctx.rotate(angle);

      ctx.strokeStyle = '#178a3c';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(20, -10, 38, 5);
      ctx.stroke();

      // Leaflets
      ctx.fillStyle = '#37c94e';
      for (let l = 10; l < 35; l += 6) {
        ctx.beginPath();
        ctx.moveTo(l, 0);
        ctx.lineTo(l + 6, 8);
        ctx.lineTo(l + 3, -4);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }
  } else if (kind === 'pine') {
    // Trunk
    ctx.fillStyle = '#654321';
    ctx.fillRect(-3, -20, 6, 20);

    // Layered triangles
    let layers = 3;
    let colors = ['#178a3c', '#0e7a4f', '#0a5c3b'];
    for (let i = 0; i < layers; i++) {
      let wPx = 32 - i * 6;
      let hPx = 24;
      let yTop = -38 - i * 18;

      ctx.fillStyle = colors[i % colors.length];
      ctx.beginPath();
      ctx.moveTo(0, yTop);
      ctx.lineTo(wPx, yTop + hPx);
      ctx.lineTo(-wPx, yTop + hPx);
      ctx.closePath();
      ctx.fill();
    }
  } else {
    // Round leafy tree
    ctx.fillStyle = '#734222';
    ctx.fillRect(-5, -24, 10, 24);

    ctx.fillStyle = '#37c94e';
    ctx.beginPath();
    ctx.arc(0, -36, 26, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#178a3c';
    ctx.beginPath();
    ctx.arc(10, -42, 18, 0, Math.PI * 2);
    ctx.arc(-12, -32, 16, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

export function drawHouse(ctx, x, y, s, roofColor = '#ef233c', wallColor = '#fffdf4') {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);

  // Walls
  ctx.fillStyle = wallColor;
  ctx.fillRect(-22, -24, 44, 28);
  ctx.strokeStyle = '#12304a';
  ctx.lineWidth = 2;
  ctx.strokeRect(-22, -24, 44, 28);

  // Door
  ctx.fillStyle = '#8d5b4c';
  ctx.fillRect(-6, -12, 12, 16);
  ctx.strokeRect(-6, -12, 12, 16);

  // Windows
  ctx.fillStyle = '#ffb703';
  ctx.fillRect(-16, -20, 8, 8);
  ctx.fillRect(8, -20, 8, 8);
  ctx.strokeRect(-16, -20, 8, 8);
  ctx.strokeRect(8, -20, 8, 8);

  // Roof
  ctx.fillStyle = roofColor;
  ctx.beginPath();
  ctx.moveTo(-28, -24);
  ctx.lineTo(0, -46);
  ctx.lineTo(28, -24);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

export function drawLighthouse(ctx, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);

  // Base rock/foundation
  ctx.fillStyle = '#7a7a7a';
  ctx.beginPath();
  ctx.moveTo(-18, 0);
  ctx.lineTo(18, 0);
  ctx.lineTo(12, -12);
  ctx.lineTo(-12, -12);
  ctx.closePath();
  ctx.fill();

  // Tower body (frustum)
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(-12, -12);
  ctx.lineTo(12, -12);
  ctx.lineTo(7, -68);
  ctx.lineTo(-7, -68);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#12304a';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Red stripes
  ctx.fillStyle = '#ef233c';
  ctx.beginPath();
  ctx.moveTo(-10.2, -24);
  ctx.lineTo(10.2, -24);
  ctx.lineTo(9.1, -38);
  ctx.lineTo(-9.1, -38);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(-8, -52);
  ctx.lineTo(8, -52);
  ctx.lineTo(7.3, -62);
  ctx.lineTo(-7.3, -62);
  ctx.closePath();
  ctx.fill();

  // Lamp room
  ctx.fillStyle = '#12304a';
  ctx.fillRect(-9, -76, 18, 10);
  ctx.fillStyle = '#ffb703';
  ctx.fillRect(-6, -73, 12, 6);

  // Light beam wedge
  let beamGrad = ctx.createLinearGradient(0, -70, 100, -120);
  beamGrad.addColorStop(0, 'rgba(255, 253, 150, 0.65)');
  beamGrad.addColorStop(1, 'rgba(255, 253, 150, 0)');
  ctx.fillStyle = beamGrad;
  ctx.beginPath();
  ctx.moveTo(0, -70);
  ctx.lineTo(120, -140);
  ctx.lineTo(80, -30);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

export function drawBoat(ctx, x, y, s, color = '#ff5d8f', dir = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s * dir, s);

  // Wake
  ctx.strokeStyle = 'rgba(255,255,255,0.7)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-25, 4);
  ctx.lineTo(-45, 10);
  ctx.moveTo(-25, 4);
  ctx.lineTo(-45, -2);
  ctx.stroke();

  // Hull
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-22, 6);
  ctx.lineTo(24, 6);
  ctx.lineTo(16, -4);
  ctx.lineTo(-18, -4);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#12304a';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Cabin
  ctx.fillStyle = '#fffdf4';
  ctx.fillRect(-8, -14, 16, 10);
  ctx.strokeRect(-8, -14, 16, 10);

  // Mast & sail or funnel
  ctx.fillStyle = '#12304a';
  ctx.fillRect(-2, -26, 4, 12);
  ctx.fillStyle = '#ef233c';
  ctx.beginPath();
  ctx.moveTo(2, -24);
  ctx.lineTo(18, -18);
  ctx.lineTo(2, -12);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

export function drawBalloon(ctx, x, y, s, color = '#ffb703', color2 = '#ef233c') {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);

  // Ropes
  ctx.strokeStyle = '#12304a';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-10, 16);
  ctx.lineTo(-5, 26);
  ctx.moveTo(10, 16);
  ctx.lineTo(5, 26);
  ctx.stroke();

  // Basket
  ctx.fillStyle = '#8d5b4c';
  ctx.fillRect(-6, 26, 12, 12);
  ctx.strokeRect(-6, 26, 12, 12);

  // Balloon body
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(0, -10, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Stripe color2
  ctx.fillStyle = color2;
  ctx.beginPath();
  ctx.arc(0, -10, 26, Math.PI * 0.4, Math.PI * 0.9);
  ctx.lineTo(0, 16);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

export function drawRingGate(ctx, x, y, rx, ry, color = '#ffb703', number = 1, active = true, time = 0) {
  ctx.save();
  ctx.translate(x, y);

  let pulse = active ? 1 + Math.sin(time * 6) * 0.08 : 1;
  let currentRx = rx * pulse;
  let currentRy = ry * pulse;

  // Outer glow
  let glowGrad = ctx.createRadialGradient(0, 0, currentRx * 0.7, 0, 0, currentRx * 1.3);
  glowGrad.addColorStop(0, active ? 'rgba(255, 183, 3, 0.5)' : 'rgba(255, 255, 255, 0.15)');
  glowGrad.addColorStop(1, 'rgba(255, 183, 3, 0)');
  ctx.fillStyle = glowGrad;
  ctx.beginPath();
  ctx.ellipse(0, 0, currentRx * 1.3, currentRy * 1.3, 0, 0, Math.PI * 2);
  ctx.fill();

  // Outer ring stroke
  ctx.strokeStyle = active ? '#ffffff' : 'rgba(255,255,255,0.4)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.ellipse(0, 0, currentRx, currentRy, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Thick colored band
  ctx.strokeStyle = color;
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.ellipse(0, 0, currentRx - 7, currentRy - 7, 0, 0, Math.PI * 2);
  ctx.stroke();

  // White inner edge
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(0, 0, currentRx - 14, currentRy - 14, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Small chevron markers around it
  ctx.fillStyle = active ? '#ef233c' : 'rgba(235,35,60,0.4)';
  let chevrons = 6;
  for (let i = 0; i < chevrons; i++) {
    let angle = (i / chevrons) * Math.PI * 2 + (active ? time * 2 : 0);
    let cx = Math.cos(angle) * (currentRx + 12);
    let cy = Math.sin(angle) * (currentRy + 12);

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle + Math.PI / 2);
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.lineTo(6, 6);
    ctx.lineTo(-6, 6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Number badge at top
  let badgeY = -currentRy - 28;
  ctx.fillStyle = PALETTE.navy;
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, badgeY, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  label(ctx, `${number}`, 0, badgeY, 16, '#ffffff', 'center', 'bold');

  ctx.restore();
}

export function drawAircraft(ctx, x, y, scale, aircraft, rollDeg = 0, pitchDeg = 0, time = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  let rollRad = (rollDeg * Math.PI) / 180;
  let pitchRad = (pitchDeg * Math.PI) / 180;
  ctx.rotate(rollRad);
  ctx.translate(0, pitchRad * 40);

  let kind = (aircraft && aircraft.kind) || 'biplane';
  let primaryCol = (aircraft && aircraft.color) || '#ef233c';
  let secondaryCol = (aircraft && aircraft.color2) || '#fffdf4';
  let accentCol = (aircraft && aircraft.accent) || '#ffb703';

  // Soft shadow ellipse below
  ctx.save();
  ctx.scale(1, 0.3);
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath();
  ctx.arc(0, 160 / scale, 60, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // === REAR THREE-QUARTER CHASE VIEW OF THE HERO ===
  if (kind === 'jet') {
    // Swept main wings with colored tips + aileron lines + engine nacelles under wings + exhaust glow circles
    ctx.fillStyle = primaryCol;
    ctx.beginPath();
    ctx.moveTo(0, -50);
    ctx.lineTo(130, 20);
    ctx.lineTo(100, 45);
    ctx.lineTo(0, 25);
    ctx.lineTo(-100, 45);
    ctx.lineTo(-130, 20);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#12304a';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Coloured wingtips
    ctx.fillStyle = accentCol;
    ctx.beginPath();
    ctx.moveTo(110, 8);
    ctx.lineTo(130, 20);
    ctx.lineTo(115, 30);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-110, 8);
    ctx.lineTo(-130, 20);
    ctx.lineTo(-115, 30);
    ctx.closePath();
    ctx.fill();

    // Aileron panel lines on wings
    ctx.strokeStyle = '#12304a';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(60, 25);
    ctx.lineTo(105, 30);
    ctx.moveTo(-60, 25);
    ctx.lineTo(-105, 30);
    ctx.stroke();

    // Engine nacelles under wings
    for (let wingX of [-55, 55]) {
      ctx.fillStyle = '#223848';
      ctx.fillRect(wingX - 8, 10, 16, 35);
      ctx.strokeRect(wingX - 8, 10, 16, 35);
      // Exhaust glow
      let ngGlow = ctx.createRadialGradient(wingX, 45, 1, wingX, 45, 12);
      ngGlow.addColorStop(0, '#ffffff');
      ngGlow.addColorStop(0.4, '#35b6ff');
      ngGlow.addColorStop(1, 'rgba(53, 182, 255, 0)');
      ctx.fillStyle = ngGlow;
      ctx.beginPath();
      ctx.arc(wingX, 45, 12, 0, Math.PI * 2);
      ctx.fill();
    }

    // Fuselage shading (darker sides, lighter centre stripe)
    ctx.fillStyle = '#d0d7de';
    ctx.beginPath();
    ctx.ellipse(0, 0, 24, 75, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Lighter centre stripe on fuselage
    ctx.fillStyle = secondaryCol;
    ctx.beginPath();
    ctx.ellipse(0, 0, 10, 75, 0, 0, Math.PI * 2);
    ctx.fill();

    // Racing stripes along fuselage in accentCol
    ctx.fillStyle = accentCol;
    ctx.fillRect(-6, -60, 12, 120);

    // Panel lines on fuselage
    ctx.strokeStyle = '#12304a';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-20, -40);
    ctx.lineTo(20, -40);
    ctx.moveTo(-22, 10);
    ctx.lineTo(22, 10);
    ctx.moveTo(-16, 45);
    ctx.lineTo(16, 45);
    ctx.stroke();

    // Cockpit canopy with bright highlight near nose
    ctx.fillStyle = 'rgba(53, 182, 255, 0.8)';
    ctx.beginPath();
    ctx.ellipse(0, -18, 12, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Canopy highlight
    ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
    ctx.beginPath();
    ctx.ellipse(-3, -24, 4, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Vertical tail fin rising toward viewer at the tail (triangle + accent + registration 'SKY-24')
    ctx.fillStyle = primaryCol;
    ctx.beginPath();
    ctx.moveTo(0, 50);
    ctx.lineTo(0, 92);
    ctx.lineTo(18, 80);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = accentCol;
    ctx.beginPath();
    ctx.moveTo(3, 58);
    ctx.lineTo(3, 84);
    ctx.lineTo(12, 78);
    ctx.closePath();
    ctx.fill();

    label(ctx, 'SKY-24', 28, 72, 8, '#12304a', 'left', 'bold');

    // Horizontal stabilisers
    ctx.fillStyle = primaryCol;
    ctx.beginPath();
    ctx.moveTo(0, 55);
    ctx.lineTo(45, 70);
    ctx.lineTo(-45, 70);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Twin jet main exhausts at rear
    for (let exX of [-12, 12]) {
      let exhaustGrad = ctx.createRadialGradient(exX, 75, 2, exX, 75, 22);
      exhaustGrad.addColorStop(0, '#ffffff');
      exhaustGrad.addColorStop(0.3, '#35b6ff');
      exhaustGrad.addColorStop(1, 'rgba(53, 182, 255, 0)');
      ctx.fillStyle = exhaustGrad;
      ctx.beginPath();
      ctx.arc(exX, 75, 22, 0, Math.PI * 2);
      ctx.fill();
    }

  } else if (kind === 'seaplane' || kind === 'float') {
    // Seaplane / Float plane
    ctx.fillStyle = primaryCol;
    ctx.beginPath();
    ctx.moveTo(0, -15);
    ctx.lineTo(140, 10);
    ctx.lineTo(130, 28);
    ctx.lineTo(0, 15);
    ctx.lineTo(-130, 28);
    ctx.lineTo(-140, 10);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#12304a';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Coloured wingtips
    ctx.fillStyle = accentCol;
    ctx.beginPath();
    ctx.moveTo(120, 14);
    ctx.lineTo(140, 10);
    ctx.lineTo(125, 24);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-120, 14);
    ctx.lineTo(-140, 10);
    ctx.lineTo(-125, 24);
    ctx.closePath();
    ctx.fill();

    // Aileron lines
    ctx.strokeStyle = '#12304a';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(70, 18);
    ctx.lineTo(115, 22);
    ctx.moveTo(-70, 18);
    ctx.lineTo(-115, 22);
    ctx.stroke();

    // Fuselage shading
    ctx.fillStyle = '#d0d7de';
    ctx.beginPath();
    ctx.ellipse(0, 0, 22, 70, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = secondaryCol;
    ctx.beginPath();
    ctx.ellipse(0, 0, 9, 70, 0, 0, Math.PI * 2);
    ctx.fill();

    // Racing stripes
    ctx.fillStyle = accentCol;
    ctx.fillRect(-5, -55, 10, 110);

    // Panel lines
    ctx.strokeStyle = '#12304a';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-18, -35);
    ctx.lineTo(18, -35);
    ctx.moveTo(-20, 15);
    ctx.lineTo(20, 15);
    ctx.stroke();

    // Canopy with highlight
    ctx.fillStyle = 'rgba(53, 182, 255, 0.8)';
    ctx.beginPath();
    ctx.ellipse(0, -10, 14, 24, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
    ctx.beginPath();
    ctx.ellipse(-4, -16, 4, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Twin floats underneath with struts
    for (let side of [-45, 45]) {
      ctx.save();
      ctx.translate(side, 10);
      ctx.strokeStyle = '#12304a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, -15);
      ctx.lineTo(0, 0);
      ctx.stroke();

      ctx.fillStyle = '#ef233c';
      ctx.beginPath();
      ctx.ellipse(0, 10, 10, 50, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Tail stabilisers and vertical fin with registration
    ctx.fillStyle = primaryCol;
    ctx.beginPath();
    ctx.moveTo(0, 60);
    ctx.lineTo(35, 75);
    ctx.lineTo(-35, 75);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, 60);
    ctx.lineTo(0, 92);
    ctx.lineTo(16, 82);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    label(ctx, 'SKY-24', 22, 75, 8, '#12304a', 'left', 'bold');

    // Propeller spinner & blurred prop disc at nose
    ctx.fillStyle = accentCol;
    ctx.beginPath();
    ctx.arc(0, -55, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.save();
    ctx.translate(0, -55);
    ctx.rotate(time * 35);
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-45, 0);
    ctx.lineTo(45, 0);
    ctx.moveTo(0, -45);
    ctx.lineTo(0, 45);
    ctx.stroke();
    ctx.restore();

  } else if (kind === 'biplane') {
    // Biplane (Classic Stunt / Rally plane)
    // Lower wing
    ctx.fillStyle = accentCol;
    ctx.beginPath();
    ctx.moveTo(0, 5);
    ctx.lineTo(120, 20);
    ctx.lineTo(110, 35);
    ctx.lineTo(0, 25);
    ctx.lineTo(-110, 35);
    ctx.lineTo(-120, 20);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Fuselage shading
    ctx.fillStyle = '#d0d7de';
    ctx.beginPath();
    ctx.ellipse(0, 0, 20, 75, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = primaryCol;
    ctx.beginPath();
    ctx.ellipse(0, 0, 8, 75, 0, 0, Math.PI * 2);
    ctx.fill();

    // Racing stripes
    ctx.fillStyle = accentCol;
    ctx.fillRect(-5, -60, 10, 120);

    // Panel lines
    ctx.strokeStyle = '#12304a';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-18, -40);
    ctx.lineTo(18, -40);
    ctx.moveTo(-18, 10);
    ctx.lineTo(18, 10);
    ctx.stroke();

    // Upper wing
    ctx.fillStyle = secondaryCol;
    ctx.beginPath();
    ctx.moveTo(0, -35);
    ctx.lineTo(135, -20);
    ctx.lineTo(125, -2);
    ctx.lineTo(0, -12);
    ctx.lineTo(-125, -2);
    ctx.lineTo(-135, -20);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Struts between wings
    ctx.strokeStyle = '#12304a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(60, -15);
    ctx.lineTo(60, 12);
    ctx.moveTo(-60, -15);
    ctx.lineTo(-60, 12);
    ctx.stroke();

    // Cockpit opening / canopy highlight
    ctx.fillStyle = '#12304a';
    ctx.beginPath();
    ctx.ellipse(0, -8, 10, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
    ctx.beginPath();
    ctx.ellipse(-2, -12, 3, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Tail stabilisers and vertical fin
    ctx.fillStyle = primaryCol;
    ctx.beginPath();
    ctx.moveTo(0, 65);
    ctx.lineTo(40, 80);
    ctx.lineTo(-40, 80);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, 65);
    ctx.lineTo(0, 100);
    ctx.lineTo(18, 90);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Registration text on wing
    label(ctx, 'SKY-24', 50, -12, 9, '#12304a', 'center', 'bold');

    // Propeller & blurred prop disc
    ctx.fillStyle = accentCol;
    ctx.beginPath();
    ctx.arc(0, -62, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.save();
    ctx.translate(0, -62);
    ctx.rotate(time * 40);
    ctx.strokeStyle = 'rgba(255,255,255,0.8)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-42, 0);
    ctx.lineTo(42, 0);
    ctx.moveTo(0, -42);
    ctx.lineTo(0, 42);
    ctx.stroke();
    ctx.restore();

  } else if (kind === 'cargo' || kind === 'hauler') {
    // Cargo Hauler - boxy twin engine airliner / cargo
    ctx.fillStyle = primaryCol;
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(160, 15);
    ctx.lineTo(150, 38);
    ctx.lineTo(0, 20);
    ctx.lineTo(-150, 38);
    ctx.lineTo(-160, 15);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Coloured wingtips
    ctx.fillStyle = accentCol;
    ctx.beginPath();
    ctx.moveTo(140, 20);
    ctx.lineTo(160, 15);
    ctx.lineTo(145, 32);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-140, 20);
    ctx.lineTo(-160, 15);
    ctx.lineTo(-145, 32);
    ctx.closePath();
    ctx.fill();

    // Aileron lines
    ctx.strokeStyle = '#12304a';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(80, 25);
    ctx.lineTo(135, 30);
    ctx.moveTo(-80, 25);
    ctx.lineTo(-135, 30);
    ctx.stroke();

    // Twin engine nacelles under wings with blurred prop discs
    for (let side of [-75, 75]) {
      ctx.fillStyle = secondaryCol;
      ctx.fillRect(side - 10, -15, 20, 45);
      ctx.strokeRect(side - 10, -15, 20, 45);

      ctx.save();
      ctx.translate(side, -15);
      ctx.rotate(time * 30);
      ctx.strokeStyle = 'rgba(255,255,255,0.8)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-20, 0);
      ctx.lineTo(20, 0);
      ctx.stroke();
      ctx.restore();
    }

    // Boxy Fuselage shading & window dots row
    ctx.fillStyle = '#d0d7de';
    ctx.fillRect(-28, -55, 56, 120);
    ctx.strokeRect(-28, -55, 56, 120);

    ctx.fillStyle = secondaryCol;
    ctx.fillRect(-10, -55, 20, 120);

    // Window dots row along fuselage
    ctx.fillStyle = '#12304a';
    for (let wy = -40; wy < 40; wy += 12) {
      ctx.beginPath();
      ctx.arc(-18, wy, 3, 0, Math.PI * 2);
      ctx.arc(18, wy, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Racing stripes
    ctx.fillStyle = accentCol;
    ctx.fillRect(-4, -55, 8, 120);

    // Rear ramp lines
    ctx.strokeStyle = '#12304a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-28, 50);
    ctx.lineTo(28, 50);
    ctx.moveTo(-15, 50);
    ctx.lineTo(-15, 65);
    ctx.moveTo(15, 50);
    ctx.lineTo(15, 65);
    ctx.stroke();

    // Cockpit windshield with highlight
    ctx.fillStyle = 'rgba(53, 182, 255, 0.8)';
    ctx.fillRect(-20, -50, 40, 20);
    ctx.strokeRect(-20, -50, 40, 20);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
    ctx.fillRect(-12, -46, 10, 8);

    // Tail stabilisers & twin vertical fins with registration
    ctx.fillStyle = primaryCol;
    ctx.beginPath();
    ctx.moveTo(0, 60);
    ctx.lineTo(50, 75);
    ctx.lineTo(-50, 75);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    for (let fSide of [-38, 38]) {
      ctx.fillStyle = primaryCol;
      ctx.beginPath();
      ctx.moveTo(fSide, 65);
      ctx.lineTo(fSide + (fSide < 0 ? -12 : 12), 95);
      ctx.lineTo(fSide, 95);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    label(ctx, 'SKY-24', 0, 15, 9, '#12304a', 'center', 'bold');

  } else {
    // Default / Airliner or Monoplane
    ctx.fillStyle = primaryCol;
    ctx.beginPath();
    ctx.moveTo(0, -20);
    ctx.lineTo(150, 10);
    ctx.lineTo(140, 32);
    ctx.lineTo(0, 15);
    ctx.lineTo(-140, 32);
    ctx.lineTo(-150, 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Coloured wingtips
    ctx.fillStyle = accentCol;
    ctx.beginPath();
    ctx.moveTo(130, 15);
    ctx.lineTo(150, 10);
    ctx.lineTo(135, 26);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-130, 15);
    ctx.lineTo(-150, 10);
    ctx.lineTo(-135, 26);
    ctx.closePath();
    ctx.fill();

    // Aileron lines
    ctx.strokeStyle = '#12304a';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(70, 18);
    ctx.lineTo(125, 25);
    ctx.moveTo(-70, 18);
    ctx.lineTo(-125, 25);
    ctx.stroke();

    // Fuselage shading & window dots row
    ctx.fillStyle = '#d0d7de';
    ctx.beginPath();
    ctx.ellipse(0, 0, 24, 80, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = secondaryCol;
    ctx.beginPath();
    ctx.ellipse(0, 0, 9, 80, 0, 0, Math.PI * 2);
    ctx.fill();

    // Racing stripes
    ctx.fillStyle = accentCol;
    ctx.fillRect(-5, -70, 10, 140);

    // Window dots row for airliner
    ctx.fillStyle = '#12304a';
    for (let wy = -35; wy < 30; wy += 10) {
      ctx.beginPath();
      ctx.arc(-14, wy, 2.5, 0, Math.PI * 2);
      ctx.arc(14, wy, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Canopy with highlight
    ctx.fillStyle = 'rgba(53, 182, 255, 0.8)';
    ctx.beginPath();
    ctx.ellipse(0, -22, 12, 24, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
    ctx.beginPath();
    ctx.ellipse(-3, -28, 4, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Tail stabilisers and vertical fin with registration
    ctx.fillStyle = primaryCol;
    ctx.beginPath();
    ctx.moveTo(0, 65);
    ctx.lineTo(45, 82);
    ctx.lineTo(-45, 82);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, 65);
    ctx.lineTo(0, 100);
    ctx.lineTo(20, 90);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    label(ctx, 'SKY-24', 25, 80, 8, '#12304a', 'left', 'bold');
  }

  // Navigation lights (red left wingtip, green right, white tail strobe blinking by time)
  let strobeOn = Math.floor(time * 6) % 2 === 0;

  ctx.fillStyle = '#ef233c';
  ctx.beginPath();
  ctx.arc(-145, 12, 5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#37c94e';
  ctx.beginPath();
  ctx.arc(145, 12, 5, 0, Math.PI * 2);
  ctx.fill();

  if (strobeOn) {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 98, 6, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

export function drawGauge(ctx, x, y, r, value, min, max, title, unit, color = '#ffb703') {
  ctx.save();
  ctx.translate(x, y);

  // Dark bezel
  ctx.fillStyle = '#081d30';
  ctx.beginPath();
  ctx.arc(0, 0, r + 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#12304a';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Cream face
  ctx.fillStyle = '#fffdf4';
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();

  // Tick marks
  ctx.strokeStyle = '#12304a';
  ctx.lineWidth = 1.5;
  let ticks = 8;
  for (let i = 0; i <= ticks; i++) {
    let angle = Math.PI * 0.75 + (i / ticks) * Math.PI * 1.5;
    let x1 = Math.cos(angle) * (r - 6);
    let y1 = Math.sin(angle) * (r - 6);
    let x2 = Math.cos(angle) * (r - 2);
    let y2 = Math.sin(angle) * (r - 2);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }

  // Coloured arc
  ctx.strokeStyle = color;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, 0, r - 8, Math.PI * 0.75, Math.PI * 1.85, false);
  ctx.stroke();

  // Needle angle
  let norm = (value - min) / (max - min);
  norm = Math.max(0, Math.min(1, norm));
  let needleAngle = Math.PI * 0.75 + norm * Math.PI * 1.5;

  ctx.strokeStyle = '#ef233c';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(Math.cos(needleAngle) * (r - 6), Math.sin(needleAngle) * (r - 6));
  ctx.stroke();

  // Centre cap (needle hub small)
  ctx.fillStyle = '#12304a';
  ctx.beginPath();
  ctx.arc(0, 0, 2.5, 0, Math.PI * 2);
  ctx.fill();

  // Small dark rounded box at bottom inside gauge (y + r*0.52) for digital readout + unit
  let boxY = r * 0.52;
  let boxW = r * 1.1;
  let boxH = 20;
  ctx.fillStyle = 'rgba(8, 29, 48, 0.9)';
  roundRect(ctx, -boxW / 2, boxY - boxH / 2, boxW, boxH, 4);
  ctx.fill();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.5;
  roundRect(ctx, -boxW / 2, boxY - boxH / 2, boxW, boxH, 4);
  ctx.stroke();

  label(ctx, `${Math.round(value)} ${unit}`, 0, boxY, 10, '#ffffff', 'center', 'bold');

  // Title moved to y - r*0.58 (near top inside face), size max(8, r*0.20)
  let titleSize = Math.max(8, r * 0.20);
  label(ctx, title, 0, -r * 0.58, titleSize, '#081d30', 'center', 'bold');

  ctx.restore();
}

export function drawCompassTape(ctx, x, y, w, heading) {
  ctx.save();
  ctx.translate(x, y);

  // Background box
  ctx.fillStyle = 'rgba(8, 29, 48, 0.85)';
  roundRect(ctx, -w / 2, -18, w, 36, 6);
  ctx.fill();
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 2;
  roundRect(ctx, -w / 2, -18, w, 36, 6);
  ctx.stroke();

  ctx.save();
  ctx.beginPath();
  ctx.rect(-w / 2 + 4, -18, w - 8, 36);
  ctx.clip();

  // Heading ticks scrolling: degPerPx = 0.42 so 15-degree ticks are ~36 px apart and tape shows +-60 deg
  let degPerPx = 0.42;
  let centerDeg = heading % 360;

  ctx.fillStyle = '#fffdf4';
  ctx.font = `bold 11px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  let startDeg = Math.floor((centerDeg - (w / 2) * degPerPx) / 15) * 15;
  let endDeg = Math.floor(centerDeg + (w / 2) * degPerPx);

  for (let d = startDeg; d <= endDeg; d += 15) {
    let normD = (d % 360 + 360) % 360;
    let xPos = (d - centerDeg) / degPerPx;

    // Tick
    ctx.strokeStyle = '#fffdf4';
    ctx.lineWidth = normD % 90 === 0 ? 2 : 1;
    ctx.beginPath();
    ctx.moveTo(xPos, -12);
    ctx.lineTo(xPos, -6);
    ctx.stroke();

    // Label only every 30 degrees (N/E/S/W at cardinals, numbers every 30)
    let isCardinal = (normD % 90 === 0);
    let isThirty = (normD % 30 === 0);

    if (isCardinal || isThirty) {
      let txt = `${normD}`;
      if (normD === 0) txt = 'N';
      else if (normD === 90) txt = 'E';
      else if (normD === 180) txt = 'S';
      else if (normD === 270) txt = 'W';

      ctx.fillText(txt, xPos, 4);
    }
  }

  ctx.restore();

  // Centre digital heading box and caret marker (so it doesn't overlap labels)
  ctx.fillStyle = '#081d30';
  roundRect(ctx, -22, -32, 44, 20, 4);
  ctx.fill();
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 1.5;
  roundRect(ctx, -22, -32, 44, 20, 4);
  ctx.stroke();

  label(ctx, `${Math.round((heading % 360 + 360) % 360)}°`, 0, -22, 11, '#ffffff', 'center', 'bold');

  ctx.fillStyle = '#ef233c';
  ctx.beginPath();
  ctx.moveTo(0, -12);
  ctx.lineTo(-5, -18);
  ctx.lineTo(5, -18);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

export function drawCockpit(ctx, w, h, aircraft, flight) {
  ctx.save();

  // Dark navy dashboard across the bottom ~190px
  let dashH = 190;
  let dashY = h - dashH;

  ctx.fillStyle = '#0b2a4a';
  ctx.fillRect(0, dashY, w, dashH);

  // Dashboard top contour & border
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, dashY);
  ctx.lineTo(w, dashY);
  ctx.stroke();

  // Windshield pillars left/right/top with rivets
  ctx.strokeStyle = '#081d30';
  ctx.lineWidth = 24;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(w * 0.22, dashY);
  ctx.moveTo(w, 0);
  ctx.lineTo(w * 0.78, dashY);
  ctx.stroke();

  // Rivets along pillars
  ctx.fillStyle = '#ffb703';
  for (let t = 0.1; t < 0.9; t += 0.15) {
    let rx1 = w * 0.22 * t;
    let ry1 = dashY * t;
    ctx.beginPath();
    ctx.arc(rx1, ry1, 3, 0, Math.PI * 2);
    ctx.arc(w - rx1, ry1, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  // Sun visor tint band at top
  let visorGrad = ctx.createLinearGradient(0, 0, 0, 75);
  visorGrad.addColorStop(0, 'rgba(11, 42, 74, 0.75)');
  visorGrad.addColorStop(1, 'rgba(11, 42, 74, 0)');
  ctx.fillStyle = visorGrad;
  ctx.fillRect(0, 0, w, 75);

  // Nose cowling hint centre-bottom
  ctx.fillStyle = '#081d30';
  ctx.beginPath();
  ctx.moveTo(w * 0.4, dashY);
  ctx.lineTo(w * 0.5, dashY - 35);
  ctx.lineTo(w * 0.6, dashY);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Lit round instruments (Airspeed, Altimeter, Heading Gyro, Vertical Speed, Fuel)
  let speed = (flight && flight.speed) || 140;
  let alt = (flight && flight.alt) || 1200;
  let heading = (flight && flight.heading) || 45;
  let climb = (flight && flight.climb) || 0;
  let fuel = (flight && flight.fuel) || 85;

  let gaugeY = dashY + 75;
  drawGauge(ctx, w * 0.22, gaugeY, 40, speed, 0, 300, 'AIRSPEED', 'KT', '#35b6ff');
  drawGauge(ctx, w * 0.37, gaugeY, 40, alt, 0, 5000, 'ALTITUDE', 'FT', '#37c94e');
  drawGauge(ctx, w * 0.52, gaugeY, 40, heading, 0, 360, 'HEADING', 'DEG', '#ffb703');
  drawGauge(ctx, w * 0.67, gaugeY, 40, climb, -2000, 2000, 'VERT SPD', 'FPM', '#ff5d8f');
  drawGauge(ctx, w * 0.82, gaugeY, 40, fuel, 0, 100, 'FUEL', '%', '#fb8500');

  // Throttle quadrant lever right side
  ctx.save();
  ctx.translate(w * 0.94, dashY + 90);
  ctx.fillStyle = '#12304a';
  ctx.fillRect(-12, -45, 24, 90);
  ctx.strokeRect(-12, -45, 24, 90);
  // Lever slot
  ctx.strokeStyle = '#05121e';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, -35);
  ctx.lineTo(0, 35);
  ctx.stroke();
  // Knob
  ctx.fillStyle = '#ef233c';
  ctx.beginPath();
  ctx.arc(0, -15, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  label(ctx, 'THROTTLE', 0, 55, 10, '#fffdf4', 'center', 'bold');
  ctx.restore();

  // Warning lights row
  let warnY = dashY + 20;
  let warns = [
    { label: 'OIL', active: false },
    { label: 'FUEL', active: fuel < 15 },
    { label: 'GEN', active: false },
    { label: 'STALL', alt: false }
  ];

  for (let i = 0; i < warns.length; i++) {
    let wx = w * 0.35 + i * 55;
    let wActive = warns[i].active;

    ctx.fillStyle = wActive ? '#ef233c' : '#333333';
    ctx.beginPath();
    ctx.arc(wx, warnY, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#12304a';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    label(ctx, warns[i].label, wx, warnY + 16, 9, wActive ? '#ef233c' : '#88aacc', 'center', 'bold');
  }

  // Compass tape at top centre of cockpit view
  drawCompassTape(ctx, w * 0.5, 45, 260, heading);

  ctx.restore();
}

export function drawMinimap(ctx, rect, islands = [], rings = [], nextRing = 0, plane = { x: 0, z: 0, heading: 0 }, destIsland = null) {
  ctx.save();

  // Sea-blue panel background
  ctx.fillStyle = '#076b9e';
  roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 12);
  ctx.fill();
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 2.5;
  roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 12);
  ctx.stroke();

  // Clip to minimap rect
  ctx.save();
  ctx.beginPath();
  ctx.rect(rect.x + 2, rect.y + 2, rect.w - 4, rect.h - 4);
  ctx.clip();

  // World bounds mapping: x -7500..7500, z -6000..6000 into rect
  let worldMinX = -7500, worldMaxX = 7500;
  let worldMinZ = -6000, worldMaxZ = 6000;

  function toMapCoord(wx, wz) {
    let nx = (wx - worldMinX) / (worldMaxX - worldMinX);
    let nz = (wz - worldMinZ) / (worldMaxZ - worldMinZ);
    return {
      x: rect.x + nx * rect.w,
      y: rect.y + nz * rect.h
    };
  }

  // Draw island blobs (sand + green)
  for (let isl of islands) {
    let pt = toMapCoord(isl.x, isl.z);
    let rPx = Math.max(12, (isl.r || 400) * (rect.w / 15000));

    // Sand base
    ctx.fillStyle = '#ffe3a3';
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, rPx, 0, Math.PI * 2);
    ctx.fill();

    // Green centre
    ctx.fillStyle = '#37c94e';
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, rPx * 0.7, 0, Math.PI * 2);
    ctx.fill();

    // Dest island gold ring + 'RWY' tag offset so it never sits under the title
    if (destIsland && (isl.id === destIsland.id || isl.name === destIsland.name)) {
      ctx.strokeStyle = '#ffb703';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, rPx + 6, 0, Math.PI * 2);
      ctx.stroke();

      label(ctx, 'RWY', pt.x + rPx + 14, pt.y, 10, '#ffb703', 'left', 'bold');
    }
  }

  // Ring dots (passed green, next pulsing gold, future white)
  for (let i = 0; i < rings.length; i++) {
    let ring = rings[i];
    let pt = toMapCoord(ring.x, ring.z);
    let isNext = (i === nextRing);
    let isPassed = (i < nextRing);

    ctx.fillStyle = isPassed ? '#37c94e' : isNext ? '#ffb703' : '#ffffff';
    let dotR = isNext ? 6 : 4;

    ctx.beginPath();
    ctx.arc(pt.x, pt.y, dotR, 0, Math.PI * 2);
    ctx.fill();

    if (isNext) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, dotR + 4, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  // Route line connecting rings
  if (rings.length > 1) {
    ctx.strokeStyle = 'rgba(255, 183, 3, 0.45)';
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    for (let i = 0; i < rings.length; i++) {
      let pt = toMapCoord(rings[i].x, rings[i].z);
      if (i === 0) ctx.moveTo(pt.x, pt.y);
      else ctx.lineTo(pt.x, pt.y);
    }
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Plane arrow rotated by heading
  let planePt = toMapCoord(plane.x, plane.z);
  ctx.save();
  ctx.translate(planePt.x, planePt.y);
  ctx.rotate((plane.heading * Math.PI) / 180);

  ctx.fillStyle = '#ef233c';
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, -10);
  ctx.lineTo(7, 8);
  ctx.lineTo(0, 4);
  ctx.lineTo(-7, 8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  ctx.restore(); // clip restore

  // North arrow top-right
  ctx.fillStyle = '#fffdf4';
  ctx.font = `bold 12px ${FONT}`;
  ctx.textAlign = 'right';
  ctx.fillText('N ▲', rect.x + rect.w - 12, rect.y + 20);

  // Shorten title to 'MAP' at top-left inside
  label(ctx, 'MAP', rect.x + 16, rect.y + 18, 12, '#fffdf4', 'left', 'bold');

  ctx.restore();
}

export function drawStatBar(ctx, x, y, w, h, frac, color = '#ffb703', labelText = '', valueText = '') {
  ctx.save();
  ctx.translate(x, y);

  // Background
  ctx.fillStyle = 'rgba(11, 42, 74, 0.85)';
  roundRect(ctx, 0, 0, w, h, 6);
  ctx.fill();
  ctx.strokeStyle = '#12304a';
  ctx.lineWidth = 2;
  roundRect(ctx, 0, 0, w, h, 6);
  ctx.stroke();

  // Clamped fraction
  let f = Math.max(0, Math.min(1, frac));

  // Fill bar
  if (f > 0) {
    ctx.save();
    roundRect(ctx, 2, 2, (w - 4) * f, h - 4, 4);
    ctx.clip();

    let grad = ctx.createLinearGradient(0, 2, 0, h - 2);
    grad.addColorStop(0, color);
    grad.addColorStop(1, '#0b2a4a');
    ctx.fillStyle = grad;
    ctx.fillRect(2, 2, w - 4, h - 4);

    // Shine highlight
    ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.fillRect(2, 2, w - 4, (h - 4) * 0.4);

    ctx.restore();
  }

  // Label text: put label left inside with dark outline or above-left; value right; ensure both readable on any fill.
  // We draw label above-left or left inside with outline. Using our label function which already has a strong dark outline/shadow!
  if (labelText) {
    label(ctx, labelText, 12, h / 2, 10, '#fffdf4', 'left', 'bold');
  }
  if (valueText) {
    label(ctx, valueText, w - 12, h / 2, 10, '#fffdf4', 'right', 'bold');
  }

  ctx.restore();
}
