// world.js — the Ember Coast at last light: islands, mail rings, thermals, fuel
// balloons and the home runway. Pure data + terrain height queries, no DOM.

export const ISLANDS = [
  { name: 'Gullrock', x: -60, z: 620, rx: 300, rz: 240, h: 46, hue: 0 },
  { name: 'Saltmarsh', x: 420, z: 1250, rx: 340, rz: 260, h: 34, hue: 1 },
  { name: 'Cinder Isle', x: -480, z: 1980, rx: 360, rz: 300, h: 128, hue: 2, volcano: true },
  { name: 'Lantern Cay', x: 300, z: 2720, rx: 320, rz: 250, h: 52, hue: 0, lighthouse: true },
  { name: 'Widow’s Reef', x: -380, z: 3480, rx: 300, rz: 270, h: 40, hue: 1, lighthouse: true },
  { name: 'Amber Holm', x: 240, z: 4200, rx: 380, rz: 300, h: 62, hue: 0 },
  { name: 'Home Field', x: 0, z: 5250, rx: 520, rz: 620, h: 26, hue: 1, home: true },
  { name: 'Far Skerries', x: -1150, z: 1500, rx: 420, rz: 320, h: 70, hue: 2 },
  { name: 'East Breakwater', x: 1180, z: 3100, rx: 460, rz: 340, h: 58, hue: 0 },
  { name: 'Northwatch', x: -900, z: 4600, rx: 400, rz: 330, h: 88, hue: 2, lighthouse: true },
];

// One golden mail ring per delivery stop, floating over its island post office.
// yaw = the heading the ring faces (fly through it roughly along that heading).
export const RINGS = [
  { stop: 'Gullrock Post', x: -60, y: 150, z: 620, yaw: -0.10 },
  { stop: 'Saltmarsh Ferry', x: 420, y: 140, z: 1250, yaw: 0.62 },
  { stop: 'Cinder Observatory', x: -480, y: 296, z: 1980, yaw: -0.85 },
  { stop: 'Lantern Cay Light', x: 300, y: 168, z: 2720, yaw: 0.80 },
  { stop: 'Widow’s Reef Light', x: -380, y: 152, z: 3480, yaw: -0.72 },
  { stop: 'Amber Holm Market', x: 240, y: 176, z: 4200, yaw: 0.58 },
];

export const RUNWAY = { x: 0, z0: 4920, z1: 5560, width: 46, alt: 26, heading: 0 };

export const THERMALS = [
  { x: -480, z: 1980, r: 190, lift: 15, label: 'Cinder thermal' },
  { x: 90, z: 2350, r: 150, lift: 12, label: 'sunlit cliff lift' },
  { x: -120, z: 3850, r: 160, lift: 13, label: 'evening thermal' },
];

export const FUEL_BALLOONS = [
  { x: 120, y: 190, z: 1620 },
  { x: -140, y: 210, z: 3120 },
  { x: 60, y: 180, z: 4580 },
];

export const CLOUDS = [
  { x: -700, y: 330, z: 900, s: 1.4 }, { x: 650, y: 370, z: 1700, s: 1.1 },
  { x: -350, y: 410, z: 2600, s: 1.7 }, { x: 800, y: 340, z: 3500, s: 1.2 },
  { x: -850, y: 390, z: 4300, s: 1.5 }, { x: 300, y: 440, z: 5000, s: 1.3 },
  { x: -150, y: 360, z: 300, s: 1.0 }, { x: 950, y: 420, z: 2400, s: 1.6 },
];

// Deterministic scatter (trees, houses) per island — same coast every flight.
export function scatter(island, count, seed) {
  let s = seed >>> 0;
  const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  const pts = [];
  for (let i = 0; i < count; i++) {
    const a = rnd() * Math.PI * 2, r = 0.25 + rnd() * 0.62;
    pts.push({ x: island.x + Math.cos(a) * island.rx * r, z: island.z + Math.sin(a) * island.rz * r, k: rnd() });
  }
  return pts;
}

// Terrain height at a point: smooth island domes over open sea (0).
export function terrainHeight(x, z) {
  let h = 0;
  for (const isl of ISLANDS) {
    const dx = (x - isl.x) / isl.rx, dz = (z - isl.z) / isl.rz;
    const d2 = dx * dx + dz * dz;
    if (d2 < 1) h = Math.max(h, isl.h * Math.pow(1 - d2, 0.72));
  }
  return h;
}

export const ROUTES = [
  { id: 'calm', name: 'Calm Evening', fuel: 100, wind: 0.35, ringR: 34, blurb: 'light airs · wide rings' },
  { id: 'standard', name: 'The Mail Run', fuel: 88, wind: 0.8, ringR: 29, blurb: 'a working crosswind' },
  { id: 'storm', name: 'Storm Post', fuel: 76, wind: 1.5, ringR: 25, blurb: 'gusting · tight rings' },
];
