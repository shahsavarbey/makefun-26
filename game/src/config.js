export const VIEW = { w: 1280, h: 720 };

export const FONT = "Verdana, 'Trebuchet MS', Arial, sans-serif";

export const PALETTE = {
  ink: '#12304a',
  paper: '#fff7e0',
  cream: '#fffdf4',
  sky: '#35b6ff',
  skyDeep: '#0b6fd6',
  sea: '#0e9fd8',
  seaDeep: '#076b9e',
  sand: '#ffe3a3',
  grass: '#37c94e',
  grassDark: '#178a3c',
  leaf: '#0e7a4f',
  gold: '#ffb703',
  orange: '#fb8500',
  red: '#ef233c',
  pink: '#ff5d8f',
  purple: '#7b2cbf',
  teal: '#00b4a2',
  white: '#ffffff',
  navy: '#0b2a4a',
  panel: 'rgba(8,42,74,0.82)',
  panelLight: 'rgba(255,253,244,0.94)'
};

export const LAYOUT = {
  courseCellRect(i) {
    return {
      x: 970 + (i % 4) * 72,
      y: 156 + Math.floor(i / 4) * 54,
      w: 66,
      h: 46
    };
  },
  aircraftCardRect() {
    return { x: 24, y: 150, w: 300, h: 330 };
  },
  mapRect() {
    return { x: 344, y: 150, w: 606, h: 330 };
  },
  BUTTONS: {
    fly: { x: 490, y: 612, w: 300, h: 62, label: 'TAKE OFF' },
    howto: { x: 24, y: 612, w: 210, h: 62, label: 'HOW TO FLY' },
    sound: { x: 1046, y: 612, w: 210, h: 62, label: 'SOUND' },
    prevPlane: { x: 40, y: 500, w: 128, h: 52, label: '< PLANE' },
    nextPlane: { x: 180, y: 500, w: 128, h: 52, label: 'PLANE >' },
    prevCourse: { x: 970, y: 500, w: 128, h: 52, label: '< COURSE' },
    nextCourse: { x: 1112, y: 500, w: 128, h: 52, label: 'COURSE >' },
    pause: { x: 1148, y: 64, w: 112, h: 40, label: 'PAUSE' },
    view: { x: 1148, y: 112, w: 112, h: 40, label: 'VIEW' },
    menu: { x: 1148, y: 160, w: 112, h: 40, label: 'MENU' },
    resume: { x: 490, y: 430, w: 300, h: 58, label: 'RESUME' },
    restart: { x: 490, y: 500, w: 300, h: 58, label: 'RESTART' },
    quit: { x: 490, y: 570, w: 300, h: 58, label: 'QUIT TO MENU' },
    nextCourseBtn: { x: 700, y: 588, w: 280, h: 64, label: 'NEXT COURSE' },
    again: { x: 300, y: 588, w: 280, h: 64, label: 'FLY AGAIN' },
    retry: { x: 700, y: 588, w: 280, h: 64, label: 'TRY AGAIN' },
    toMenu: { x: 300, y: 588, w: 280, h: 64, label: 'MENU' }
  }
};

export const SAVE_KEY = 'sky-harbor-save-v1';
export const BEST_KEY = 'sky-harbor-best-v1';

export const SCOPE_TEXT = '24 courses - 8 aircraft - 12 islands - ring gates - landings - stars - cockpit + chase views';

export function inRect(x, y, r) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

export function clamp(v, a, b) {
  return Math.max(a, Math.min(b, v));
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function angleDiff(a, b) {
  let diff = (a - b) % 360;
  if (diff > 180) diff -= 360;
  if (diff < -180) diff += 360;
  return diff;
}

export function bearingDeg(dx, dz) {
  let rad = Math.atan2(dx, -dz);
  let deg = (rad * 180) / Math.PI;
  if (deg < 0) deg += 360;
  return deg;
}

export function formatTime(sec) {
  if (sec < 0) sec = 0;
  let m = Math.floor(sec / 60);
  let s = Math.floor(sec % 60);
  let sStr = s < 10 ? '0' + s : '' + s;
  return `${m}:${sStr}`;
}

export function pad3(n) {
  let s = Math.floor(Math.abs(n)) % 360;
  let str = s.toString();
  while (str.length < 3) {
    str = '0' + str;
  }
  return str;
}
