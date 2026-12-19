export function createInput(canvas) {
  const keys = new Set();
  const clicks = [];
  const mouse = { x: 0, y: 0, down: false };

  const input = {
    keys,
    clicks,
    mouse,

    isDown(...names) {
      for (let i = 0; i < names.length; i++) {
        if (keys.has(names[i].toLowerCase())) {
          return true;
        }
      }
      return false;
    },

    consumeClicks() {
      const flushed = [...clicks];
      clicks.length = 0;
      return flushed;
    }
  };

  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return input;
  }

  function getCanvasCoords(e) {
    if (!canvas) return { x: e.clientX || 0, y: e.clientY || 0 };
    const rect = canvas.getBoundingClientRect();
    const scaleX = 1280 / (rect.width || 1280);
    const scaleY = 720 / (rect.height || 720);
    const clientX = e.clientX !== undefined ? e.clientX : (e.touches && e.touches[0] ? e.touches[0].clientX : 0);
    const clientY = e.clientY !== undefined ? e.clientY : (e.touches && e.touches[0] ? e.touches[0].clientY : 0);
    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY
    };
  }

  try {
    if (canvas && typeof canvas.addEventListener === 'function') {
      canvas.addEventListener('mousemove', (e) => {
        const coords = getCanvasCoords(e);
        mouse.x = coords.x;
        mouse.y = coords.y;
      });

      canvas.addEventListener('mousedown', (e) => {
        const coords = getCanvasCoords(e);
        mouse.x = coords.x;
        mouse.y = coords.y;
        mouse.down = true;
        clicks.push({ x: coords.x, y: coords.y, up: false });
      });

      canvas.addEventListener('mouseup', (e) => {
        const coords = getCanvasCoords(e);
        mouse.x = coords.x;
        mouse.y = coords.y;
        mouse.down = false;
        clicks.push({ x: coords.x, y: coords.y, up: true });
      });

      canvas.addEventListener('touchstart', (e) => {
        const coords = getCanvasCoords(e);
        mouse.x = coords.x;
        mouse.y = coords.y;
        mouse.down = true;
        clicks.push({ x: coords.x, y: coords.y, up: false });
      }, { passive: true });

      canvas.addEventListener('touchend', (e) => {
        const coords = getCanvasCoords(e);
        mouse.down = false;
        clicks.push({ x: coords.x, y: coords.y, up: true });
      }, { passive: true });
    }

    if (typeof window.addEventListener === 'function') {
      window.addEventListener('keydown', (e) => {
        const k = e.key.toLowerCase();
        keys.add(k);
        if (k === ' ') {
          keys.add('space');
        }
        if (
          k === ' ' ||
          k === 'arrowup' ||
          k === 'arrowdown' ||
          k === 'arrowleft' ||
          k === 'arrowright'
        ) {
          e.preventDefault();
        }
      });

      window.addEventListener('keyup', (e) => {
        const k = e.key.toLowerCase();
        keys.delete(k);
        if (k === ' ') {
          keys.delete('space');
        }
      });

      window.addEventListener('blur', () => {
        keys.clear();
        mouse.down = false;
      });
    }
  } catch (e) {}

  return input;
}
