// input.js — keyboard + mouse into one small input struct the model reads.
// Held keys steer continuously; one-shot keys queue as flags for the next tick.

export function createInput(canvas, onAction) {
  const keys = new Set();
  const mouse = { down: false, x: 640, y: 400 };
  const queued = { toggleEngine: false, toggleGear: false };

  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
    if (!e.repeat) {
      if (k === 'g') queued.toggleEngine = true;
      if (k === 'l') queued.toggleGear = true;
      onAction(k);
    }
    keys.add(k);
  });
  window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));

  const toGame = (e) => {
    const r = canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) * 1280 / r.width, y: (e.clientY - r.top) * 800 / r.height };
  };
  canvas.addEventListener('mousedown', (e) => { mouse.down = true; Object.assign(mouse, toGame(e)); onAction('click', mouse); });
  canvas.addEventListener('mousemove', (e) => { if (mouse.down) Object.assign(mouse, toGame(e)); });
  window.addEventListener('mouseup', () => { mouse.down = false; });

  return {
    read() {
      let turn = 0, pitch = 0, throttleDelta = 0;
      if (keys.has('a') || keys.has('arrowleft')) turn -= 1;
      if (keys.has('d') || keys.has('arrowright')) turn += 1;
      if (keys.has('w') || keys.has('arrowup')) pitch += 1;
      if (keys.has('s') || keys.has('arrowdown')) pitch -= 1;
      if (keys.has('shift') || keys.has('r')) throttleDelta += 1;
      if (keys.has('control') || keys.has('f')) throttleDelta -= 1;
      if (mouse.down) {
        // steer toward the held point: offset from centre is the stick
        turn += Math.max(-1, Math.min(1, (mouse.x - 640) / 260));
        pitch += Math.max(-1, Math.min(1, (400 - mouse.y) / 220));
      }
      const out = {
        turn: Math.max(-1, Math.min(1, turn)),
        pitch: Math.max(-1, Math.min(1, pitch)),
        throttleDelta,
        toggleEngine: queued.toggleEngine,
        toggleGear: queued.toggleGear,
      };
      queued.toggleEngine = false;
      queued.toggleGear = false;
      return out;
    },
  };
}
