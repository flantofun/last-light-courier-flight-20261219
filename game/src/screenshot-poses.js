// screenshot-poses.js — deterministic poses for the store screenshots, reached
// with ?pose=cover|landing|thermal|logbook. Each pose is a real game state the
// normal renderer draws; nothing here paints pixels of its own.

import { startFlight } from './flight-model.js';

function setPlane(g, patch) { Object.assign(g.plane, patch); }

export const POSES = {
  // The payoff moment: third ring threaded dead-centre, parcel away under its
  // parachute, Lantern Cay's beam sweeping, combo alive, next ring ahead.
  cover(g) {
    startFlight(g);
    g.time = 96; g.duskLeft = 174; g.score = 1140; g.combo = 3; g.bestCombo = 3; g.comboTimer = 19;
    g.fuel = 61; g.hull = 94;
    g.nextRing = 3;
    g.delivered = [
      { stop: 'Gullrock Post', perfect: true, points: 300 },
      { stop: 'Saltmarsh Ferry', perfect: false, points: 240 },
      { stop: 'Cinder Observatory', perfect: true, points: 420 },
    ];
    setPlane(g, { x: -60, y: 212, z: 2400, heading: 0.80, pitch: 0.04, bank: 0.42, speed: 112, throttle: 0.72, vspeed: 4 });
    g.parcels = [{ x: -72, y: 158, z: 2452, vy: -9, sway: 2, landed: false }];
    g.bursts = [{ x: -72, y: 190, z: 2452, t: 0.55, perfect: true }];
    g.warning = 'PERFECT DROP +420'; g.warningT = 2.4;
  },
  // Final approach: gear down, in the green band, PAPI lit, runway ahead.
  landing(g) {
    startFlight(g);
    g.time = 228; g.duskLeft = 42; g.score = 1980; g.combo = 0; g.bestCombo = 4;
    g.fuel = 23; g.hull = 88;
    g.nextRing = 6;
    g.delivered = [
      { stop: 'Gullrock Post', perfect: true, points: 300 },
      { stop: 'Saltmarsh Ferry', perfect: false, points: 240 },
      { stop: 'Cinder Observatory', perfect: true, points: 420 },
      { stop: 'Lantern Cay Light', perfect: false, points: 360 },
      { stop: 'Widow’s Reef Light', perfect: true, points: 480 },
      { stop: 'Amber Holm Market', perfect: false, points: 180 },
    ];
    setPlane(g, { x: -14, y: 118, z: 4480, heading: 0.03, pitch: -0.1, bank: -0.08, speed: 81, throttle: 0.34, vspeed: -5, gear: true });
    g.fuelTaken = [true, true, true];
    g.view = 'cockpit';
    g.warning = 'ALL MAIL AWAY — bring her home to the runway'; g.warningT = 2.4;
  },
  // The fuel decision: low tank over Cinder Isle, riding the volcano thermal
  // toward a fuel balloon, crosswind gusting.
  thermal(g) {
    g.routeIndex = 2;
    startFlight(g);
    g.rain = 0.65;
    g.time = 132; g.duskLeft = 138; g.score = 720; g.combo = 2; g.bestCombo = 2; g.comboTimer = 14;
    g.fuel = 16; g.hull = 100; g.wind = -5; g.gust = 4;
    g.nextRing = 2;
    g.delivered = [
      { stop: 'Gullrock Post', perfect: false, points: 180 },
      { stop: 'Saltmarsh Ferry', perfect: true, points: 360 },
    ];
    setPlane(g, { x: -330, y: 300, z: 1760, heading: -0.5, pitch: 0.16, bank: -0.5, speed: 74, throttle: 0.22, vspeed: 19, inThermal: true });
    g.warning = 'LOW FUEL — thermals are free lift'; g.warningT = 2.4;
  },
  // The logbook: run complete, stamps collected, grade stamped.
  logbook(g) {
    POSES.landing(g);
    g.screen = 'landed';
    g.score = 2380; g.fuel = 19; g.hull = 88; g.grade = 'A';
    g.landingNote = 'a greaser — the postmaster felt nothing';
    g.warning = ''; g.warningT = 0;
    setPlane(g, { x: 2, y: 30, z: 5180, heading: 0, pitch: 0, bank: 0, speed: 24, throttle: 0, gear: true });
  },
  title(g) {
    g.screen = 'title';
    setPlane(g, { x: -160, y: 230, z: 150, heading: 0.18, pitch: 0.02, bank: 0.3, speed: 104, throttle: 0.66 });
    g.time = 40; g.duskLeft = 230;
  },
};
