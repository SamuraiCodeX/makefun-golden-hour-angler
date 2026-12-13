// Golden Hour Angler — the day log. Every catch is recorded with its
// species, weight and coins, and the log panel shows what the day was worth.
// The day summary is built from the same rows the HUD shows.

import { drawFishIcon } from './species.js';

export const LOG_PANEL = { x: 980, y: 84, w: 276, h: 250 };

// Draw the day log in the top-right corner: the catches so far and the
// running total, so the day's worth is always visible while fishing.
export function drawLog(ctx, state) {
  const p = LOG_PANEL;
  ctx.save();
  ctx.fillStyle = 'rgba(12, 22, 34, 0.78)';
  ctx.beginPath();
  ctx.rect(p.x, p.y, p.w, p.h);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 215, 107, 0.5)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#ffd76b';
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`Day ${state.day} — Catch Log`, p.x + 14, p.y + 26);
  ctx.fillStyle = '#ffffff';
  ctx.font = '14px system-ui, sans-serif';
  const rows = state.catches.slice(-6);
  if (rows.length === 0) {
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.fillText('No catch yet — cast a line!', p.x + 14, p.y + 56);
  }
  rows.forEach((c, i) => {
    const y = p.y + 56 + i * 28;
    drawFishIcon(ctx, c.species, p.x + 26, y - 4, 30);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(c.species.name, p.x + 48, y);
    ctx.textAlign = 'right';
    ctx.fillText(`${c.weightKg.toFixed(2)} kg · ${c.coins}c`, p.x + p.w - 12, y);
    ctx.textAlign = 'left';
  });
  // The day's worth: the number the whole day is about.
  ctx.fillStyle = '#ffd76b';
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.fillText(`Day's worth: ${state.dayWorth} coins`, p.x + 14, p.y + p.h - 16);
  ctx.restore();
}

// The end-of-day summary panel: every catch, the total, the best fish.
export function drawDaySummary(ctx, state) {
  ctx.save();
  ctx.fillStyle = 'rgba(12, 20, 32, 0.72)';
  ctx.fillRect(0, 0, 1280, 800);
  const p = { x: 340, y: 110, w: 600, h: 560 };
  ctx.fillStyle = '#f7ead0';
  ctx.strokeStyle = '#c9a86a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.rect(p.x, p.y, p.w, p.h);
  ctx.fill();
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#3a2a18';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText(`Day ${state.day} — Sunset`, p.x + p.w / 2, p.y + 52);
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillStyle = '#7a5c33';
  ctx.fillText('The sun is down. Here is what the day was worth.', p.x + p.w / 2, p.y + 80);

  ctx.textAlign = 'left';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillStyle = '#8a6d1f';
  ctx.fillText(`Day's worth: ${state.dayWorth} coins`, p.x + 30, p.y + 122);
  ctx.fillStyle = '#3a2a18';
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillText(`Fish caught: ${state.catches.length}  ·  Purse now: ${state.coins} coins`, p.x + 30, p.y + 150);

  // Best catch of the day, drawn big.
  const best = [...state.catches].sort((a, b) => b.coins - a.coins)[0];
  if (best) {
    ctx.fillStyle = '#3a2a18';
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.fillText('Best catch:', p.x + 30, p.y + 190);
    drawFishIcon(ctx, best.species, p.x + 150, p.y + 208, 90);
    ctx.font = '17px system-ui, sans-serif';
    ctx.fillText(`${best.species.name} — ${best.weightKg.toFixed(2)} kg — ${best.coins} coins`, p.x + 210, p.y + 212);
  }

  // The full log, newest last.
  ctx.font = '15px system-ui, sans-serif';
  let y = p.y + 258;
  state.catches.forEach((c, i) => {
    drawFishIcon(ctx, c.species, p.x + 52, y - 5, 34);
    ctx.fillStyle = '#3a2a18';
    ctx.fillText(`${i + 1}. ${c.species.name}`, p.x + 78, y);
    ctx.textAlign = 'right';
    ctx.fillText(`${c.weightKg.toFixed(2)} kg · ${c.coins} coins`, p.x + p.w - 30, y);
    ctx.textAlign = 'left';
    y += 30;
  });
  if (state.catches.length === 0) {
    ctx.fillStyle = '#7a5c33';
    ctx.fillText('No fish today — the lake keeps its secrets. Try another spot tomorrow.', p.x + 30, y);
  }

  // Buttons: shop and next day.
  drawButton(ctx, { x: p.x + 60, y: p.y + p.h - 70, w: 200, h: 44 }, 'Tackle Shop (S)');
  drawButton(ctx, { x: p.x + p.w - 260, y: p.y + p.h - 70, w: 200, h: 44 }, `Start Day ${state.day + 1} ⏎`, true);
  ctx.restore();
}

// One rounded-corner button, shared by the summary and the title screen.
export function drawButton(ctx, r, label, primary = false) {
  ctx.save();
  ctx.fillStyle = primary ? '#2f7a3a' : '#3d6b8a';
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.rect(r.x, r.y, r.w, r.h);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(label, r.x + r.w / 2, r.y + r.h / 2 + 6);
  ctx.restore();
}

export function pointInRect(x, y, r) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}
