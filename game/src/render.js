// Sunpatch Garden — render.js
// The canvas art: the sky, the beds, the crops at every stage of growth
// and the watering can in hand. All art is drawn with canvas shapes —
// no image files — so the game needs no network and no assets.

import {
  BED_COLS,
  BED_ROWS,
  GARDEN_X,
  GARDEN_Y,
  PLOT_GAP,
  PLOT_H,
  PLOT_W,
  SEASON_SKIES,
  VIEW_H,
  VIEW_W,
} from './config.js';
import { seasonIndex, stageOf } from './state.js';

/** Canvas-relative point to a bed position, or null outside the beds. */
export function plotFromPoint(x, y) {
  const gx = x - GARDEN_X;
  const gy = y - GARDEN_Y;
  if (gx < 0 || gy < 0) return null;
  const col = Math.floor(gx / (PLOT_W + PLOT_GAP));
  const row = Math.floor(gy / (PLOT_H + PLOT_GAP));
  if (col >= BED_COLS || row >= BED_ROWS) return null;
  const inX = gx - col * (PLOT_W + PLOT_GAP);
  const inY = gy - row * (PLOT_H + PLOT_GAP);
  if (inX > PLOT_W || inY > PLOT_H) return null;
  return { col, row };
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function leaf(ctx, x, y, len, angle, colour) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.ellipse(0, -len / 2, len * 0.28, len / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** The sky above the beds: a season gradient, sun and drifting clouds. */
function drawSky(ctx, state, now) {
  const names = Object.keys(SEASON_SKIES);
  const [top, bottom] = SEASON_SKIES[state.weather === 'rainy' ? 'Winter' : names[seasonIndex(state.day)]];
  const grad = ctx.createLinearGradient(0, 0, 0, GARDEN_Y);
  grad.addColorStop(0, top);
  grad.addColorStop(1, bottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, GARDEN_Y);

  // Sun (or a grey sun behind rain clouds).
  const sunX = 820;
  const sunY = 40;
  ctx.fillStyle = state.weather === 'rainy' ? '#d8d8d8' : '#ffd94d';
  ctx.beginPath();
  ctx.arc(sunX, sunY, 24, 0, Math.PI * 2);
  ctx.fill();
  if (state.weather !== 'rainy') {
    ctx.strokeStyle = 'rgba(255, 217, 77, 0.7)';
    ctx.lineWidth = 4;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(sunX + Math.cos(a) * 30, sunY + Math.sin(a) * 30);
      ctx.lineTo(sunX + Math.cos(a) * 40, sunY + Math.sin(a) * 40);
      ctx.stroke();
    }
  }

  // Drifting clouds.
  ctx.fillStyle = state.weather === 'rainy' ? '#9aa5b1' : 'rgba(255,255,255,0.9)';
  for (let i = 0; i < 3; i++) {
    const cx = ((now / 40 + i * 320) % (VIEW_W + 240)) - 120;
    const cy = 18 + i * 22;
    ellipse(ctx, cx, cy, 34, 16);
    ellipse(ctx, cx + 26, cy + 4, 26, 13);
    ellipse(ctx, cx - 28, cy + 5, 22, 11);
  }

  // Rain streaks on a rainy day.
  if (state.weather === 'rainy') {
    ctx.strokeStyle = 'rgba(90, 140, 200, 0.55)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 24; i++) {
      const rx = (i * 37 + (now / 12) % 40) % VIEW_W;
      const ry = (i * 53) % GARDEN_Y;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 4, ry + 12);
      ctx.stroke();
    }
  }

  // A strip of grass along the top of the beds.
  ctx.fillStyle = '#69b34c';
  ctx.fillRect(0, GARDEN_Y - 10, VIEW_W, 10);
  ctx.fillStyle = '#57a047';
  for (let x = 8; x < VIEW_W; x += 26) {
    ctx.beginPath();
    ctx.moveTo(x, GARDEN_Y - 10);
    ctx.lineTo(x + 5, GARDEN_Y - 20);
    ctx.lineTo(x + 10, GARDEN_Y - 10);
    ctx.closePath();
    ctx.fill();
  }
}

/** One bed: soil, water, the crop at its stage, and the cursor ring. */
function drawBed(ctx, state, bed, col, row, now) {
  const x = GARDEN_X + col * (PLOT_W + PLOT_GAP);
  const y = GARDEN_Y + row * (PLOT_H + PLOT_GAP);
  const cx = x + PLOT_W / 2;
  const soilY = y + PLOT_H - 26;

  // Soil.
  ctx.fillStyle = bed.wet ? '#5d3a1e' : '#7a4a26';
  roundRect(ctx, x, y, PLOT_W, PLOT_H, 12);
  ctx.fill();
  ctx.fillStyle = bed.wet ? '#4e3018' : '#6b3f20';
  roundRect(ctx, x + 6, y + 6, PLOT_W - 12, PLOT_H - 12, 9);
  ctx.fill();

  // Furrows.
  ctx.strokeStyle = bed.wet ? '#3d2712' : '#5d3618';
  ctx.lineWidth = 3;
  for (let i = 1; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(x + 10, y + (PLOT_H * i) / 3);
    ctx.lineTo(x + PLOT_W - 10, y + (PLOT_H * i) / 3);
    ctx.stroke();
  }

  // Water droplets on a wet bed.
  if (bed.wet) {
    ctx.fillStyle = '#7ec8f7';
    for (let i = 0; i < 4; i++) {
      const dx = x + 18 + i * 28;
      const dy = y + 14 + (i % 2) * 10;
      ctx.beginPath();
      ctx.arc(dx, dy, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (bed.dead) {
    drawWithered(ctx, cx, soilY);
  } else if (bed.crop) {
    drawCrop(ctx, bed, cx, soilY, now);
  } else {
    // Empty bed: a few pebbles.
    ctx.fillStyle = '#8a5a30';
    ellipse(ctx, x + 30, soilY + 8, 5, 3);
    ellipse(ctx, x + 92, soilY + 12, 6, 3);
  }

  // Ripe beds glow gold so they are easy to spot.
  if (bed.crop && !bed.dead && stageOf(bed) === 3) {
    const pulse = 0.5 + 0.3 * Math.sin(now / 300);
    ctx.strokeStyle = `rgba(255, 214, 64, ${pulse})`;
    ctx.lineWidth = 4;
    roundRect(ctx, x + 2, y + 2, PLOT_W - 4, PLOT_H - 4, 11);
    ctx.stroke();
  }

  // Keyboard / mouse cursor ring.
  if (state.cursor.col === col && state.cursor.row === row) {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    roundRect(ctx, x - 2, y - 2, PLOT_W + 4, PLOT_H + 4, 13);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.lineWidth = 1;
    roundRect(ctx, x + 4, y + 4, PLOT_W - 8, PLOT_H - 8, 9);
    ctx.stroke();
  }
}

/** A withered crop: grey, drooping, done for. */
function drawWithered(ctx, cx, soilY) {
  ctx.strokeStyle = '#8d7d6b';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(cx, soilY);
  ctx.quadraticCurveTo(cx - 14, soilY - 22, cx - 22, soilY - 14);
  ctx.moveTo(cx, soilY);
  ctx.quadraticCurveTo(cx + 12, soilY - 26, cx + 24, soilY - 16);
  ctx.stroke();
  ctx.fillStyle = '#a08b74';
  ellipse(ctx, cx - 22, soilY - 14, 7, 4);
  ellipse(ctx, cx + 24, soilY - 16, 7, 4);
}

/** A living crop at its growth stage. */
function drawCrop(ctx, bed, cx, soilY, now) {
  const crop = bed.crop;
  const stage = stageOf(bed);
  const sway = Math.sin(now / 600 + cx) * 2;

  if (stage === 0) {
    // Seeds: three dots tucked in the soil.
    ctx.fillStyle = '#e9c46a';
    for (const dx of [-16, 0, 16]) {
      ctx.beginPath();
      ctx.arc(cx + dx, soilY + 6, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }

  // Stem.
  const height = stage === 1 ? 22 : stage === 2 ? 40 : 52;
  ctx.strokeStyle = crop.leaf;
  ctx.lineWidth = stage === 1 ? 3 : 5;
  ctx.beginPath();
  ctx.moveTo(cx, soilY);
  ctx.quadraticCurveTo(cx + sway, soilY - height / 2, cx + sway, soilY - height);
  ctx.stroke();

  if (stage === 1) {
    leaf(ctx, cx, soilY - 14, 16, -0.7, crop.sprout);
    leaf(ctx, cx, soilY - 14, 16, 0.7, crop.sprout);
    return;
  }

  leaf(ctx, cx - 6, soilY - height * 0.45, 22, -0.9, crop.leaf);
  leaf(ctx, cx + 6, soilY - height * 0.6, 22, 0.9, crop.leaf);

  if (stage === 2) {
    leaf(ctx, cx, soilY - height * 0.75, 18, -0.3, crop.sprout);
    leaf(ctx, cx, soilY - height * 0.75, 18, 0.3, crop.sprout);
    return;
  }

  // Ripe: each crop shows its own fruit.
  const topY = soilY - height;
  if (crop.id === 'carrot') {
    leaf(ctx, cx - 4, topY, 24, -0.5, crop.leaf);
    leaf(ctx, cx + 4, topY, 24, 0.5, crop.leaf);
    leaf(ctx, cx, topY - 4, 26, 0, crop.sprout);
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.moveTo(cx - 12, soilY - 2);
    ctx.lineTo(cx + 12, soilY - 2);
    ctx.lineTo(cx, soilY + 14);
    ctx.closePath();
    ctx.fill();
  } else if (crop.id === 'tomato') {
    ctx.fillStyle = crop.leaf;
    ellipse(ctx, cx - 14, topY + 8, 16, 12);
    ellipse(ctx, cx + 14, topY + 8, 16, 12);
    ellipse(ctx, cx, topY - 2, 18, 13);
    ctx.fillStyle = crop.fruit;
    for (const [dx, dy] of [[-12, 4], [12, 6], [0, -6], [-2, 14]]) {
      ctx.beginPath();
      ctx.arc(cx + dx, topY + dy, 7, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (crop.id === 'sunflower') {
    ctx.fillStyle = crop.fruit;
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      ellipse(ctx, cx + Math.cos(a) * 15, topY - 6 + Math.sin(a) * 15, 8, 5);
    }
    ctx.fillStyle = '#7a4a12';
    ctx.beginPath();
    ctx.arc(cx, topY - 6, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5d3a0e';
    ctx.beginPath();
    ctx.arc(cx - 3, topY - 9, 2, 0, Math.PI * 2);
    ctx.arc(cx + 4, topY - 4, 2, 0, Math.PI * 2);
    ctx.fill();
  } else if (crop.id === 'pumpkin') {
    ctx.fillStyle = crop.fruit;
    ellipse(ctx, cx, soilY - 12, 26, 20);
    ctx.strokeStyle = '#d97b06';
    ctx.lineWidth = 2;
    for (const dx of [-12, 0, 12]) {
      ctx.beginPath();
      ctx.ellipse(cx + dx * 0.4, soilY - 12, 7, 18, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx, soilY - 30);
    ctx.quadraticCurveTo(cx + 6, soilY - 40, cx + 12, soilY - 36);
    ctx.stroke();
  }
}

/** The watering can in hand, drawn over the cursor bed. */
function drawCan(ctx, state) {
  if (state.tool !== 'water') return;
  const x = GARDEN_X + state.cursor.col * (PLOT_W + PLOT_GAP) + PLOT_W - 52;
  const y = GARDEN_Y + state.cursor.row * (PLOT_H + PLOT_GAP) - 6;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.12);
  // Body.
  ctx.fillStyle = '#2a9d8f';
  roundRect(ctx, 0, 0, 46, 34, 8);
  ctx.fill();
  ctx.fillStyle = '#238b7e';
  roundRect(ctx, 4, 4, 38, 12, 6);
  ctx.fill();
  // Spout.
  ctx.strokeStyle = '#2a9d8f';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(44, 10);
  ctx.lineTo(62, -4);
  ctx.stroke();
  // Rose (the sprinkler head).
  ctx.fillStyle = '#e76f51';
  ctx.beginPath();
  ctx.arc(64, -6, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f4a261';
  ctx.beginPath();
  ctx.arc(64, -6, 3.5, 0, Math.PI * 2);
  ctx.fill();
  // Handle.
  ctx.strokeStyle = '#1d6f65';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(6, 17, 12, Math.PI * 0.6, Math.PI * 1.5);
  ctx.stroke();
  ctx.restore();

  // Droplets falling from the rose onto the bed.
  ctx.fillStyle = '#7ec8f7';
  for (let i = 0; i < 3; i++) {
    const dy = 12 + ((Date.now() / 90 + i * 14) % 34);
    ctx.beginPath();
    ctx.arc(x + 62 + (i - 1) * 6, y + dy, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** Draw the whole garden. `now` is a millisecond clock for animation. */
export function drawGarden(ctx, state, now = 0) {
  // Ground.
  ctx.fillStyle = '#a8d08d';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  drawSky(ctx, state, now);

  // A soft shadow under the beds.
  ctx.fillStyle = 'rgba(0,0,0,0.08)';
  roundRect(ctx, GARDEN_X - 8, GARDEN_Y - 8, BED_COLS * (PLOT_W + PLOT_GAP) + 6, BED_ROWS * (PLOT_H + PLOT_GAP) + 6, 16);
  ctx.fill();

  for (let row = 0; row < BED_ROWS; row++) {
    for (let col = 0; col < BED_COLS; col++) {
      drawBed(ctx, state, state.beds[row * BED_COLS + col], col, row, now);
    }
  }

  drawCan(ctx, state);

  // Heatwave shimmer: a warm tint over everything.
  if (state.weather === 'heatwave') {
    ctx.fillStyle = 'rgba(255, 140, 40, 0.10)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
}
