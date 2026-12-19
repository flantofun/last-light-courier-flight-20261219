// hud-render.js — instruments and mission furniture: compass tape, altitude and
// speed readouts, fuel/hull bars, the stamp row, route map and warnings.
// Everything a judge needs to read the game in three seconds lives here.

import { RINGS, ISLANDS, RUNWAY } from './world.js';
import { targetInfo, clamp, wrapAngle } from './flight-model.js';

const PANEL = 'rgba(16,22,38,0.72)';
const CREAM = '#fdf3da';
const GOLD = '#ffd76a';

function panel(ctx, x, y, w, h, r = 14) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = PANEL;
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,215,106,0.4)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
}

function text(ctx, str, x, y, size, color = CREAM, align = 'left', weight = 700) {
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

export function drawHud(ctx, g) {
  const p = g.plane;
  const target = targetInfo(g);

  // --- compass tape, top centre ---------------------------------------------
  panel(ctx, 440, 14, 400, 86);
  const headingDeg = ((p.heading * 180 / Math.PI) % 360 + 360) % 360;
  ctx.save();
  ctx.beginPath(); ctx.roundRect(448, 18, 384, 40, 10); ctx.clip();
  for (let d = -60; d <= 60; d += 15) {
    const deg = Math.round((headingDeg + d) / 15) * 15;
    const off = wrapAngle((deg - headingDeg) * Math.PI / 180) * 180 / Math.PI;
    const x = 640 + off * 3.1;
    const label = { 0: 'N', 45: 'NE', 90: 'E', 135: 'SE', 180: 'S', 225: 'SW', 270: 'W', 315: 'NW' }[((deg % 360) + 360) % 360]
      || String(((deg % 360) + 360) % 360).padStart(3, '0');
    text(ctx, label, x, 46, label.length > 2 ? 17 : 21, label === 'N' ? GOLD : CREAM, 'center');
    ctx.fillStyle = 'rgba(253,243,218,0.6)';
    ctx.fillRect(x - 1, 50, 2, 6);
  }
  ctx.restore();
  // target bug on the tape
  const bugOff = clamp(wrapAngle(target.bearing - p.heading) * 180 / Math.PI, -58, 58);
  ctx.beginPath();
  const bx = 640 + bugOff * 3.1;
  ctx.moveTo(bx, 58); ctx.lineTo(bx - 8, 70); ctx.lineTo(bx + 8, 70);
  ctx.closePath();
  ctx.fillStyle = GOLD; ctx.fill();
  text(ctx, `${String(Math.round(headingDeg)).padStart(3, '0')}°`, 640, 94, 19, GOLD, 'center', 800);

  // --- mission card, top left: stamps, next stop, distance ------------------
  panel(ctx, 16, 14, 344, 128);
  text(ctx, '✉  LAST LIGHT COURIER', 32, 42, 19, GOLD, 'left', 800);
  RINGS.forEach((ring, i) => {
    const x = 34 + i * 48, y = 56;
    ctx.beginPath(); ctx.roundRect(x, y, 40, 34, 5);
    ctx.fillStyle = i < g.nextRing ? '#ffd76a' : i === g.nextRing ? 'rgba(255,215,106,0.28)' : 'rgba(253,243,218,0.14)';
    ctx.fill();
    ctx.setLineDash([3, 3]);
    ctx.strokeStyle = i < g.nextRing ? '#a4713a' : 'rgba(253,243,218,0.55)';
    ctx.lineWidth = 1.6; ctx.stroke();
    ctx.setLineDash([]);
    text(ctx, i < g.nextRing ? '✉' : String(i + 1), x + 20, y + 25, 19,
      i < g.nextRing ? '#7a4a16' : CREAM, 'center', 800);
  });
  const distKm = (target.dist / 1000).toFixed(1);
  text(ctx, target.kind === 'ring' ? `NEXT  ${target.name}` : 'FINAL  Home Field runway',
    32, 118, 17, CREAM, 'left', 800);
  text(ctx, `${distKm} km`, 344, 118, 17, GOLD, 'right', 800);
  // relative bearing arrow
  const rel = wrapAngle(target.bearing - p.heading);
  ctx.save();
  ctx.translate(326, 42);
  ctx.rotate(rel);
  ctx.beginPath();
  ctx.moveTo(0, -13); ctx.lineTo(8, 9); ctx.lineTo(0, 4); ctx.lineTo(-8, 9);
  ctx.closePath();
  ctx.fillStyle = GOLD; ctx.fill();
  ctx.restore();

  // --- score / combo / dusk clock, top right --------------------------------
  panel(ctx, 1052, 14, 212, 128);
  text(ctx, 'SCORE', 1070, 40, 15, 'rgba(253,243,218,0.75)', 'left', 700);
  text(ctx, String(g.score), 1246, 46, 30, CREAM, 'right', 800);
  if (g.combo > 1) {
    text(ctx, `COMBO ×${g.combo}`, 1070, 78, 21, GOLD, 'left', 800);
    ctx.fillStyle = 'rgba(255,215,106,0.3)';
    ctx.fillRect(1070, 86, 176, 6);
    ctx.fillStyle = GOLD;
    ctx.fillRect(1070, 86, 176 * clamp(g.comboTimer / 26, 0, 1), 6);
  } else {
    text(ctx, g.combo === 1 ? 'COMBO ×1 — chain it!' : 'thread rings to combo', 1070, 78, 16, 'rgba(253,243,218,0.8)');
  }
  const duskMin = Math.floor(g.duskLeft / 60), duskSec = Math.floor(g.duskLeft % 60);
  text(ctx, '☀ LAST LIGHT', 1070, 122, 15, 'rgba(253,243,218,0.75)');
  text(ctx, `${duskMin}:${String(duskSec).padStart(2, '0')}`, 1246, 126, 24,
    g.duskLeft < 45 ? '#ff8a6a' : GOLD, 'right', 800);

  // --- route map, right side --------------------------------------------------
  panel(ctx, 1112, 156, 152, 252);
  text(ctx, 'ROUTE', 1188, 180, 15, GOLD, 'center', 800);
  const mapX = (x) => 1188 + x * 0.040;
  const mapY = (z) => 392 - z * 0.036;
  for (const isl of ISLANDS) {
    ctx.beginPath();
    ctx.ellipse(mapX(isl.x), mapY(isl.z), Math.max(3, isl.rx * 0.040), Math.max(2.4, isl.rz * 0.036), 0, 0, Math.PI * 2);
    ctx.fillStyle = isl.home ? '#9db86a' : 'rgba(190,205,150,0.75)';
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(255,215,106,0.65)';
  ctx.lineWidth = 1.8;
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.moveTo(mapX(-140), mapY(-260));
  RINGS.forEach((r) => ctx.lineTo(mapX(r.x), mapY(r.z)));
  ctx.lineTo(mapX(RUNWAY.x), mapY(RUNWAY.z0 + 160));
  ctx.stroke();
  ctx.setLineDash([]);
  RINGS.forEach((r, i) => {
    ctx.beginPath(); ctx.arc(mapX(r.x), mapY(r.z), i === g.nextRing ? 6 : 4.4, 0, Math.PI * 2);
    ctx.fillStyle = i < g.nextRing ? '#7ce89a' : i === g.nextRing ? GOLD : 'rgba(253,243,218,0.7)';
    ctx.fill();
  });
  // runway tick + plane arrow
  ctx.fillStyle = CREAM;
  ctx.fillRect(mapX(RUNWAY.x) - 2, mapY(RUNWAY.z1), 4, mapY(RUNWAY.z0) - mapY(RUNWAY.z1));
  ctx.save();
  ctx.translate(mapX(p.x), mapY(p.z));
  ctx.rotate(p.heading);
  ctx.beginPath();
  ctx.moveTo(0, -9); ctx.lineTo(6, 7); ctx.lineTo(0, 3); ctx.lineTo(-6, 7);
  ctx.closePath();
  ctx.fillStyle = '#ff6a4a'; ctx.fill();
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.2; ctx.stroke();
  ctx.restore();

  // --- altitude + vertical speed, bottom left --------------------------------
  panel(ctx, 16, 640, 216, 144);
  text(ctx, 'ALTITUDE', 32, 668, 15, 'rgba(253,243,218,0.75)');
  text(ctx, `${Math.max(0, Math.round(p.y * 3.28))}`, 32, 712, 42, CREAM, 'left', 800);
  text(ctx, 'ft', 150, 712, 19, 'rgba(253,243,218,0.8)');
  const vs = Math.round(p.vspeed * 60);
  text(ctx, vs >= 0 ? `▲ ${vs} ft/min` : `▼ ${-vs} ft/min`, 32, 746, 18,
    p.inThermal ? '#7ce89a' : CREAM, 'left', 700);
  if (p.inThermal) text(ctx, 'THERMAL LIFT', 32, 772, 16, '#7ce89a', 'left', 800);
  else if (p.gear) text(ctx, 'GEAR DOWN', 32, 772, 16, GOLD, 'left', 800);

  // --- speed + throttle, bottom right -----------------------------------------
  panel(ctx, 1048, 640, 216, 144);
  text(ctx, 'AIRSPEED', 1064, 668, 15, 'rgba(253,243,218,0.75)');
  text(ctx, `${Math.round(p.speed)}`, 1064, 712, 42,
    p.stalled ? '#ff6a4a' : p.speed > 165 ? '#ff8a6a' : CREAM, 'left', 800);
  text(ctx, 'kt', 1176, 712, 19, 'rgba(253,243,218,0.8)');
  // green approach band marker
  ctx.fillStyle = 'rgba(124,232,154,0.85)';
  ctx.fillRect(1064 + (62 / 185) * 184, 724, ((98 - 62) / 185) * 184, 5);
  ctx.fillStyle = 'rgba(253,243,218,0.25)';
  ctx.fillRect(1064, 736, 184, 10);
  ctx.fillStyle = GOLD;
  ctx.fillRect(1064, 736, 184 * p.throttle, 10);
  text(ctx, g.engineOn ? `THROTTLE ${Math.round(p.throttle * 100)}%` : 'ENGINE OFF — GLIDING',
    1064, 772, 16, g.engineOn ? CREAM : '#7ce89a', 'left', 800);

  // --- fuel + hull, bottom centre (cockpit gauges carry this instead) --------
  if (g.view !== 'cockpit') {
  panel(ctx, 452, 706, 376, 78);
  text(ctx, '⛽ FUEL', 470, 734, 16, CREAM, 'left', 800);
  ctx.fillStyle = 'rgba(253,243,218,0.22)';
  ctx.fillRect(548, 720, 262, 14);
  ctx.fillStyle = g.fuel < 18 ? '#ff6a4a' : g.fuel < 38 ? '#ffb84d' : '#7ce89a';
  ctx.fillRect(548, 720, 262 * clamp(g.fuel / 100, 0, 1), 14);
  text(ctx, 'HULL', 470, 764, 16, CREAM, 'left', 800);
  ctx.fillStyle = 'rgba(253,243,218,0.22)';
  ctx.fillRect(548, 750, 262, 14);
  ctx.fillStyle = g.hull < 40 ? '#ff6a4a' : '#6ab8e8';
  ctx.fillRect(548, 750, 262 * clamp(g.hull / 100, 0, 1), 14);
  }

  // --- centre warnings / payoff banner ----------------------------------------
  if (g.warningT > 0 && g.warning) {
    const payoff = /PERFECT|DELIVERED|ALL MAIL|FUEL \+/.test(g.warning);
    let bannerSize = payoff ? 40 : 30;
    ctx.font = `800 ${bannerSize}px system-ui, sans-serif`;
    while (ctx.measureText(g.warning).width > 700 && bannerSize > 20) {
      bannerSize -= 2;
      ctx.font = `800 ${bannerSize}px system-ui, sans-serif`;
    }
    const w = ctx.measureText(g.warning).width + 56;
    panel(ctx, 640 - w / 2, payoff ? 150 : 168, w, payoff ? 62 : 52, 16);
    text(ctx, g.warning, 640, payoff ? 193 : 204, bannerSize,
      payoff ? GOLD : '#ffb59a', 'center', 800);
  }
  if (p.stalled && g.screen === 'flying') {
    text(ctx, '⚠ STALL', 640, 300, 34, '#ff6a4a', 'center', 800);
  }
}
