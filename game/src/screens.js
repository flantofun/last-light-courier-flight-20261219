// screens.js — title / pause / landed / crashed overlays, drawn over the live
// coast so the game never leaves its own sky.

import { ROUTES, RINGS } from './world.js';

function dim(ctx, alpha = 0.42) {
  ctx.fillStyle = `rgba(12,16,32,${alpha})`;
  ctx.fillRect(0, 0, 1280, 800);
}
function panel(ctx, x, y, w, h) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 18);
  ctx.fillStyle = 'rgba(16,22,38,0.88)'; ctx.fill();
  ctx.strokeStyle = 'rgba(255,215,106,0.55)'; ctx.lineWidth = 2; ctx.stroke();
}
function text(ctx, str, x, y, size, color = '#fdf3da', align = 'center', weight = 700) {
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align; ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

export function drawTitle(ctx, g) {
  dim(ctx, 0.30);
  text(ctx, '✉', 640, 128, 54, '#ffd76a', 'center', 800);
  ctx.font = '800 84px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fdf3da';
  ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 14;
  ctx.fillText('LAST LIGHT COURIER', 640, 208);
  ctx.shadowBlur = 0;
  text(ctx, 'Six island post offices. One red mail plane. The sun is going down.', 640, 250, 24, '#ffe9c4');

  ROUTES.forEach((route, i) => {
    const x = 190 + i * 310, y = 292, w = 280, h = 148;
    const selected = i === g.routeIndex;
    ctx.beginPath(); ctx.roundRect(x, y, w, h, 16);
    ctx.fillStyle = selected ? 'rgba(122,58,28,0.92)' : 'rgba(16,22,38,0.82)';
    ctx.fill();
    ctx.strokeStyle = selected ? '#ffd76a' : 'rgba(253,243,218,0.4)';
    ctx.lineWidth = selected ? 3.4 : 1.6; ctx.stroke();
    text(ctx, `${i + 1}`, x + w / 2, y + 40, 22, '#ffd76a', 'center', 800);
    text(ctx, route.name, x + w / 2, y + 78, 27, '#fdf3da', 'center', 800);
    text(ctx, route.blurb, x + w / 2, y + 108, 16, 'rgba(253,243,218,0.85)');
    text(ctx, `fuel ${route.fuel} · rings ${route.ringR * 2} m`, x + w / 2, y + 132, 16, '#ffd76a');
  });

  panel(ctx, 300, 472, 680, 196);
  text(ctx, 'HOW TO FLY THE MAIL', 640, 508, 20, '#ffd76a', 'center', 800);
  const lines = [
    'A / D or ← →  bank and turn        W / S or ↑ ↓  climb and dive',
    'SHIFT / CTRL  throttle up / down    C  cockpit / chase view',
    'Thread each golden ring: the parcel drops itself. Centre it for PERFECT.',
    'Thermals lift you free. Fuel balloons refill you. G cuts the engine to glide.',
    'Then land on the Home Field runway: gear with L, 62–98 kt in the green.',
  ];
  lines.forEach((line, i) => text(ctx, line, 640, 542 + i * 26, 18, '#fdf3da'));

  ctx.beginPath(); ctx.roundRect(490, 692, 300, 62, 16);
  ctx.fillStyle = '#c93a2a'; ctx.fill();
  ctx.strokeStyle = '#ffd76a'; ctx.lineWidth = 2.4; ctx.stroke();
  text(ctx, '▶  TAKE OFF  (Enter)', 640, 733, 26, '#fff6e0', 'center', 800);
}

export function drawPaused(ctx) {
  dim(ctx, 0.5);
  panel(ctx, 440, 300, 400, 190);
  text(ctx, 'PAUSED', 640, 368, 44, '#ffd76a', 'center', 800);
  text(ctx, 'P or Esc to fly on · R restarts the run', 640, 416, 19);
  text(ctx, 'M mutes the engine', 640, 448, 19);
}

function stampRow(ctx, g, y) {
  RINGS.forEach((ring, i) => {
    const x = 640 - (RINGS.length * 92) / 2 + i * 92;
    const got = g.delivered[i];
    ctx.beginPath(); ctx.roundRect(x, y, 80, 64, 7);
    ctx.fillStyle = got ? (got.perfect ? '#ffd76a' : '#f3e5c3') : 'rgba(253,243,218,0.14)';
    ctx.fill();
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = got ? '#a4713a' : 'rgba(253,243,218,0.5)';
    ctx.lineWidth = 2; ctx.stroke();
    ctx.setLineDash([]);
    text(ctx, got ? '✉' : '·', x + 40, y + 34, 30, got ? '#7a4a16' : '#fdf3da', 'center', 800);
    text(ctx, ring.stop.split(' ')[0], x + 40, y + 56, 13, got ? '#7a4a16' : 'rgba(253,243,218,0.75)', 'center', 800);
    if (got && got.perfect) text(ctx, '★ PERFECT', x + 40, y - 8, 13, '#ffd76a', 'center', 800);
  });
}

export function drawLanded(ctx, g) {
  dim(ctx, 0.38);
  panel(ctx, 290, 120, 700, 540);
  text(ctx, 'MAIL DELIVERED', 640, 188, 46, '#ffd76a', 'center', 800);
  text(ctx, `Touchdown: ${g.landingNote}.`, 640, 228, 21, '#ffe9c4');
  stampRow(ctx, g, 268);
  const rows = [
    ['Deliveries', `${g.delivered.length} / ${RINGS.length}   (${g.delivered.filter((d) => d.perfect).length} perfect)`],
    ['Best combo', `×${Math.max(1, g.bestCombo)}`],
    ['Fuel left', `${Math.round(g.fuel)}`],
    ['Hull', `${Math.round(g.hull)}%`],
    ['Score', `${g.score}`],
  ];
  rows.forEach(([k, v], i) => {
    text(ctx, k, 400, 404 + i * 40, 21, 'rgba(253,243,218,0.8)', 'left');
    text(ctx, v, 748, 404 + i * 40, 21, '#fdf3da', 'right', 800);
  });
  // grade stamp
  ctx.save();
  ctx.translate(882, 478);
  ctx.rotate(0.18);
  ctx.beginPath(); ctx.arc(0, 0, 52, 0, Math.PI * 2);
  ctx.strokeStyle = '#ff6a4a'; ctx.lineWidth = 5; ctx.stroke();
  text(ctx, g.grade || 'D', 0, 24, 62, '#ff6a4a', 'center', 800);
  ctx.restore();
  text(ctx, 'Enter — fly the run again · T — title', 640, 628, 19, '#ffd76a');
}

export function drawCrashed(ctx, g) {
  dim(ctx, 0.46);
  panel(ctx, 320, 170, 640, 440);
  text(ctx, 'DOWN IN THE EMBER SEA', 640, 248, 40, '#ff8a6a', 'center', 800);
  text(ctx, g.outcome || 'The mail got wet.', 640, 296, 22, '#ffe9c4');
  stampRow(ctx, g, 340);
  text(ctx, `${g.delivered.length} of ${RINGS.length} deliveries made · score ${g.score}`, 640, 478, 21);
  text(ctx, 'The postmaster sends a boat. And a sterner look.', 640, 514, 18, 'rgba(253,243,218,0.8)');
  text(ctx, 'Enter — try the run again · T — title', 640, 572, 19, '#ffd76a');
}
