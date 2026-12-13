// Golden Hour Angler — the tackle shop. Rods, baits and extras are bought
// with the day's coins; buying is one function so the HUD, the shop panel
// and the tests all agree on what a purchase does.

import { BAITS, RODS, SHOP_EXTRA } from './config.js';
import { rodById, baitById } from './fishing.js';

export const SHOP_PANEL = { x: 330, y: 130, w: 620, h: 540 };

// Everything for sale, in the order the shop lists it.
export function shopItems(state) {
  const items = [];
  for (const rod of RODS) {
    items.push({
      kind: 'rod', id: rod.id, name: rod.name, price: rod.price, blurb: rod.blurb,
      owned: state.ownedRods.includes(rod.id), equipped: state.rod === rod.id,
    });
  }
  for (const bait of BAITS) {
    items.push({
      kind: 'bait', id: bait.id, name: bait.name, price: bait.price, blurb: bait.blurb,
      owned: state.ownedBaits.includes(bait.id), equipped: state.bait === bait.id,
    });
  }
  for (const extra of SHOP_EXTRA) {
    items.push({
      kind: 'extra', id: extra.id, name: extra.name, price: extra.price, blurb: extra.blurb,
      owned: state.owned.includes(extra.id), equipped: false,
    });
  }
  return items;
}

// Buy or equip an item. Returns a short message for the shop's status line.
// Buying never takes the player below zero coins.
export function buyItem(state, item) {
  if (item.owned) {
    if (item.kind === 'rod') state.rod = item.id;
    else if (item.kind === 'bait') state.bait = item.id;
    else return 'Already in your tackle box.';
    if (state.onEvent) state.onEvent('equip');
    return `${item.name} equipped.`;
  }
  if (state.coins < item.price) return 'Not enough coins yet — go catch something!';
  state.coins -= item.price;
  if (item.kind === 'rod') {
    state.ownedRods.push(item.id);
    state.rod = item.id;
  } else if (item.kind === 'bait') {
    state.ownedBaits.push(item.id);
    state.bait = item.id;
  } else {
    state.owned.push(item.id);
    if (item.id === 'line') state.spareLine = 1;
  }
  if (state.onEvent) state.onEvent('buy');
  return `${item.name} — yours!`;
}

// Where each shop row is drawn, so clicks and drawing share one layout.
export function shopRowRect(i) {
  return { x: SHOP_PANEL.x + 24, y: SHOP_PANEL.y + 92 + i * 52, w: SHOP_PANEL.w - 48, h: 44 };
}

// Draw the shop panel: title, coins, one row per item, and a close hint.
export function drawShop(ctx, state, message) {
  const p = SHOP_PANEL;
  ctx.save();
  ctx.fillStyle = 'rgba(12, 20, 32, 0.72)';
  ctx.fillRect(0, 0, 1280, 800);
  ctx.fillStyle = '#f7ead0';
  ctx.strokeStyle = '#c9a86a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.rect(p.x, p.y, p.w, p.h);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#3a2a18';
  ctx.textAlign = 'left';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText('Tackle Shop', p.x + 24, p.y + 42);
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillStyle = '#7a5c33';
  ctx.fillText('Better gear, bigger fish. Coins come from the day\u2019s catch.', p.x + 24, p.y + 68);
  ctx.textAlign = 'right';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillStyle = '#8a6d1f';
  ctx.fillText(`🪙 ${state.coins} coins`, p.x + p.w - 24, p.y + 42);
  ctx.textAlign = 'left';

  const items = shopItems(state);
  items.forEach((item, i) => {
    const r = shopRowRect(i);
    ctx.fillStyle = i % 2 === 0 ? 'rgba(0,0,0,0.04)' : 'rgba(0,0,0,0.0)';
    ctx.fillRect(r.x, r.y, r.w, r.h);
    ctx.fillStyle = '#3a2a18';
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.fillText(item.name, r.x + 10, r.y + 19);
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillStyle = '#6b5a44';
    ctx.fillText(item.blurb, r.x + 10, r.y + 37);
    ctx.textAlign = 'right';
    if (item.equipped) {
      ctx.fillStyle = '#2f7a3a';
      ctx.font = 'bold 15px system-ui, sans-serif';
      ctx.fillText('EQUIPPED ✓', r.x + r.w - 10, r.y + 26);
    } else if (item.owned) {
      ctx.fillStyle = '#3a6b8a';
      ctx.font = 'bold 15px system-ui, sans-serif';
      ctx.fillText('OWNED — click to equip', r.x + r.w - 10, r.y + 26);
    } else {
      ctx.fillStyle = '#8a6d1f';
      ctx.font = 'bold 16px system-ui, sans-serif';
      ctx.fillText(`${item.price} coins`, r.x + r.w - 10, r.y + 26);
    }
    ctx.textAlign = 'left';
  });

  ctx.fillStyle = '#7a5c33';
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillText(message || 'Click an item to buy or equip it.  (S or Esc to close)', p.x + 24, p.y + p.h - 20);
  ctx.restore();
}
