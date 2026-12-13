// Golden Hour Angler — drawing the lake. The sky, sun, hills, water, dock
// and angler are drawn here from the day's palette, so the same scene reads
// as dawn, midday or dusk. All of it is plain canvas 2D.

import { CANVAS_WIDTH, CANVAS_HEIGHT, WATER_Y, SKY, SPOTS } from './config.js';

// ---- sky -----------------------------------------------------------------

export function drawSky(ctx, part, t) {
  const pal = SKY[part];
  const grad = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  grad.addColorStop(0, pal.top);
  grad.addColorStop(1, pal.horizon);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, CANVAS_WIDTH, WATER_Y);

  // Sun: low and warm at dawn and dusk, high and pale at midday.
  const sunY = part === 'Midday' ? 110 : part === 'Morning' ? 150 : 235;
  const sunX = part === 'Dawn' ? 980 : part === 'Dusk' ? 300 : 640;
  const glow = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 190);
  glow.addColorStop(0, pal.glow);
  glow.addColorStop(1, 'rgba(255, 150, 80, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 200, sunY - 200, 400, 400);
  ctx.fillStyle = pal.sun;
  ctx.beginPath();
  ctx.arc(sunX, sunY, part === 'Midday' ? 42 : 52, 0, Math.PI * 2);
  ctx.fill();

  // Clouds drift slowly; their tint follows the horizon colour.
  ctx.fillStyle = 'rgba(255, 235, 215, 0.75)';
  drawCloud(ctx, 180 + ((t * 0.008) % 1400) - 100, 90, 1.1);
  drawCloud(ctx, 760 + ((t * 0.005) % 1400) - 200, 150, 0.8);
  drawCloud(ctx, 1120 + ((t * 0.006) % 1400) - 300, 60, 0.9);

  // Far hills and a treeline: dark silhouettes against the sky.
  ctx.fillStyle = part === 'Morning' || part === 'Midday' ? '#5d7d8a' : '#2e2447';
  ctx.beginPath();
  ctx.moveTo(0, WATER_Y);
  ctx.quadraticCurveTo(220, WATER_Y - 95, 480, WATER_Y - 30);
  ctx.quadraticCurveTo(760, WATER_Y - 110, 1040, WATER_Y - 35);
  ctx.quadraticCurveTo(1180, WATER_Y - 70, CANVAS_WIDTH, WATER_Y - 20);
  ctx.lineTo(CANVAS_WIDTH, WATER_Y);
  ctx.closePath();
  ctx.fill();
  // Pine spikes along the ridge.
  ctx.fillStyle = part === 'Morning' || part === 'Midday' ? '#47626e' : '#241c3a';
  for (let i = 0; i < 26; i++) {
    const x = 30 + i * 48 + ((i * 37) % 23);
    const h = 26 + ((i * 53) % 30);
    const baseY = WATER_Y - 28 - ((i * 29) % 40);
    ctx.beginPath();
    ctx.moveTo(x - 9, baseY);
    ctx.lineTo(x, baseY - h);
    ctx.lineTo(x + 9, baseY);
    ctx.closePath();
    ctx.fill();
  }
}

function drawCloud(ctx, x, y, scale) {
  ctx.beginPath();
  ctx.ellipse(x, y, 62 * scale, 17 * scale, 0, 0, Math.PI * 2);
  ctx.ellipse(x + 42 * scale, y + 5 * scale, 46 * scale, 14 * scale, 0, 0, Math.PI * 2);
  ctx.ellipse(x - 44 * scale, y + 6 * scale, 40 * scale, 13 * scale, 0, 0, Math.PI * 2);
  ctx.fill();
}

// ---- water ----------------------------------------------------------------

export function drawWater(ctx, part, t, ripples) {
  const pal = SKY[part];
  const grad = ctx.createLinearGradient(0, WATER_Y, 0, CANVAS_HEIGHT);
  grad.addColorStop(0, pal.water);
  grad.addColorStop(1, pal.waterDeep);
  ctx.fillStyle = grad;
  ctx.fillRect(0, WATER_Y, CANVAS_WIDTH, CANVAS_HEIGHT - WATER_Y);

  // Sun glitter: a shimmering column under the sun.
  const sunX = part === 'Dawn' ? 980 : part === 'Dusk' ? 300 : 640;
  ctx.save();
  ctx.globalAlpha = 0.28;
  ctx.fillStyle = '#ffd9a0';
  for (let i = 0; i < 14; i++) {
    const y = WATER_Y + 12 + i * 30;
    const w = 26 + ((i * 29) % 60) + Math.sin(t * 0.002 + i) * 14;
    ctx.fillRect(sunX - w / 2 + Math.sin(t * 0.001 + i * 2) * 8, y, w, 4);
  }
  ctx.restore();

  // Long travelling ripple lines.
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 9; i++) {
    const y = WATER_Y + 30 + i * 46;
    ctx.beginPath();
    for (let x = 0; x <= CANVAS_WIDTH; x += 32) {
      const yy = y + Math.sin(x * 0.012 + t * 0.0012 + i * 1.7) * 4;
      if (x === 0) ctx.moveTo(x, yy);
      else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }

  // Expanding rings from casts, splashes and nibbles.
  for (const r of ripples) {
    const age = (t - r.born) / r.life;
    if (age < 0 || age > 1) continue;
    ctx.strokeStyle = `rgba(255, 255, 255, ${0.55 * (1 - age)})`;
    ctx.lineWidth = 2.5 * (1 - age) + 0.5;
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, r.maxR * age + 4, (r.maxR * age + 4) * 0.32, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Lily pads cluster on the right; reeds fringe the left.
  drawLilies(ctx, t);
  drawReeds(ctx, t);
}

function drawLilies(ctx, t) {
  ctx.fillStyle = '#3f7a3a';
  const pads = [
    [1010, 560, 34], [1075, 600, 26], [950, 620, 22], [1120, 545, 20], [1035, 665, 24],
  ];
  for (const [x, y, r] of pads) {
    const wob = Math.sin(t * 0.001 + x) * 1.5;
    ctx.beginPath();
    ctx.ellipse(x + wob, y, r, r * 0.55, 0, 0.3, Math.PI * 2 - 0.3);
    ctx.fill();
    ctx.strokeStyle = 'rgba(20, 50, 20, 0.5)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
  // One pink lily flower.
  ctx.fillStyle = '#f2a7c3';
  ctx.beginPath();
  ctx.arc(1012, 552, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff3f7';
  ctx.beginPath();
  ctx.arc(1010, 550, 3, 0, Math.PI * 2);
  ctx.fill();
}

function drawReeds(ctx, t) {
  ctx.strokeStyle = '#2f6b34';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  for (let i = 0; i < 12; i++) {
    const x = 18 + i * 16;
    const h = 60 + ((i * 41) % 70);
    const sway = Math.sin(t * 0.001 + i) * 5;
    ctx.beginPath();
    ctx.moveTo(x, 790);
    ctx.quadraticCurveTo(x + sway, 790 - h * 0.6, x + sway * 1.6, 790 - h);
    ctx.stroke();
  }
  // Cattail heads.
  ctx.fillStyle = '#6b4a2f';
  for (const [x, y] of [[42, 700], [122, 682], [186, 712]]) {
    ctx.beginPath();
    ctx.ellipse(x, y, 6, 16, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.lineCap = 'butt';
}

// ---- dock and angler -------------------------------------------------------

export function drawDock(ctx) {
  // Wooden dock planks from the bottom-left corner into the water.
  ctx.fillStyle = '#8a6b45';
  ctx.fillRect(0, 690, 260, 110);
  ctx.fillStyle = '#a08055';
  for (let i = 0; i < 6; i++) {
    ctx.fillRect(8 + i * 42, 696, 34, 98);
    ctx.strokeStyle = 'rgba(60, 40, 20, 0.45)';
    ctx.lineWidth = 2;
    ctx.strokeRect(8 + i * 42, 696, 34, 98);
  }
  // Dock posts.
  ctx.fillStyle = '#6b4f33';
  ctx.fillRect(14, 668, 14, 40);
  ctx.fillRect(232, 668, 14, 40);
  // A bucket and a tackle box on the dock.
  ctx.fillStyle = '#c94f3d';
  ctx.beginPath();
  ctx.moveTo(196, 690);
  ctx.lineTo(228, 690);
  ctx.lineTo(224, 664);
  ctx.lineTo(200, 664);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#3d6b8a';
  ctx.fillRect(150, 672, 34, 18);
  ctx.fillStyle = '#2c4f68';
  ctx.fillRect(150, 672, 34, 5);
}

// The angler: a small stylised figure in a hat, standing on the dock with
// the rod. `rodAngle` tilts the rod (casting swings it, waiting holds it low).
export function drawAngler(ctx, rodAngle, t) {
  const x = 128;
  const y = 690;
  // Legs and boots.
  ctx.strokeStyle = '#3a3a44';
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - 6, y - 52);
  ctx.lineTo(x - 12, y);
  ctx.moveTo(x + 8, y - 52);
  ctx.lineTo(x + 14, y);
  ctx.stroke();
  // Body: a warm flannel shirt.
  ctx.fillStyle = '#b8452f';
  ctx.fillRect(x - 17, y - 108, 36, 58);
  // Arms reaching to the rod grip.
  ctx.strokeStyle = '#b8452f';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(x + 10, y - 96);
  ctx.lineTo(x + 42, y - 84);
  ctx.stroke();
  // Head and hat.
  ctx.fillStyle = '#e8b98d';
  ctx.beginPath();
  ctx.arc(x + 2, y - 124, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7a5c33';
  ctx.beginPath();
  ctx.ellipse(x + 2, y - 134, 20, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x + 2, y - 136, 11, Math.PI, 0);
  ctx.fill();
  // The rod: a long taper from the hands toward the rod tip.
  const tipX = x + 42 + Math.cos(rodAngle) * 190;
  const tipY = y - 84 + Math.sin(rodAngle) * 190;
  ctx.strokeStyle = '#5c4327';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x + 42, y - 84);
  ctx.quadraticCurveTo(x + 110, y - 110 + Math.sin(t * 0.002) * 2, tipX, tipY);
  ctx.stroke();
  ctx.lineCap = 'butt';
  return { tipX, tipY };
}

// ---- fishing spots ---------------------------------------------------------

export function drawSpots(ctx, selectedId, t) {
  ctx.textAlign = 'center';
  for (const spot of SPOTS) {
    const selected = spot.id === selectedId;
    const pulse = selected ? 1 + Math.sin(t * 0.004) * 0.05 : 1;
    ctx.save();
    ctx.globalAlpha = selected ? 0.95 : 0.6;
    ctx.strokeStyle = selected ? '#ffd76b' : 'rgba(255, 255, 255, 0.7)';
    ctx.lineWidth = selected ? 3 : 2;
    ctx.setLineDash(selected ? [] : [6, 6]);
    ctx.beginPath();
    ctx.ellipse(spot.x, spot.y, 92 * pulse, 34 * pulse, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = selected ? '#ffd76b' : '#ffffff';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillText(spot.name, spot.labelX, spot.labelY);
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.fillText(spot.hint, spot.labelX, spot.labelY + 17);
    ctx.restore();
  }
  ctx.textAlign = 'left';
}
