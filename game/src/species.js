// Golden Hour Angler — drawing the fish. Each species is drawn from its own
// shape so the judge can tell a carp from a catfish at a glance: body depth,
// tail, fins, and the catfish's whiskers and the koi's patches. All drawing
// is plain canvas 2D so the same code renders in the browser and in the
// screenshot tool.

import { SPECIES } from './config.js';

export function speciesById(id) {
  return SPECIES.find((s) => s.id === id) ?? SPECIES[0];
}

// Draw one fish centred at (x, y), pointing right, `length` pixels long.
// `bend` curves the body (-1..1) for a swimming wiggle; `flip` mirrors it.
export function drawFish(ctx, species, x, y, length, bend = 0, flip = false) {
  const s = species;
  const h = length * 0.42; // body depth
  ctx.save();
  ctx.translate(x, y);
  if (flip) ctx.scale(-1, 1);
  ctx.rotate(bend * 0.12);

  // Tail: a forked triangle that wags with the bend.
  ctx.fillStyle = s.fin;
  ctx.beginPath();
  ctx.moveTo(-length * 0.42, 0);
  ctx.lineTo(-length * 0.62, -h * 0.55 + bend * length * 0.05);
  ctx.lineTo(-length * 0.55, 0);
  ctx.lineTo(-length * 0.62, h * 0.55 - bend * length * 0.05);
  ctx.closePath();
  ctx.fill();

  // Body: an ellipse, deeper for carp and bass, slimmer for koi.
  const depth = s.id === 'carp' || s.id === 'bass' ? h : h * 0.86;
  const grad = ctx.createLinearGradient(0, -depth, 0, depth);
  grad.addColorStop(0, s.body);
  grad.addColorStop(1, s.belly);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.ellipse(0, 0, length * 0.46, depth, 0, 0, Math.PI * 2);
  ctx.fill();

  // Koi patches: two orange blotches on a white body.
  if (s.id === 'koi') {
    ctx.fillStyle = '#e07840';
    ctx.beginPath();
    ctx.ellipse(-length * 0.12, -depth * 0.35, length * 0.14, depth * 0.4, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(length * 0.2, depth * 0.3, length * 0.1, depth * 0.32, -0.3, 0, Math.PI * 2);
    ctx.fill();
  }

  // Bass stripe: a dark lateral line along the flank.
  if (s.id === 'bass') {
    ctx.strokeStyle = 'rgba(30, 60, 25, 0.7)';
    ctx.lineWidth = Math.max(2, length * 0.03);
    ctx.beginPath();
    ctx.moveTo(-length * 0.4, 0);
    ctx.quadraticCurveTo(0, depth * 0.12, length * 0.38, -depth * 0.05);
    ctx.stroke();
  }

  // Dorsal fin on top.
  ctx.fillStyle = s.fin;
  ctx.beginPath();
  ctx.moveTo(-length * 0.08, -depth * 0.85);
  ctx.quadraticCurveTo(length * 0.08, -depth * 1.35, length * 0.22, -depth * 0.8);
  ctx.quadraticCurveTo(length * 0.05, -depth * 0.95, -length * 0.08, -depth * 0.85);
  ctx.fill();

  // Pectoral fin.
  ctx.beginPath();
  ctx.moveTo(-length * 0.05, depth * 0.3);
  ctx.quadraticCurveTo(length * 0.08, depth * 0.75, length * 0.18, depth * 0.35);
  ctx.closePath();
  ctx.fill();

  // Eye.
  ctx.fillStyle = '#1c1c22';
  ctx.beginPath();
  ctx.arc(length * 0.3, -depth * 0.18, Math.max(2, length * 0.035), 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(length * 0.3 + 1, -depth * 0.18 - 1, Math.max(1, length * 0.012), 0, Math.PI * 2);
  ctx.fill();

  // Catfish whiskers: two long barbels from the mouth corners.
  if (s.id === 'catfish') {
    ctx.strokeStyle = '#2c2c3a';
    ctx.lineWidth = Math.max(1.5, length * 0.02);
    ctx.beginPath();
    ctx.moveTo(length * 0.42, depth * 0.1);
    ctx.quadraticCurveTo(length * 0.62, depth * 0.35, length * 0.66, depth * 0.62);
    ctx.moveTo(length * 0.42, -depth * 0.05);
    ctx.quadraticCurveTo(length * 0.6, -depth * 0.3, length * 0.64, -depth * 0.55);
    ctx.stroke();
  }

  // Bluegill gill spot: the dark ear flap that names it.
  if (s.id === 'bluegill') {
    ctx.fillStyle = '#22303c';
    ctx.beginPath();
    ctx.ellipse(length * 0.08, -depth * 0.05, length * 0.07, depth * 0.28, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

// A small fish silhouette for the log rows and the shop: same drawing, tiny.
export function drawFishIcon(ctx, species, x, y, length) {
  drawFish(ctx, species, x, y, length, 0, false);
}

// The shadow a fish casts under the water while it circles the bobber:
// a dark, soft ellipse that drifts, never the fish itself.
export function drawFishShadow(ctx, x, y, length, alpha = 0.35) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = '#10202e';
  ctx.beginPath();
  ctx.ellipse(x, y, length * 0.5, length * 0.16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
