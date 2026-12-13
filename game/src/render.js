// Golden Hour Angler — drawing one frame. This file composes everything the
// player sees: the lake from world.js, the fish from species.js, the HUD,
// the cast and tension meters, the bite callout, the catch card and the
// overlays. It reads only the state; the loop in main.js owns time and input.

import { CANVAS_WIDTH, CANVAS_HEIGHT, WATER_Y, SPOTS, BAITS, RODS, dayPart, formatClock } from './config.js';
import { drawSky, drawWater, drawDock, drawAngler, drawSpots } from './world.js';
import { drawFish } from './species.js';
import { drawLog, drawDaySummary, drawButton, pointInRect } from './log.js';
import { drawShop, SHOP_PANEL } from './shop.js';
import { rodById, baitById } from './fishing.js';

export const HUD = { h: 64 };
export const BUTTONS = {
  shop: { x: 1050, y: 12, w: 96, h: 40 },
  mute: { x: 1152, y: 12, w: 56, h: 40 },
  help: { x: 1214, y: 12, w: 56, h: 40 },
};
export const GEAR_BAR = { x: 280, y: 738, w: 980, h: 50 };

function chipRect(i, kind) {
  const x0 = kind === 'spot' ? GEAR_BAR.x + 8 : GEAR_BAR.x + 330;
  return { x: x0 + i * 104, y: GEAR_BAR.y + 7, w: 96, h: 36 };
}

// All clickable zones for the current state, by name. Menu and day-end
// buttons only exist in their phases so a stray click mid-game never
// restarts the day.
export function hitZones(state) {
  const zones = {
    shop: BUTTONS.shop, mute: BUTTONS.mute, help: BUTTONS.help,
  };
  if (state.phase === 'menu') zones.start = { x: 490, y: 560, w: 300, h: 56 };
  if (state.phase === 'dayend') {
    zones.nextDay = { x: 340 + 600 - 260, y: 110 + 560 - 70, w: 200, h: 44 };
    zones.dayShop = { x: 340 + 60, y: 110 + 560 - 70, w: 200, h: 44 };
  }
  SPOTS.forEach((s, i) => { zones[`spot:${s.id}`] = chipRect(i, 'spot'); });
  BAITS.forEach((b, i) => { zones[`bait:${b.id}`] = chipRect(i, 'bait'); });
  if (state.shopOpen) {
    // Shop rows are laid out by shop.js; mirror them here for clicks.
    for (let i = 0; i < 8; i++) {
      zones[`shoprow:${i}`] = { x: SHOP_PANEL.x + 24, y: SHOP_PANEL.y + 92 + i * 52, w: SHOP_PANEL.w - 48, h: 44 };
    }
  }
  return zones;
}

export function zoneAt(state, x, y) {
  const zones = hitZones(state);
  for (const [name, r] of Object.entries(zones)) {
    if (pointInRect(x, y, r)) return name;
  }
  return null;
}

// ---- the frame -------------------------------------------------------------

export function drawFrame(ctx, state, t) {
  const part = dayPart(state.secondsLeft);
  drawSky(ctx, part, t);
  drawWater(ctx, part, t, state.ripples);
  drawSpots(ctx, state.spot, t);
  const rodAngle = state.phase === 'casting' ? -0.9 - state.castPower * 0.5 : -0.35;
  const rodTip = drawAngler(ctx, rodAngle, t);
  drawDock(ctx);

  // The line: from the rod tip to the bobber, or to the fish while fighting.
  if (state.bobber && (state.phase === 'waiting' || state.phase === 'bite' || state.phase === 'fight')) {
    drawLine(ctx, rodTip, state, t);
  }
  if (state.bobber && (state.phase === 'waiting' || state.phase === 'bite')) {
    drawBobber(ctx, state, t);
    drawFishShadowUnderBobber(ctx, state, t);
  }
  if (state.phase === 'fight' && state.fish) {
    drawFightingFish(ctx, state, t);
  }

  drawHUD(ctx, state, part);
  drawLog(ctx, state);
  drawGearBar(ctx, state);

  if (state.phase === 'casting') drawCastMeter(ctx, state);
  if (state.phase === 'bite') drawBiteCallout(ctx, state, t);
  if (state.phase === 'fight') drawFightMeters(ctx, state);
  if (state.phase === 'caught' && state.lastCatch) drawCatchCard(ctx, state, t);
  if (state.phase === 'escaped' || state.phase === 'snapped') drawToast(ctx, state);
  if (state.phase === 'menu') drawTitle(ctx, state, t);
  if (state.phase === 'dayend') drawDaySummary(ctx, state);
  if (state.shopOpen) drawShop(ctx, state, state.shopMessage);
  if (state.helpOpen) drawHelp(ctx);
}

// ---- line, bobber, fish -----------------------------------------------------

function drawLine(ctx, rodTip, state, t) {
  let endX = state.bobber.x;
  let endY = state.bobber.y;
  if (state.phase === 'fight' && state.fish) {
    const p = fishScreenPos(state, t);
    endX = p.x;
    endY = p.y;
  }
  const midX = (rodTip.tipX + endX) / 2;
  const sag = state.phase === 'fight' ? 6 : 26;
  const midY = Math.max(rodTip.tipY, endY) + sag;
  ctx.strokeStyle = state.phase === 'fight' ? '#fff2c0' : 'rgba(255, 255, 255, 0.75)';
  ctx.lineWidth = state.phase === 'fight' ? 2.5 : 1.5;
  ctx.beginPath();
  ctx.moveTo(rodTip.tipX, rodTip.tipY);
  ctx.quadraticCurveTo(midX, midY, endX, endY);
  ctx.stroke();
}

function drawBobber(ctx, state, t) {
  const b = state.bobber;
  const bob = Math.sin(t * 0.004) * 2;
  const dip = state.bobberDip === 2 ? 10 : state.bobberDip === 1 ? 5 : 0;
  const y = b.y + bob + dip;
  ctx.save();
  // A red-and-white float, half under when a fish pulls it down.
  ctx.fillStyle = '#e23b2e';
  ctx.beginPath();
  ctx.arc(b.x, y - 4, 7, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(b.x, y + 2, 7, 0, Math.PI);
  ctx.fill();
  ctx.fillStyle = '#1c1c22';
  ctx.fillRect(b.x - 1, y - 14, 2, 8);
  ctx.restore();
}

function drawFishShadowUnderBobber(ctx, state, t) {
  const sh = state.fishShadow;
  if (!sh) return;
  const x = state.bobber.x + Math.cos(sh.angle) * sh.dist;
  const y = state.bobber.y + Math.sin(sh.angle) * sh.dist * 0.4 + 12;
  ctx.save();
  ctx.globalAlpha = 0.3;
  ctx.fillStyle = '#10202e';
  ctx.beginPath();
  ctx.ellipse(x, y, 26, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// Where the hooked fish is on screen: it swims toward the dock as the
// distance shrinks, and leaps clear of the water on a leap.
export function fishScreenPos(state, t) {
  const f = state.fish;
  const maxD = Math.max(30, state.castDistance || 40);
  const frac = Math.max(0, Math.min(1, f.distance / maxD));
  const x = 300 + frac * (state.bobber.x - 300) + Math.sin(t * 0.006) * 14;
  let y = state.bobber.y + 8 + Math.sin(t * 0.003) * 6;
  if (f.leapT >= 0) {
    const arc = Math.sin(Math.min(1, f.leapT / 0.9) * Math.PI);
    y = state.bobber.y - arc * 130;
  }
  return { x, y };
}

function drawFightingFish(ctx, state, t) {
  const f = state.fish;
  const p = fishScreenPos(state, t);
  // Underwater the fish is a shadow; leaping, it is fully drawn.
  if (f.leapT >= 0) {
    const angle = -0.5 + Math.sin(Math.min(1, f.leapT / 0.9) * Math.PI) * 0.9;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(angle);
    drawFish(ctx, f.species, 0, 0, f.species.size * 1.4, 0, false);
    ctx.restore();
    // Splash where it left the water.
    ctx.strokeStyle = 'rgba(255,255,255,0.8)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 6; i++) {
      const a = -Math.PI / 2 + (i - 2.5) * 0.35;
      const r = 14 + f.leapT * 40;
      ctx.beginPath();
      ctx.moveTo(state.bobber.x + Math.cos(a) * r * 0.4, state.bobber.y + Math.sin(a) * r * 0.2);
      ctx.lineTo(state.bobber.x + Math.cos(a) * r, state.bobber.y + Math.sin(a) * r * 0.3);
      ctx.stroke();
    }
  } else {
    ctx.save();
    ctx.globalAlpha = 0.35;
    ctx.fillStyle = '#10202e';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + 10, f.species.size * 0.55, f.species.size * 0.18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // A flash of the fish near the surface when it runs.
    if (f.running) {
      ctx.save();
      ctx.globalAlpha = 0.5;
      drawFish(ctx, f.species, p.x, p.y + 4, f.species.size, 0.3, false);
      ctx.restore();
    }
  }
}

// ---- HUD -------------------------------------------------------------------

function drawHUD(ctx, state, part) {
  ctx.save();
  ctx.fillStyle = 'rgba(10, 18, 30, 0.82)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, HUD.h);
  ctx.fillStyle = '#ffd76b';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('🎣 Golden Hour Angler', 16, 28);
  ctx.fillStyle = '#ffffff';
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillText(`Day ${state.day} · ${part} · ${formatClock(state.secondsLeft)}`, 16, 52);
  ctx.textAlign = 'center';
  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.fillStyle = '#ffd76b';
  ctx.fillText(`🪙 ${state.coins} coins`, 640, 30);
  ctx.fillStyle = '#ffffff';
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText(`${state.catches.length} / 8 fish today`, 640, 52);
  // Buttons: shop, mute, help.
  drawHudButton(ctx, BUTTONS.shop, `Shop (S)`);
  drawHudButton(ctx, BUTTONS.mute, state.muted ? '🔇' : '🔊');
  drawHudButton(ctx, BUTTONS.help, '?');
  ctx.restore();
}

function drawHudButton(ctx, r, label) {
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.strokeStyle = 'rgba(255,255,255,0.4)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.rect(r.x, r.y, r.w, r.h);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(label, r.x + r.w / 2, r.y + r.h / 2 + 5);
  ctx.textAlign = 'left';
}

// The gear bar along the bottom: spots, then baits, then the rod.
function drawGearBar(ctx, state) {
  const g = GEAR_BAR;
  ctx.save();
  ctx.fillStyle = 'rgba(10, 18, 30, 0.78)';
  ctx.fillRect(g.x, g.y, g.w, g.h);
  ctx.fillStyle = '#ffd76b';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('SPOT', g.x + 8, g.y + 6);
  SPOTS.forEach((s, i) => {
    const r = chipRect(i, 'spot');
    const selected = state.spot === s.id;
    ctx.fillStyle = selected ? '#ffd76b' : 'rgba(255,255,255,0.16)';
    ctx.beginPath();
    ctx.rect(r.x, r.y, r.w, r.h);
    ctx.fill();
    ctx.fillStyle = selected ? '#3a2a18' : '#ffffff';
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${i + 1} ${s.name}`, r.x + r.w / 2, r.y + 23);
    ctx.textAlign = 'left';
  });
  ctx.fillStyle = '#ffd76b';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText('BAIT', g.x + 330, g.y + 6);
  BAITS.forEach((b, i) => {
    const r = chipRect(i, 'bait');
    const selected = state.bait === b.id;
    const owned = state.ownedBaits.includes(b.id);
    ctx.fillStyle = selected ? '#ffd76b' : owned ? 'rgba(255,255,255,0.16)' : 'rgba(255,255,255,0.07)';
    ctx.beginPath();
    ctx.rect(r.x, r.y, r.w, r.h);
    ctx.fill();
    ctx.fillStyle = selected ? '#3a2a18' : owned ? '#ffffff' : 'rgba(255,255,255,0.45)';
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${b.icon} ${b.name}${owned ? '' : ' 🔒'}`, r.x + r.w / 2, r.y + 23);
    ctx.textAlign = 'left';
  });
  const rod = rodById(state.rod);
  ctx.fillStyle = '#ffffff';
  ctx.font = '14px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`Rod: ${rod.name}`, g.x + 660, g.y + 30);
  ctx.restore();
  // Hint line sits above the bar so it never collides with the rod label.
  const hint = state.phase === 'spot' ? 'Click the water or press SPACE to cast' :
    state.phase === 'waiting' ? 'Wait for the bite… watch the bobber' :
    state.phase === 'fight' ? 'Hold SPACE / mouse to reel!' :
    state.phase === 'bite' ? 'STRIKE! Click or press SPACE now!' : '';
  ctx.save();
  ctx.fillStyle = '#cfe3ee';
  ctx.font = '13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  if (hint) ctx.fillText(hint, g.x + 660, g.y - 8);
  ctx.restore();
}

// ---- meters and callouts -----------------------------------------------------

function drawCastMeter(ctx, state) {
  const r = { x: 440, y: 668, w: 400, h: 22 };
  ctx.save();
  ctx.fillStyle = 'rgba(10, 18, 30, 0.8)';
  ctx.fillRect(r.x - 12, r.y - 30, r.w + 24, 62);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('CAST POWER — click / SPACE to lock it', r.x + r.w / 2, r.y - 8);
  const grad = ctx.createLinearGradient(r.x, 0, r.x + r.w, 0);
  grad.addColorStop(0, '#7ec8e3');
  grad.addColorStop(0.7, '#ffd76b');
  grad.addColorStop(1, '#e23b2e');
  ctx.fillStyle = '#22384f';
  ctx.fillRect(r.x, r.y, r.w, r.h);
  ctx.fillStyle = grad;
  ctx.fillRect(r.x, r.y, r.w * state.castPower, r.h);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.strokeRect(r.x, r.y, r.w, r.h);
  ctx.fillStyle = '#ffffff';
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText('soft', r.x + 16, r.y + r.h + 16);
  ctx.fillText('far!', r.x + r.w - 14, r.y + r.h + 16);
  ctx.restore();
}

function drawBiteCallout(ctx, state, t) {
  const b = state.bobber;
  const bounce = Math.sin(t * 0.02) * 6;
  ctx.save();
  ctx.fillStyle = '#e23b2e';
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(b.x, b.y - 56 + bounce, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 40px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('!', b.x, b.y - 42 + bounce);
  ctx.fillStyle = 'rgba(10, 18, 30, 0.85)';
  ctx.fillRect(390, 130, 500, 46);
  ctx.fillStyle = '#ffd76b';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('FISH ON! Click or press SPACE to strike!', 640, 160);
  ctx.restore();
}

function drawFightMeters(ctx, state) {
  const rod = rodById(state.rod);
  const greenEdge = rod.green;
  const r = { x: 440, y: 88, w: 400, h: 20 };
  ctx.save();
  // Tension: green while safe, yellow when hot, red when about to snap.
  ctx.fillStyle = 'rgba(10, 18, 30, 0.8)';
  ctx.fillRect(r.x - 12, r.y - 26, r.w + 24, 84);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('LINE TENSION', r.x, r.y - 8);
  ctx.textAlign = 'right';
  ctx.fillStyle = state.tension > 0.85 ? '#ff6b5e' : '#cfe3ee';
  ctx.fillText(state.tension > 0.85 ? 'TOO MUCH — LET GO!' : state.fish.running ? 'It\u2019s running!' : 'steady…', r.x + r.w, r.y - 8);
  ctx.fillStyle = '#2f7a3a';
  ctx.fillRect(r.x, r.y, r.w * greenEdge, r.h);
  ctx.fillStyle = '#e8a13c';
  ctx.fillRect(r.x + r.w * greenEdge, r.y, r.w * (0.85 - greenEdge), r.h);
  ctx.fillStyle = '#e23b2e';
  ctx.fillRect(r.x + r.w * 0.85, r.y, r.w * 0.15, r.h);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.strokeRect(r.x, r.y, r.w, r.h);
  const tx = r.x + Math.min(1, state.tension) * r.w;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(tx, r.y - 4);
  ctx.lineTo(tx - 6, r.y - 14);
  ctx.lineTo(tx + 6, r.y - 14);
  ctx.closePath();
  ctx.fill();
  // Distance to the dock.
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('DISTANCE', r.x, r.y + 40);
  ctx.fillStyle = '#22384f';
  ctx.fillRect(r.x, r.y + 48, r.w, 10);
  ctx.fillStyle = '#7ec8e3';
  const maxD = Math.max(30, state.castDistance || 40);
  ctx.fillRect(r.x, r.y + 48, r.w * Math.max(0, Math.min(1, state.fish.distance / maxD)), 10);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(r.x, r.y + 48, r.w, 10);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'right';
  ctx.fillText(`${Math.max(0, Math.ceil(state.fish.distance))} m`, r.x + r.w, r.y + 40);
  ctx.textAlign = 'left';
  ctx.restore();
}

function drawCatchCard(ctx, state, t) {
  const c = state.lastCatch;
  const p = { x: 440, y: 200, w: 400, h: 300 };
  const pop = 1 + Math.sin(Math.min(1, state.caughtT * 4)) * 0.03;
  ctx.save();
  ctx.translate(640, 350);
  ctx.scale(pop, pop);
  ctx.translate(-640, -350);
  ctx.fillStyle = 'rgba(12, 20, 32, 0.55)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  ctx.fillStyle = '#f7ead0';
  ctx.strokeStyle = '#c9a86a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.rect(p.x, p.y, p.w, p.h);
  ctx.fill();
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#2f7a3a';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText('CAUGHT!', 640, p.y + 44);
  drawFish(ctx, c.species, 640, p.y + 130, 150, Math.sin(t * 0.003) * 0.4, false);
  ctx.fillStyle = '#3a2a18';
  ctx.font = 'bold 21px system-ui, sans-serif';
  ctx.fillText(c.species.name, 640, p.y + 200);
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillStyle = '#7a5c33';
  ctx.fillText(`${c.weightKg.toFixed(2)} kg  ·  +${c.coins} coins`, 640, p.y + 228);
  ctx.fillStyle = '#8a6d1f';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText(`Day's worth so far: ${state.dayWorth} coins`, 640, p.y + 258);
  ctx.fillStyle = '#6b5a44';
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillText('Click anywhere to keep fishing', 640, p.y + 282);
  ctx.restore();
}

function drawToast(ctx, state) {
  ctx.save();
  ctx.fillStyle = 'rgba(10, 18, 30, 0.85)';
  ctx.fillRect(390, 130, 500, 46);
  ctx.fillStyle = state.phase === 'snapped' ? '#ff6b5e' : '#ffffff';
  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(state.escapeReason || '', 640, 160);
  ctx.restore();
}

// ---- overlays ----------------------------------------------------------------

function drawTitle(ctx, state, t) {
  ctx.save();
  ctx.fillStyle = 'rgba(12, 20, 32, 0.62)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd76b';
  ctx.font = 'bold 54px system-ui, sans-serif';
  ctx.fillText('Golden Hour Angler', 640, 210);
  ctx.fillStyle = '#ffffff';
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText('An evening of fishing on Danau Senja — the lake at sunset.', 640, 252);
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillStyle = '#cfe3ee';
  const lines = [
    'Pick a spot — reeds, deep water or lily pads. Each holds different fish.',
    'Choose a bait, cast with SPACE, and watch the bobber.',
    'When it plunges, strike! Then reel with SPACE — keep the line out of the red.',
    'Sell the day\u2019s catch in your head: the log shows what the day was worth.',
    'Spend coins in the Tackle Shop (S) on rods and bait. Different times, different fish.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, 640, 300 + i * 30));
  drawButton(ctx, { x: 490, y: 560, w: 300, h: 56 }, 'Start Day 1  ▶', true);
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillText('Mouse + keyboard · M mute · H help', 640, 650);
  ctx.restore();
}

function drawHelp(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(12, 20, 32, 0.78)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  const p = { x: 380, y: 150, w: 520, h: 480 };
  ctx.fillStyle = '#f7ead0';
  ctx.strokeStyle = '#c9a86a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.rect(p.x, p.y, p.w, p.h);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#3a2a18';
  ctx.textAlign = 'left';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText('How to fish', p.x + 24, p.y + 44);
  ctx.font = '16px system-ui, sans-serif';
  const lines = [
    '1 / 2 / 3 — pick a fishing spot',
    'B / click — change bait (buy more in the Shop)',
    'SPACE or click water — cast, lock the power',
    'Watch the bobber: nibble… nibble… BITE!',
    'Click / SPACE the moment it plunges to strike',
    'Hold SPACE or mouse to reel — let go to rest the line',
    'Green is safe, yellow is hot, red snaps the line',
    'S — shop · M — mute · H — close this help',
    '',
    'Spots and times matter: koi feed at dawn and',
    'dusk in the reeds, catfish hunt the deep at dusk.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, p.x + 24, p.y + 82 + i * 30));
  ctx.restore();
}
