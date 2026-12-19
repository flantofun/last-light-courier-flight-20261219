// flight-model.js — pure flight + mission simulation. No DOM, no rendering:
// the logic tests fly this exact code headlessly. update() returns event names
// ('delivery', 'perfect', 'fuel', 'stall', 'crash', 'landed', ...) for sound/FX.

import { RINGS, RUNWAY, THERMALS, FUEL_BALLOONS, ROUTES, terrainHeight } from './world.js';

export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const wrapAngle = (a) => Math.atan2(Math.sin(a), Math.cos(a));

export function createGame(routeIndex = 1) {
  const route = ROUTES[routeIndex];
  return {
    screen: 'title', routeIndex, route,
    time: 0, duskLeft: 270, score: 0, combo: 0, bestCombo: 0, comboTimer: 0,
    plane: {
      x: -140, y: 215, z: -260, heading: 0.06, pitch: 0, bank: 0,
      speed: 96, throttle: 0.62, vspeed: 0, gear: false, stalled: false, inThermal: false,
    },
    fuel: route.fuel, hull: 100,
    nextRing: 0, delivered: [], parcels: [], bursts: [],
    fuelTaken: FUEL_BALLOONS.map(() => false),
    wind: 0, gust: 0, warning: '', warningT: 0,
    outcome: null, grade: null, landingNote: '', shake: 0, engineOn: true,
    view: 'chase', rain: 0,
  };
}

export function startFlight(g) {
  const fresh = createGame(g.routeIndex);
  Object.assign(g, fresh, { screen: 'flying' });
  return g;
}

export function targetInfo(g) {
  if (g.nextRing < RINGS.length) {
    const r = RINGS[g.nextRing];
    const dx = r.x - g.plane.x, dz = r.z - g.plane.z;
    return { name: r.stop, x: r.x, y: r.y, z: r.z, dist: Math.hypot(dx, dz),
             bearing: Math.atan2(dx, dz), kind: 'ring' };
  }
  const dx = RUNWAY.x - g.plane.x, dz = (RUNWAY.z0 + 160) - g.plane.z;
  return { name: 'Home Field runway', x: RUNWAY.x, y: RUNWAY.alt, z: RUNWAY.z0 + 160,
           dist: Math.hypot(dx, dz), bearing: Math.atan2(dx, dz), kind: 'runway' };
}

function warn(g, text) { g.warning = text; g.warningT = 2.6; }

export function update(g, input, dt) {
  const events = [];
  if (g.screen !== 'flying') return events;
  const p = g.plane;
  g.time += dt;
  g.duskLeft = Math.max(0, g.duskLeft - dt);
  if (g.warningT > 0) g.warningT -= dt;
  if (g.comboTimer > 0) { g.comboTimer -= dt; if (g.comboTimer <= 0) g.combo = 0; }
  g.shake = Math.max(0, g.shake - dt * 2.2);

  // --- controls: turn, pitch, throttle -------------------------------------
  const turnAuthority = clamp(105 / Math.max(p.speed, 40), 0.55, 1.5);
  p.bank += ((input.turn * 0.85) - p.bank) * Math.min(1, dt * 5);
  p.heading = wrapAngle(p.heading + input.turn * 0.62 * turnAuthority * dt);
  const pitchTarget = input.pitch * 0.42;
  p.pitch += (pitchTarget - p.pitch) * Math.min(1, dt * 3.2);
  if (input.throttleDelta) p.throttle = clamp(p.throttle + input.throttleDelta * dt * 0.55, 0, 1);
  if (input.toggleEngine) { g.engineOn = !g.engineOn; events.push(g.engineOn ? 'engine-on' : 'engine-off'); }
  if (input.toggleGear) { p.gear = !p.gear; events.push('gear'); }

  // --- airspeed: throttle pushes, climbing bleeds, diving feeds ------------
  const thrust = g.engineOn && g.fuel > 0 ? p.throttle : 0;
  const targetSpeed = 34 + thrust * 128 - Math.sin(p.pitch) * 52 - (p.gear ? 7 : 0);
  p.speed += (targetSpeed - p.speed) * Math.min(1, dt * 0.55);
  p.speed = clamp(p.speed, 26, 185);

  // stall: too slow and the nose drops whether you like it or not
  const wasStalled = p.stalled;
  p.stalled = p.speed < 57;
  if (p.stalled && !wasStalled) { events.push('stall'); warn(g, 'STALL — nose down, add power'); }
  if (p.stalled) { p.pitch += (-0.38 - p.pitch) * Math.min(1, dt * 2.4); g.shake = Math.max(g.shake, 0.5); }

  // overspeed shudder
  if (p.speed > 168) { g.shake = Math.max(g.shake, 0.35); if (Math.random() < dt * 2) warn(g, 'OVERSPEED — ease the dive'); }

  // --- wind: a slow veer plus gusts, stronger on the hard routes ----------
  g.wind = Math.sin(g.time * 0.11) * 6 * g.route.wind;
  g.gust = Math.sin(g.time * 0.9 + Math.sin(g.time * 0.23) * 2) * 5 * g.route.wind;

  // --- move through the world ----------------------------------------------
  const groundSpeed = p.speed * 0.62; // knots -> world units per second
  p.x += (Math.sin(p.heading) * groundSpeed + g.wind + g.gust) * dt;
  p.z += Math.cos(p.heading) * groundSpeed * dt;

  // vertical: pitch flight path + thermal lift - stall sink
  let lift = 0; p.inThermal = false;
  for (const th of THERMALS) {
    if (Math.hypot(p.x - th.x, p.z - th.z) < th.r && p.y < 460) { lift = th.lift; p.inThermal = true; }
  }
  const sink = p.stalled ? 15 : 0;
  p.vspeed = Math.sin(p.pitch) * p.speed * 0.42 + lift - sink;
  p.y += p.vspeed * dt;
  p.y = Math.min(p.y, 560);

  // --- fuel ------------------------------------------------------------------
  if (g.engineOn && g.fuel > 0) {
    g.fuel = Math.max(0, g.fuel - dt * (0.14 + p.throttle * 0.44));
    if (g.fuel === 0) { warn(g, 'TANK DRY — glide her home'); events.push('fuel-empty'); }
    else if (g.fuel < 18 && Math.random() < dt * 0.5) warn(g, 'LOW FUEL — thermals are free lift');
  }

  // --- deliveries: thread the golden ring, the parcel drops itself ---------
  if (g.nextRing < RINGS.length) {
    const r = RINGS[g.nextRing];
    const d = Math.hypot(p.x - r.x, p.y - r.y, p.z - r.z);
    if (d < g.route.ringR) {
      const perfect = d < g.route.ringR * 0.38;
      g.combo = perfect || g.comboTimer > 0 ? g.combo + 1 : 1;
      g.bestCombo = Math.max(g.bestCombo, g.combo);
      g.comboTimer = 26;
      const points = (perfect ? 300 : 180) + (g.combo - 1) * 60;
      g.score += points;
      g.delivered.push({ stop: r.stop, perfect, points });
      g.parcels.push({ x: p.x, y: p.y - 6, z: p.z, vy: -4, sway: Math.random() * 6, landed: false });
      g.bursts.push({ x: r.x, y: r.y, z: r.z, t: 0, perfect });
      warn(g, perfect ? `PERFECT DROP +${points}` : `DELIVERED +${points}`);
      events.push(perfect ? 'perfect' : 'delivery');
      g.nextRing++;
      if (g.nextRing === RINGS.length) warn(g, 'ALL MAIL AWAY — bring her home to the runway');
    }
  }

  // --- fuel balloons ----------------------------------------------------------
  FUEL_BALLOONS.forEach((b, i) => {
    if (!g.fuelTaken[i] && Math.hypot(p.x - b.x, p.y - b.y, p.z - b.z) < 30) {
      g.fuelTaken[i] = true;
      g.fuel = Math.min(100, g.fuel + 34);
      g.score += 50;
      warn(g, 'FUEL +34 — nice catch');
      events.push('fuel');
    }
  });

  // parcels drift down under their little parachutes
  for (const parcel of g.parcels) {
    if (parcel.landed) continue;
    parcel.vy = Math.max(parcel.vy - dt * 6, -11);
    parcel.y += parcel.vy * dt;
    parcel.x += Math.sin(g.time * 1.7 + parcel.sway) * dt * 4;
    if (parcel.y <= terrainHeight(parcel.x, parcel.z) + 3) parcel.landed = true;
  }
  for (const burst of g.bursts) burst.t += dt;
  g.bursts = g.bursts.filter((b) => b.t < 1.6);

  // --- ground contact: runway landing, island scrape, or the sea ------------
  const ground = terrainHeight(p.x, p.z);
  const onRunway = Math.abs(p.x - RUNWAY.x) < RUNWAY.width / 2 + 6 &&
                   p.z > RUNWAY.z0 && p.z < RUNWAY.z1;
  if (p.y <= ground + 3 || (onRunway && p.y <= RUNWAY.alt + 3)) {
    if (onRunway && g.nextRing >= RINGS.length) return land(g, events);
    if (onRunway && p.y <= RUNWAY.alt + 3 && p.vspeed > -9 && p.speed < 105) {
      // touch-and-go on the home strip mid-route: allowed, costs hull pride
      p.y = RUNWAY.alt + 14; p.vspeed = 6; g.hull -= 6;
      warn(g, 'TOUCH-AND-GO — the mail still has stops');
      events.push('scrape');
    } else {
      g.screen = 'crashed';
      g.outcome = ground > 4 ? 'She went into the hillside.' : 'She ditched in the Ember Sea.';
      events.push('crash');
    }
  }

  // weather: the Storm Post route rains, and a squall sits over Widow's Reef
  const squall = Math.max(0, 1 - Math.hypot(p.x + 380, p.z - 3480) / 620);
  g.rain = Math.max(g.route.id === 'storm' ? 0.5 : 0, squall * 0.85);

  // route bounds: a nudge, not a wall
  if ((Math.abs(p.x) > 1700 || p.z < -700 || p.z > 6400) && Math.random() < dt) {
    warn(g, 'OFF THE ROUTE — turn back to the coast');
  }
  return events;
}

function land(g, events) {
  const p = g.plane;
  const headingErr = Math.abs(wrapAngle(p.heading - RUNWAY.heading));
  const centreErr = Math.abs(p.x - RUNWAY.x);
  const sink = -p.vspeed;
  if (p.speed > 118 || headingErr > 0.55 || sink > 17) {
    g.screen = 'crashed';
    g.outcome = p.speed > 118 ? 'Too hot — she ran off the far end.'
      : headingErr > 0.55 ? 'Crossed up on final — she ground-looped.'
      : 'Dropped in from too high — the gear folded.';
    events.push('crash');
    return events;
  }
  g.screen = 'landed';
  const smoothness = clamp(1 - sink / 14, 0, 1);
  const centre = clamp(1 - centreErr / 24, 0, 1);
  const speedBand = clamp(1 - Math.abs(p.speed - 78) / 42, 0, 1);
  const landingPoints = Math.round(400 * (smoothness * 0.45 + centre * 0.3 + speedBand * 0.25));
  g.score += landingPoints;
  g.landingNote = sink < 4 ? 'a greaser — the postmaster felt nothing'
    : sink < 8 ? 'firm but honest' : 'she arrived all at once';
  const total = g.score + g.fuel * 2 + g.hull;
  g.grade = total > 2600 ? 'S' : total > 2150 ? 'A' : total > 1650 ? 'B' : total > 1100 ? 'C' : 'D';
  events.push('landed');
  return events;
}
