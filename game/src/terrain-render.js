// terrain-render.js — sky, sea, islands, lighthouses, rings, runway: everything
// the chase camera sees that is not the plane or the HUD. Painted far to near.

import { ISLANDS, RINGS, RUNWAY, THERMALS, FUEL_BALLOONS, CLOUDS, scatter, terrainHeight } from './world.js';

const ISLAND_TONES = [
  ['#e8c98a', '#7fae56', '#4d7c3e', '#3a6330'],
  ['#ecd39b', '#93b45e', '#5d8a44', '#466c36'],
  ['#c9a37e', '#8a6a4e', '#5f4636', '#463227'],
];

function poly(ctx, pts, fill) {
  if (pts.length < 3) return;
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

export function drawSky(ctx, g, cam) {
  const dusk = 1 - Math.min(1, g.duskLeft / 270); // 0 golden -> 1 night
  const grad = ctx.createLinearGradient(0, 0, 0, 520);
  grad.addColorStop(0, dusk > 0.8 ? '#1d2447' : '#35507e');
  grad.addColorStop(0.42, dusk > 0.8 ? '#4a3560' : '#b35a6e');
  grad.addColorStop(0.72, '#e8835a');
  grad.addColorStop(1, '#f7b267');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1280, 800);

  // the sun sits low in the west, sinking as the dusk clock runs down
  const sunBearing = -1.25; // west-northwest of the route
  const rel = Math.atan2(Math.sin(sunBearing - cam.heading), Math.cos(sunBearing - cam.heading));
  if (Math.abs(rel) < 1.15) {
    const sx = 640 + Math.tan(rel) * 780;
    const sy = 408 - (0.10 - dusk * 0.13 + cam.pitch) * 780;
    const glow = ctx.createRadialGradient(sx, sy, 8, sx, sy, 240);
    glow.addColorStop(0, 'rgba(255,236,180,0.95)');
    glow.addColorStop(0.18, 'rgba(255,190,110,0.55)');
    glow.addColorStop(1, 'rgba(255,150,90,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(sx - 260, sy - 260, 520, 520);
    ctx.beginPath(); ctx.arc(sx, sy, 34, 0, Math.PI * 2);
    ctx.fillStyle = '#fff3c4'; ctx.fill();
  }

  // early stars as night comes on
  if (dusk > 0.45) {
    ctx.fillStyle = `rgba(255,255,240,${(dusk - 0.45) * 1.4})`;
    let s = 1234567;
    for (let i = 0; i < 90; i++) {
      s = (s * 1664525 + 1013904223) >>> 0;
      const x = (s % 1280), y = ((s >> 8) % 300);
      ctx.fillRect(x, y, 2, 2);
    }
  }

  // far headlands, two silhouette ridges that parallax with heading
  for (const [base, amp, col, seed] of [[452, 46, 'rgba(74,52,84,0.55)', 7], [478, 34, 'rgba(52,40,66,0.75)', 13]]) {
    ctx.beginPath();
    ctx.moveTo(0, 800);
    for (let x = 0; x <= 1280; x += 32) {
      const w = cam.heading * 300 + x * 0.011;
      const y = base - Math.abs(Math.sin(w * seed * 0.13)) * amp - Math.sin(w * 2.7 + seed) * 12;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(1280, 800);
    ctx.closePath();
    ctx.fillStyle = col;
    ctx.fill();
  }
}

export function drawSea(ctx, g, cam) {
  const horizon = 408 + cam.pitch * 780 + 26;
  const grad = ctx.createLinearGradient(0, horizon, 0, 800);
  grad.addColorStop(0, '#c96f52');
  grad.addColorStop(0.25, '#7d5a68');
  grad.addColorStop(0.6, '#2e4a63');
  grad.addColorStop(1, '#1d3348');
  ctx.fillStyle = grad;
  ctx.fillRect(0, Math.max(0, horizon), 1280, 800);

  // projected swell grid so speed reads over open water
  ctx.strokeStyle = 'rgba(255,214,160,0.10)';
  ctx.lineWidth = 1.4;
  const p = g.plane;
  const step = 230;
  const x0 = Math.floor((p.x - 2200) / step) * step;
  const z0 = Math.floor((p.z - 400) / step) * step;
  for (let gx = x0; gx < p.x + 2200; gx += step) {
    ctx.beginPath();
    let pen = false;
    for (let gz = z0; gz < p.z + 2600; gz += step / 2) {
      const pt = cam.project(gx, 0, gz);
      if (!pt || pt.y > 820) { pen = false; continue; }
      if (!pen) { ctx.moveTo(pt.x, pt.y); pen = true; } else ctx.lineTo(pt.x, pt.y);
    }
    ctx.stroke();
  }
  for (let gz = z0; gz < p.z + 2600; gz += step) {
    ctx.beginPath();
    let pen = false;
    for (let gx = x0; gx < p.x + 2200; gx += step / 2) {
      const pt = cam.project(gx, 0, gz);
      if (!pt || pt.y > 820) { pen = false; continue; }
      if (!pen) { ctx.moveTo(pt.x, pt.y); pen = true; } else ctx.lineTo(pt.x, pt.y);
    }
    ctx.stroke();
  }
  // sun glitter path
  ctx.fillStyle = 'rgba(255,205,130,0.16)';
  for (let i = 0; i < 46; i++) {
    const gz = p.z + 120 + i * 46;
    const pt = cam.project(p.x - 620 + Math.sin(i * 7.3) * 130, 0, gz);
    if (pt && pt.y < 800) ctx.fillRect(pt.x, pt.y, 26 * pt.s * 0.12 + 4, 2.2);
  }
}

function drawIsland(ctx, g, cam, isl, index) {
  const tones = ISLAND_TONES[isl.hue];
  const levels = [0.02, 0.34, 0.62, 0.86, 1.0];
  for (let li = 0; li < levels.length; li++) {
    const f = levels[li];
    const shrink = Math.sqrt(Math.max(0.02, 1 - Math.pow(f, 1 / 0.72)));
    const pts = [];
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * Math.PI * 2;
      const wobble = 1 + Math.sin(a * 3 + index * 2.1) * 0.07 + Math.sin(a * 5 + index) * 0.045;
      const pt = cam.project(
        isl.x + Math.cos(a) * isl.rx * shrink * wobble,
        isl.h * f,
        isl.z + Math.sin(a) * isl.rz * shrink * wobble);
      if (pt) pts.push(pt);
    }
    if (pts.length > 8) poly(ctx, pts, tones[Math.min(li, 3)]);
  }
  // mottled fields so the dome does not read as a flat pancake
  const patches = scatter(isl, 16, 7000 + index * 57);
  patches.forEach((pt2, i) => {
    const base = cam.project(pt2.x, terrainHeight(pt2.x, pt2.z) + 1.5, pt2.z);
    if (!base || base.s < 0.05) return;
    ctx.beginPath();
    ctx.ellipse(base.x, base.y, (26 + pt2.k * 44) * base.s * 0.6, (8 + pt2.k * 12) * base.s * 0.6, 0, 0, Math.PI * 2);
    ctx.fillStyle = i % 2 ? 'rgba(255,240,190,0.13)' : 'rgba(30,60,30,0.16)';
    ctx.fill();
  });
  // pines and rooftops, deterministic scatter
  const trees = scatter(isl, isl.home ? 26 : 34, 9000 + index * 131);
  for (const t of trees) {
    const base = cam.project(t.x, terrainHeight(t.x, t.z), t.z);
    if (!base || base.s < 0.05) continue;
    const hgt = (isl.volcano ? 9 : 15) * base.s * 0.55;
    if (hgt < 2) continue;
    ctx.fillStyle = isl.volcano ? '#3d2c22' : '#2c5426';
    ctx.beginPath();
    ctx.moveTo(base.x - hgt * 0.34, base.y);
    ctx.lineTo(base.x, base.y - hgt);
    ctx.lineTo(base.x + hgt * 0.34, base.y);
    ctx.closePath(); ctx.fill();
  }
  const houses = scatter(isl, isl.home ? 10 : 6, 4000 + index * 77);
  for (const hs of houses) {
    const base = cam.project(hs.x, terrainHeight(hs.x, hs.z), hs.z);
    if (!base || base.s < 0.08) continue;
    const w = 15 * base.s * 0.55, hgt = 9 * base.s * 0.55;
    if (w < 2.5) continue;
    ctx.fillStyle = '#f2e3c2';
    ctx.fillRect(base.x - w / 2, base.y - hgt, w, hgt);
    ctx.fillStyle = '#b0402e';
    ctx.beginPath();
    ctx.moveTo(base.x - w * 0.62, base.y - hgt);
    ctx.lineTo(base.x, base.y - hgt * 1.75);
    ctx.lineTo(base.x + w * 0.62, base.y - hgt);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,214,120,0.95)'; // lamplit windows
    ctx.fillRect(base.x - w * 0.18, base.y - hgt * 0.62, Math.max(1.6, w * 0.16), Math.max(1.6, hgt * 0.3));
  }
  if (isl.volcano) {
    const top = cam.project(isl.x, isl.h, isl.z);
    if (top) {
      ctx.fillStyle = '#ff8a3c';
      ctx.beginPath(); ctx.ellipse(top.x, top.y, 26 * top.s * 0.5, 7 * top.s * 0.5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,120,50,0.35)';
      ctx.beginPath(); ctx.ellipse(top.x, top.y - 6 * top.s * 0.5, 44 * top.s * 0.5, 16 * top.s * 0.5, 0, 0, Math.PI * 2); ctx.fill();
    }
  }
  if (isl.lighthouse) drawLighthouse(ctx, g, cam, isl);
}

function drawLighthouse(ctx, g, cam, isl) {
  const baseY = terrainHeight(isl.x + isl.rx * 0.45, isl.z);
  const base = cam.project(isl.x + isl.rx * 0.45, baseY, isl.z);
  const top = cam.project(isl.x + isl.rx * 0.45, baseY + 74, isl.z);
  if (!base || !top) return;
  const w = Math.max(3, 13 * base.s * 0.55);
  // sweeping beam first, under the tower
  const beamA = g.time * 0.55 + isl.z * 0.001;
  const beamEnd = cam.project(
    isl.x + isl.rx * 0.45 + Math.sin(beamA) * 620, baseY + 66,
    isl.z + Math.cos(beamA) * 620);
  if (beamEnd) {
    ctx.beginPath();
    ctx.moveTo(top.x, top.y);
    ctx.lineTo(beamEnd.x, beamEnd.y - 26 * beamEnd.s);
    ctx.lineTo(beamEnd.x, beamEnd.y + 26 * beamEnd.s);
    ctx.closePath();
    ctx.fillStyle = 'rgba(255,238,170,0.20)';
    ctx.fill();
  }
  for (let i = 0; i < 4; i++) {
    const y0 = base.y + (top.y - base.y) * (i / 4);
    const y1 = base.y + (top.y - base.y) * ((i + 1) / 4);
    ctx.fillStyle = i % 2 ? '#c33d2c' : '#f6ecd8';
    ctx.fillRect(base.x - w / 2 + i * w * 0.06, y1, w - i * w * 0.12, y0 - y1);
  }
  ctx.fillStyle = '#2b2b3a';
  ctx.fillRect(top.x - w * 0.42, top.y - w * 0.5, w * 0.84, w * 0.55);
  ctx.beginPath(); ctx.arc(top.x, top.y - w * 0.22, Math.max(2.4, w * 0.3), 0, Math.PI * 2);
  ctx.fillStyle = '#ffe98a'; ctx.fill();
}

export function drawRunway(ctx, g, cam) {
  const { x, z0, z1, width, alt } = RUNWAY;
  const corners = [
    cam.project(x - width / 2, alt, z0), cam.project(x + width / 2, alt, z0),
    cam.project(x + width / 2, alt, z1), cam.project(x - width / 2, alt, z1),
  ];
  if (corners.some((c) => !c)) return;
  poly(ctx, corners, '#3c4048');
  poly(ctx, [corners[0], corners[1],
    cam.project(x + width / 2, alt, z0 + 60), cam.project(x - width / 2, alt, z0 + 60)], '#4a4f58');
  // threshold piano keys + centreline dashes
  ctx.fillStyle = '#f4f0e2';
  for (let i = -2; i <= 2; i++) {
    const a = cam.project(x + i * 8 - 2, alt, z0 + 14);
    const b = cam.project(x + i * 8 + 2, alt, z0 + 52);
    if (a && b) ctx.fillRect(a.x, b.y, Math.max(1.5, b.x - a.x), Math.max(1.5, a.y - b.y));
  }
  for (let z = z0 + 90; z < z1 - 40; z += 74) {
    const a = cam.project(x - 1.4, alt, z), b = cam.project(x + 1.4, alt, z + 36);
    if (a && b) poly(ctx, [a, { x: b.x, y: a.y }, b, { x: a.x, y: b.y }], 'rgba(244,240,226,0.9)');
  }
  // edge lights + PAPI
  for (let z = z0; z <= z1; z += 64) {
    for (const side of [-1, 1]) {
      const pt = cam.project(x + side * (width / 2 + 3), alt + 2, z);
      if (pt) { ctx.beginPath(); ctx.arc(pt.x, pt.y, Math.max(1.4, 2.6 * pt.s), 0, Math.PI * 2); ctx.fillStyle = '#ffd76a'; ctx.fill(); }
    }
  }
  const papiY = alt + 4;
  for (let i = 0; i < 4; i++) {
    const pt = cam.project(x - width / 2 - 14 - i * 7, papiY, z0 + 120);
    if (!pt) continue;
    const onGlide = g.plane.y - alt > 60 + i * 26;
    ctx.beginPath(); ctx.arc(pt.x, pt.y, Math.max(2, 3.4 * pt.s), 0, Math.PI * 2);
    ctx.fillStyle = onGlide ? '#ffffff' : '#ff4a3c'; ctx.fill();
  }
  // windsock by the threshold
  const sockBase = cam.project(x + width / 2 + 26, alt, z0 + 90);
  const sockTop = cam.project(x + width / 2 + 26, alt + 30, z0 + 90);
  if (sockBase && sockTop) {
    ctx.strokeStyle = '#e8e2d2'; ctx.lineWidth = Math.max(1.4, 2 * sockBase.s);
    ctx.beginPath(); ctx.moveTo(sockBase.x, sockBase.y); ctx.lineTo(sockTop.x, sockTop.y); ctx.stroke();
    const flap = Math.sin(g.time * 6) * 4 * sockTop.s;
    ctx.fillStyle = '#ff7a2e';
    ctx.beginPath();
    ctx.moveTo(sockTop.x, sockTop.y);
    ctx.lineTo(sockTop.x + (34 + g.wind * 2) * sockTop.s, sockTop.y + 5 * sockTop.s + flap);
    ctx.lineTo(sockTop.x, sockTop.y + 11 * sockTop.s);
    ctx.closePath(); ctx.fill();
  }
}

function drawRing(ctx, g, cam, ring, index) {
  const done = index < g.nextRing;
  const isNext = index === g.nextRing;
  const R = g.route.ringR;
  const right = { x: Math.cos(ring.yaw), z: -Math.sin(ring.yaw) };
  const pts = [];
  for (let i = 0; i <= 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    const pt = cam.project(
      ring.x + right.x * Math.cos(a) * R,
      ring.y + Math.sin(a) * R,
      ring.z + right.z * Math.cos(a) * R);
    if (pt) pts.push(pt);
  }
  if (pts.length < 10) return;
  const centre = cam.project(ring.x, ring.y, ring.z);
  if (isNext && centre) {
    // beacon column so the next stop reads from half the coast away
    const foot = cam.project(ring.x, terrainHeight(ring.x, ring.z), ring.z);
    if (foot) {
      const grad = ctx.createLinearGradient(0, centre.y, 0, foot.y);
      grad.addColorStop(0, 'rgba(255,205,90,0.34)');
      grad.addColorStop(1, 'rgba(255,205,90,0.02)');
      ctx.fillStyle = grad;
      const w = Math.max(6, R * 0.5 * centre.s);
      ctx.fillRect(centre.x - w / 2, centre.y, w, foot.y - centre.y);
    }
  }
  const pulse = isNext ? 1 + Math.sin(g.time * 4) * 0.06 : 1;
  ctx.beginPath();
  pts.forEach((pt, i) => {
    const px = centre ? centre.x + (pt.x - centre.x) * pulse : pt.x;
    const py = centre ? centre.y + (pt.y - centre.y) * pulse : pt.y;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  });
  ctx.closePath();
  ctx.strokeStyle = done ? 'rgba(120,220,150,0.75)' : isNext ? '#ffcf4d' : 'rgba(255,190,90,0.55)';
  ctx.lineWidth = Math.max(2, (isNext ? 9 : 6) * (centre ? centre.s : 0.3));
  ctx.shadowColor = isNext ? 'rgba(255,190,60,0.9)' : 'transparent';
  ctx.shadowBlur = isNext ? 18 : 0;
  ctx.stroke();
  ctx.shadowBlur = 0;
  // pennant flags around the rim
  for (let i = 0; i < 8; i++) {
    const pt = pts[Math.floor(i * pts.length / 8)];
    if (!pt) continue;
    ctx.fillStyle = i % 2 ? '#e84a35' : '#fff3d6';
    const s = Math.max(2, 7 * pt.s);
    ctx.beginPath();
    ctx.moveTo(pt.x, pt.y); ctx.lineTo(pt.x + s, pt.y + s * 0.4); ctx.lineTo(pt.x, pt.y + s * 0.8);
    ctx.closePath(); ctx.fill();
  }
  if (centre && centre.s > 0.14 && g.screen === 'flying') {
    ctx.font = `700 ${Math.min(34, Math.max(13, 30 * centre.s))}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillStyle = done ? '#b8f0c4' : '#ffe9a8';
    ctx.strokeStyle = 'rgba(40,24,10,0.65)'; ctx.lineWidth = 3;
    const label = done ? '✓ ' + ring.stop : ring.stop;
    ctx.strokeText(label, centre.x, centre.y - R * centre.s - 16);
    ctx.fillText(label, centre.x, centre.y - R * centre.s - 16);
  }
}

export function drawWorld(ctx, g, cam) {
  drawSky(ctx, g, cam);
  drawSea(ctx, g, cam);

  // clouds behind the islands
  for (const cloud of CLOUDS) {
    const pt = cam.project(cloud.x, cloud.y, cloud.z);
    if (!pt || pt.s < 0.04) continue;
    ctx.fillStyle = 'rgba(255,214,190,0.5)';
    for (const [ox, oy, r] of [[-46, 4, 34], [0, -8, 46], [48, 5, 36], [8, 10, 40]]) {
      ctx.beginPath();
      ctx.ellipse(pt.x + ox * pt.s * cloud.s, pt.y + oy * pt.s * cloud.s,
        r * pt.s * cloud.s, r * 0.42 * pt.s * cloud.s, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // thermals: rising translucent rings over warm ground
  for (const th of THERMALS) {
    for (let i = 0; i < 4; i++) {
      const yy = 60 + ((g.time * 26 + i * 90) % 360);
      const pt = cam.project(th.x, yy, th.z);
      if (!pt) continue;
      ctx.beginPath();
      ctx.ellipse(pt.x, pt.y, th.r * 0.55 * pt.s, th.r * 0.16 * pt.s, 0, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(255,226,170,${0.34 - yy / 1400})`;
      ctx.lineWidth = Math.max(1.4, 4 * pt.s);
      ctx.stroke();
    }
  }

  const sorted = ISLANDS.map((isl, i) => ({ isl, i, d: Math.hypot(isl.x - g.plane.x, isl.z - g.plane.z) }))
    .sort((a, b) => b.d - a.d);
  for (const { isl, i } of sorted) drawIsland(ctx, g, cam, isl, i);

  drawRunway(ctx, g, cam);

  // fuel balloons: a red jerrycan under a striped balloon
  FUEL_BALLOONS.forEach((b, i) => {
    if (g.fuelTaken[i]) return;
    const bob = Math.sin(g.time * 1.6 + i * 2) * 5;
    const pt = cam.project(b.x, b.y + bob, b.z);
    if (!pt) return;
    const s = Math.min(0.85, Math.max(0.12, pt.s));
    ctx.beginPath(); ctx.arc(pt.x, pt.y - 34 * s, 30 * s, 0, Math.PI * 2);
    ctx.fillStyle = '#e84a35'; ctx.fill();
    ctx.beginPath(); ctx.arc(pt.x, pt.y - 34 * s, 30 * s, -0.5, 0.9);
    ctx.strokeStyle = '#fff3d6'; ctx.lineWidth = 9 * s; ctx.stroke();
    ctx.strokeStyle = 'rgba(40,30,20,0.8)'; ctx.lineWidth = Math.max(1, 2 * s);
    ctx.beginPath(); ctx.moveTo(pt.x - 12 * s, pt.y - 12 * s); ctx.lineTo(pt.x - 8 * s, pt.y + 8 * s);
    ctx.moveTo(pt.x + 12 * s, pt.y - 12 * s); ctx.lineTo(pt.x + 8 * s, pt.y + 8 * s); ctx.stroke();
    ctx.fillStyle = '#c22e22';
    ctx.fillRect(pt.x - 13 * s, pt.y + 8 * s, 26 * s, 30 * s);
    ctx.fillStyle = '#fff3d6';
    ctx.font = `800 ${Math.max(9, 17 * s)}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('FUEL', pt.x, pt.y + 29 * s);
  });

  RINGS.forEach((ring, i) => drawRing(ctx, g, cam, ring, i));

  // parcels under parachutes
  for (const parcel of g.parcels) {
    const pt = cam.project(parcel.x, parcel.y, parcel.z);
    if (!pt) continue;
    const s = Math.min(0.8, Math.max(0.1, pt.s));
    ctx.beginPath();
    ctx.arc(pt.x, pt.y - 16 * s, 22 * s, Math.PI, 0);
    ctx.fillStyle = '#fff3d6'; ctx.fill();
    ctx.fillStyle = '#e84a35';
    ctx.beginPath(); ctx.arc(pt.x, pt.y - 16 * s, 22 * s, Math.PI * 1.25, Math.PI * 1.75); ctx.fill();
    ctx.strokeStyle = 'rgba(40,30,20,0.8)'; ctx.lineWidth = Math.max(1, 1.6 * s);
    ctx.beginPath();
    ctx.moveTo(pt.x - 20 * s, pt.y - 16 * s); ctx.lineTo(pt.x, pt.y + 6 * s);
    ctx.moveTo(pt.x + 20 * s, pt.y - 16 * s); ctx.lineTo(pt.x, pt.y + 6 * s);
    ctx.stroke();
    ctx.fillStyle = '#a4713a';
    ctx.fillRect(pt.x - 10 * s, pt.y + 6 * s, 20 * s, 15 * s);
    ctx.fillStyle = '#f6ecd8';
    ctx.fillRect(pt.x - 6 * s, pt.y + 9 * s, 12 * s, 6 * s);
  }

  // delivery bursts: a ring of stamp-stars
  for (const burst of g.bursts) {
    const pt = cam.project(burst.x, burst.y, burst.z);
    if (!pt) continue;
    const s = Math.min(0.5, Math.max(0.15, pt.s));
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2 + burst.t;
      const r = burst.t * 130 * s;
      ctx.fillStyle = burst.perfect ? '#ffd76a' : '#fff3d6';
      ctx.beginPath();
      ctx.arc(pt.x + Math.cos(a) * r, pt.y + Math.sin(a) * r * 0.8, Math.max(1.6, 5 * s * (1 - burst.t / 1.6)), 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
