// main.js — boot, the frame loop, and screen routing. The simulation lives in
// flight-model.js; this file only feeds it input and paints the result.

import { createGame, startFlight, update } from './flight-model.js';
import { makeCamera } from './projection.js';
import { drawWorld } from './terrain-render.js';
import { drawPlane, drawCockpit } from './plane-render.js';
import { drawHud } from './hud-render.js';
import { drawTitle, drawPaused, drawLanded, drawCrashed } from './screens.js';
import { createInput } from './input.js';
import { createSound } from './sound.js';
import { POSES } from './screenshot-poses.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const game = createGame(1);
const sound = createSound();
let paused = false;

const pose = new URLSearchParams(location.search).get('pose');
if (pose && POSES[pose]) POSES[pose](game);
else POSES.title(game);

function onAction(key, mouse) {
  sound.unlock();
  if (key === 'm') { sound.toggleMute(); return; }
  if (key === 'c' && game.screen === 'flying') { game.view = game.view === 'chase' ? 'cockpit' : 'chase'; return; }
  if (game.screen === 'title') {
    if (key === '1' || key === '2' || key === '3') {
      const routeIndex = Number(key) - 1;
      Object.assign(game, createGame(routeIndex));
      POSES.title(game);
    } else if (key === 'enter' || key === ' ') {
      startFlight(game);
    } else if (key === 'click' && mouse) {
      if (mouse.y > 292 && mouse.y < 440) {
        const i = Math.floor((mouse.x - 190) / 310);
        if (i >= 0 && i < 3 && mouse.x < 190 + i * 310 + 280) {
          Object.assign(game, createGame(i));
          POSES.title(game);
        }
      } else if (mouse.x > 490 && mouse.x < 790 && mouse.y > 692 && mouse.y < 754) {
        startFlight(game);
      }
    }
    return;
  }
  if (key === 'p' || key === 'escape') { paused = !paused; return; }
  if (key === 'r' && (game.screen === 'flying' || paused)) { paused = false; startFlight(game); return; }
  if ((game.screen === 'landed' || game.screen === 'crashed')) {
    if (key === 'enter' || key === ' ') startFlight(game);
    else if (key === 't') { Object.assign(game, createGame(game.routeIndex)); POSES.title(game); }
  }
}

const input = createInput(canvas, onAction);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (game.screen === 'flying' && !paused && !pose) {
    const events = update(game, input.read(), dt);
    for (const e of events) sound.event(e);
    sound.engine(game.plane.throttle, game.plane.speed, game.engineOn && game.fuel > 0);
  } else if (game.screen === 'title') {
    game.time += dt; // lighthouse beams keep sweeping behind the title
  }

  const cockpit = game.view === 'cockpit' && game.screen === 'flying';
  const cam = makeCamera(game.plane, game.shake, game.time, cockpit);
  drawWorld(ctx, game, cam);
  if (game.rain > 0 && game.screen === 'flying') {
    ctx.strokeStyle = `rgba(210,228,245,${0.34 * game.rain + 0.12})`;
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    for (let i = 0; i < 130 * game.rain; i++) {
      const rx = ((i * 173 + game.time * 620) % 1400) - 60;
      const ry = ((i * 311 + game.time * 1150) % 860) - 30;
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 7, ry + 26);
    }
    ctx.stroke();
  }
  if (cockpit) drawCockpit(ctx, game, game.time);
  else if (game.screen !== 'title') drawPlane(ctx, game, game.time);
  if (game.screen === 'flying') drawHud(ctx, game);
  if (game.screen === 'title') drawTitle(ctx, game);
  if (paused && game.screen === 'flying') drawPaused(ctx);
  if (game.screen === 'landed') drawLanded(ctx, game);
  if (game.screen === 'crashed') drawCrashed(ctx, game);

  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// a small handle for the headless play-test (and curious postmasters)
window.__lastLightCourier = { game, startFlight };
