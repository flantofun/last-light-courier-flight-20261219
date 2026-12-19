// plane-render.js — the mail plane herself, seen from the chase camera: a red
// high-wing monoplane with cream wings, mail sacks, blinking nav lights and a
// propeller blur. Banks, pitches and shudders with the flight model.

export function drawPlane(ctx, g, time) {
  const p = g.plane;
  const cx = 640 + p.bank * -26;
  const cy = 548 + p.pitch * 120 + Math.sin(time * 2.1) * 3;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(p.bank * 0.62);

  // soft shadow blob on the water far below (screen-space hint of height)
  ctx.restore();
  const groundGap = Math.max(0, Math.min(1, p.y / 320));
  ctx.beginPath();
  ctx.ellipse(cx + 30, cy + 118 + groundGap * 60, 120 - groundGap * 46, 15, 0, 0, Math.PI * 2);
  ctx.fillStyle = `rgba(10,20,34,${0.34 - groundGap * 0.2})`;
  ctx.fill();
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(p.bank * 0.62);

  const wingY = -34;
  // main wing (cream with red tips), slight dihedral
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * 16, wingY - 14);
    ctx.lineTo(side * 196, wingY - 30);
    ctx.lineTo(side * 208, wingY - 6);
    ctx.lineTo(side * 188, wingY + 12);
    ctx.lineTo(side * 18, wingY + 16);
    ctx.closePath();
    ctx.fillStyle = '#f3e5c3';
    ctx.fill();
    ctx.strokeStyle = 'rgba(90,50,30,0.45)'; ctx.lineWidth = 2; ctx.stroke();
    // red tip + roundel
    ctx.beginPath();
    ctx.moveTo(side * 158, wingY - 24);
    ctx.lineTo(side * 196, wingY - 30);
    ctx.lineTo(side * 208, wingY - 6);
    ctx.lineTo(side * 188, wingY + 12);
    ctx.lineTo(side * 158, wingY + 8);
    ctx.closePath();
    ctx.fillStyle = '#c93a2a'; ctx.fill();
    ctx.beginPath(); ctx.arc(side * 112, wingY - 4, 17, 0, Math.PI * 2);
    ctx.fillStyle = '#2e5f8a'; ctx.fill();
    ctx.beginPath(); ctx.arc(side * 112, wingY - 4, 10, 0, Math.PI * 2);
    ctx.fillStyle = '#f3e5c3'; ctx.fill();
    ctx.beginPath(); ctx.arc(side * 112, wingY - 4, 4.6, 0, Math.PI * 2);
    ctx.fillStyle = '#c93a2a'; ctx.fill();
    // aileron line
    ctx.strokeStyle = 'rgba(90,50,30,0.35)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(side * 60, wingY + 10); ctx.lineTo(side * 186, wingY + 6); ctx.stroke();
  }
  // wing struts
  ctx.strokeStyle = '#7a2c20'; ctx.lineWidth = 5;
  for (const side of [-1, 1]) {
    ctx.beginPath(); ctx.moveTo(side * 14, 34); ctx.lineTo(side * 96, wingY + 8); ctx.stroke();
  }

  // fuselage, tapering toward the tail (toward camera = fat end)
  const body = ctx.createLinearGradient(-34, 0, 34, 0);
  body.addColorStop(0, '#8e2418');
  body.addColorStop(0.5, '#d6452f');
  body.addColorStop(1, '#8e2418');
  ctx.beginPath();
  ctx.moveTo(-30, 58);
  ctx.quadraticCurveTo(-38, -6, -20, -44);
  ctx.quadraticCurveTo(0, -58, 20, -44);
  ctx.quadraticCurveTo(38, -6, 30, 58);
  ctx.quadraticCurveTo(0, 76, -30, 58);
  ctx.closePath();
  ctx.fillStyle = body; ctx.fill();
  ctx.strokeStyle = 'rgba(70,20,12,0.55)'; ctx.lineWidth = 2; ctx.stroke();
  // cream cheatline
  ctx.fillStyle = '#f3e5c3';
  ctx.fillRect(-31, 26, 62, 9);

  // canopy with the pilot's helmet inside
  ctx.beginPath();
  ctx.ellipse(0, -30, 21, 30, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#bfe0ea'; ctx.fill();
  ctx.strokeStyle = '#6e1d12'; ctx.lineWidth = 3; ctx.stroke();
  ctx.beginPath(); ctx.arc(0, -26, 11, 0, Math.PI * 2);
  ctx.fillStyle = '#8a5a34'; ctx.fill(); // leather helmet
  ctx.fillStyle = '#f3e5c3';
  ctx.fillRect(-11, -30, 22, 5); // goggle strap
  ctx.beginPath();
  ctx.ellipse(-7, -40, 9, 15, -0.5, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.fill();

  // tail feathers (nearest the camera)
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * 8, 44);
    ctx.lineTo(side * 92, 30);
    ctx.lineTo(side * 98, 52);
    ctx.lineTo(side * 84, 66);
    ctx.lineTo(side * 10, 62);
    ctx.closePath();
    ctx.fillStyle = '#f3e5c3'; ctx.fill();
    ctx.strokeStyle = 'rgba(90,50,30,0.45)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#c93a2a';
    ctx.fillRect(side > 0 ? 72 : -94, 36, 22, 24);
  }
  // vertical fin with the post horn
  ctx.beginPath();
  ctx.moveTo(-7, 66);
  ctx.quadraticCurveTo(-9, 6, 0, -2);
  ctx.quadraticCurveTo(9, 6, 7, 66);
  ctx.closePath();
  ctx.fillStyle = '#c93a2a'; ctx.fill();
  ctx.strokeStyle = 'rgba(70,20,12,0.5)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#ffd76a';
  ctx.font = '800 17px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('✉', 0, 44);

  // mail sacks slung under the belly
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(side * 24, 52, 15, 19, side * 0.24, 0, Math.PI * 2);
    ctx.fillStyle = '#a4713a'; ctx.fill();
    ctx.strokeStyle = 'rgba(70,45,20,0.6)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#f6ecd8';
    ctx.fillRect(side * 24 - 8, 44, 16, 9);
  }

  // landing gear
  if (p.gear) {
    ctx.strokeStyle = '#3a3f47'; ctx.lineWidth = 6;
    for (const side of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(side * 18, 48); ctx.lineTo(side * 44, 96); ctx.stroke();
      ctx.beginPath(); ctx.arc(side * 46, 104, 15, 0, Math.PI * 2);
      ctx.fillStyle = '#22262d'; ctx.fill();
      ctx.beginPath(); ctx.arc(side * 46, 104, 6.5, 0, Math.PI * 2);
      ctx.fillStyle = '#c9ced6'; ctx.fill();
    }
  }

  // propeller blur ahead of the nose (visible over the wing roots)
  if (g.engineOn && g.fuel > 0 && g.screen === 'flying') {
    ctx.beginPath();
    ctx.ellipse(0, -52, 66, 13, 0, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(240,230,210,${0.16 + p.throttle * 0.2})`;
    ctx.fill();
  }

  // nav lights: red port, green starboard, white strobe
  const blink = (time % 1.4) < 0.12;
  ctx.beginPath(); ctx.arc(-206, wingY - 8, 6, 0, Math.PI * 2);
  ctx.fillStyle = '#ff4a3c'; ctx.fill();
  ctx.beginPath(); ctx.arc(206, wingY - 8, 6, 0, Math.PI * 2);
  ctx.fillStyle = '#3ce88a'; ctx.fill();
  if (blink) {
    ctx.beginPath(); ctx.arc(0, 70, 7, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.95)'; ctx.fill();
  }

  // smoke when hurt
  if (g.hull < 55 && g.screen === 'flying') {
    for (let i = 0; i < 5; i++) {
      const t = (time * 1.4 + i * 0.21) % 1;
      ctx.beginPath();
      ctx.arc(Math.sin(i * 9 + time * 3) * 12, -40 - t * 90, 7 + t * 20, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(60,56,60,${0.34 * (1 - t)})`;
      ctx.fill();
    }
  }
  ctx.restore();
}

// Cockpit view (C toggles): canopy frame, engine cowl and a lit instrument
// panel with three needle gauges, drawn over the same world.
export function drawCockpit(ctx, g, time) {
  const p = g.plane;
  // canopy frame
  ctx.strokeStyle = '#4a2418';
  ctx.lineWidth = 26;
  ctx.beginPath();
  ctx.moveTo(-10, 810); ctx.quadraticCurveTo(60, 300, 300, 120);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(1290, 810); ctx.quadraticCurveTo(1220, 300, 980, 120);
  ctx.stroke();
  ctx.lineWidth = 20;
  ctx.beginPath(); ctx.moveTo(300, 120); ctx.quadraticCurveTo(640, 40, 980, 120); ctx.stroke();
  // centre post + gunsight ring
  ctx.lineWidth = 9;
  ctx.beginPath(); ctx.moveTo(640, 78); ctx.lineTo(640, 210); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,215,106,0.85)';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(640, 368, 34, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(640, 322); ctx.lineTo(640, 348); ctx.moveTo(640, 388); ctx.lineTo(640, 414);
  ctx.moveTo(594, 368); ctx.lineTo(620, 368); ctx.moveTo(660, 368); ctx.lineTo(686, 368);
  ctx.stroke();
  // engine cowl
  const cowl = ctx.createLinearGradient(520, 0, 760, 0);
  cowl.addColorStop(0, '#7e2013'); cowl.addColorStop(0.5, '#c93a2a'); cowl.addColorStop(1, '#7e2013');
  ctx.beginPath();
  ctx.moveTo(500, 800);
  ctx.quadraticCurveTo(520, 560, 640, 540);
  ctx.quadraticCurveTo(760, 560, 780, 800);
  ctx.closePath();
  ctx.fillStyle = cowl; ctx.fill();
  // propeller blur over the cowl
  if (g.engineOn && g.fuel > 0) {
    ctx.beginPath();
    ctx.ellipse(640, 548, 190, 26, 0, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(240,230,210,${0.13 + p.throttle * 0.16})`;
    ctx.fill();
  }
  // instrument panel
  ctx.beginPath();
  ctx.moveTo(180, 800);
  ctx.quadraticCurveTo(240, 620, 500, 606);
  ctx.lineTo(780, 606);
  ctx.quadraticCurveTo(1040, 620, 1100, 800);
  ctx.closePath();
  ctx.fillStyle = '#232733'; ctx.fill();
  ctx.strokeStyle = 'rgba(255,215,106,0.5)'; ctx.lineWidth = 2.4; ctx.stroke();
  const gauges = [
    { x: 380, label: 'ALT', frac: Math.min(1, p.y / 500), val: `${Math.round(p.y * 3.28)}` },
    { x: 640, label: 'KT', frac: Math.min(1, p.speed / 185), val: `${Math.round(p.speed)}` },
    { x: 900, label: 'FUEL', frac: Math.max(0, g.fuel / 100), val: `${Math.round(g.fuel)}` },
  ];
  for (const gauge of gauges) {
    ctx.beginPath(); ctx.arc(gauge.x, 706, 62, 0, Math.PI * 2);
    ctx.fillStyle = '#141824'; ctx.fill();
    ctx.strokeStyle = '#c9a86a'; ctx.lineWidth = 3.4; ctx.stroke();
    for (let i = 0; i <= 8; i++) {
      const a = Math.PI * 0.75 + (i / 8) * Math.PI * 1.5;
      ctx.strokeStyle = 'rgba(253,243,218,0.8)'; ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(gauge.x + Math.cos(a) * 48, 706 + Math.sin(a) * 48);
      ctx.lineTo(gauge.x + Math.cos(a) * 56, 706 + Math.sin(a) * 56);
      ctx.stroke();
    }
    const na = Math.PI * 0.75 + gauge.frac * Math.PI * 1.5;
    ctx.strokeStyle = '#ffd76a'; ctx.lineWidth = 4.4;
    ctx.beginPath();
    ctx.moveTo(gauge.x, 706);
    ctx.lineTo(gauge.x + Math.cos(na) * 46, 706 + Math.sin(na) * 46);
    ctx.stroke();
    ctx.beginPath(); ctx.arc(gauge.x, 706, 7, 0, Math.PI * 2);
    ctx.fillStyle = '#c9a86a'; ctx.fill();
    ctx.font = '800 17px system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.fillStyle = '#fdf3da';
    ctx.fillText(gauge.label, gauge.x, 752);
    ctx.font = '800 21px system-ui, sans-serif'; ctx.fillStyle = '#ffd76a';
    ctx.fillText(gauge.val, gauge.x, 686);
  }
  // warning lamps
  const lamps = [
    { label: 'STALL', on: p.stalled, x: 460 },
    { label: 'GEAR', on: p.gear, x: 580 },
    { label: 'FUEL', on: g.fuel < 18, x: 700 },
    { label: 'HULL', on: g.hull < 40, x: 820 },
  ];
  for (const lamp of lamps) {
    ctx.beginPath(); ctx.roundRect(lamp.x - 42, 622, 84, 26, 7);
    ctx.fillStyle = lamp.on ? (lamp.label === 'GEAR' ? '#2e7c46' : '#c22e22') : 'rgba(253,243,218,0.10)';
    ctx.fill();
    ctx.font = '800 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = lamp.on ? '#fff6e0' : 'rgba(253,243,218,0.45)';
    ctx.fillText(lamp.label, lamp.x, 641);
  }
}
