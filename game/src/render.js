// Sunpatch Garden — render.js
// Everything drawn on the garden canvas: the grass, the beds, the plots,
// and every crop at each of its four growth stages, plus the watering can
// the player holds and the keyboard cursor. All art is drawn with canvas
// shapes — the game's own pictures, no image files.

import { CANVAS_W, CANVAS_H, COLS, ROWS, CROP_BY_ID, SEASON_COLOURS } from './config.js';
import { plotAt, seasonOf, stageOf } from './state.js';

// Plot geometry: 6 columns by 4 rows of soil inside the grass.
const MARGIN_X = 24;
const MARGIN_Y = 16;
const GAP_X = 10;
const GAP_Y = 12;
const PLOT_W = Math.floor((CANVAS_W - MARGIN_X * 2 - GAP_X * (COLS - 1)) / COLS);
const PLOT_H = Math.floor((CANVAS_H - MARGIN_Y * 2 - GAP_Y * (ROWS - 1)) / ROWS);

export function plotRect(col, row) {
  return {
    x: MARGIN_X + col * (PLOT_W + GAP_X),
    y: MARGIN_Y + row * (PLOT_H + GAP_Y),
    w: PLOT_W,
    h: PLOT_H,
  };
}

export function plotAtPoint(state, px, py) {
  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      const r = plotRect(col, row);
      if (px >= r.x && px < r.x + r.w && py >= r.y && py < r.y + r.h) return { col, row };
    }
  }
  return null;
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

// One plant, drawn at the centre (cx, baseY) of its plot at a growth stage.
function drawCrop(ctx, crop, stage, cx, baseY, scale, time) {
  const sway = Math.sin(time / 900 + cx) * 2;
  if (stage === 0) {
    // Seeds: three little mounds in the soil.
    ctx.fillStyle = '#5b3a1e';
    for (const dx of [-16, 0, 16]) {
      ctx.beginPath();
      ctx.ellipse(cx + dx, baseY - 4, 7, 4, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  if (stage === 1) {
    // Sprout: a short stem with two fresh leaves.
    ctx.strokeStyle = crop.sprout;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx, baseY);
    ctx.lineTo(cx + sway, baseY - 16 * scale);
    ctx.stroke();
    leaf(ctx, cx + sway, baseY - 16 * scale, 16 * scale, -0.7, crop.sprout);
    leaf(ctx, cx + sway, baseY - 16 * scale, 16 * scale, 0.7, crop.sprout);
    return;
  }
  // Stages 2 and 3 share a bushy plant; stage 3 adds fruit.
  const height = (stage === 2 ? 34 : 46) * scale;
  ctx.strokeStyle = crop.leaf;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(cx, baseY);
  ctx.quadraticCurveTo(cx + sway, baseY - height * 0.6, cx + sway * 1.5, baseY - height);
  ctx.stroke();
  const spread = stage === 2 ? 20 : 28;
  leaf(ctx, cx + sway, baseY - height * 0.55, 26 * scale, -0.9, crop.leaf);
  leaf(ctx, cx + sway, baseY - height * 0.55, 26 * scale, 0.9, crop.leaf);
  leaf(ctx, cx + sway, baseY - height * 0.8, 24 * scale, -0.4, crop.leaf);
  leaf(ctx, cx + sway, baseY - height * 0.8, 24 * scale, 0.4, crop.leaf);
  leaf(ctx, cx + sway, baseY - height, 20 * scale, 0, crop.leaf);
  if (stage === 3) {
    // Ripe fruit, with a little shine so it reads as ready to pick.
    const fruits = crop.id === 'pumpkin'
      ? [{ dx: 0, dy: -10, r: 16 }]
      : crop.id === 'sunflower'
        ? [{ dx: 0, dy: -height - 6, r: 15 }]
        : [{ dx: -14, dy: -22, r: 8 }, { dx: 12, dy: -30, r: 8 }, { dx: 0, dy: -14, r: 8 }];
    for (const f of fruits) {
      ctx.fillStyle = crop.fruit;
      ctx.beginPath();
      ctx.arc(cx + f.dx + sway, baseY + f.dy, f.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.beginPath();
      ctx.arc(cx + f.dx + sway - f.r * 0.3, baseY + f.dy - f.r * 0.3, f.r * 0.3, 0, Math.PI * 2);
      ctx.fill();
    }
    if (crop.id === 'sunflower') {
      ctx.fillStyle = '#7a4a12';
      ctx.beginPath();
      ctx.arc(cx + sway, baseY - height - 6, 7, 0, Math.PI * 2);
      ctx.fill();
    }
    if (crop.id === 'carrot') {
      // Carrot tops peek out of the soil when ripe.
      ctx.fillStyle = crop.fruit;
      ctx.beginPath();
      ctx.moveTo(cx - 9, baseY - 2);
      ctx.lineTo(cx + 9, baseY - 2);
      ctx.lineTo(cx, baseY + 12);
      ctx.closePath();
      ctx.fill();
    }
  }
}

// A withered plant: brown, drooping, clearly past saving.
function drawWithered(ctx, cx, baseY) {
  ctx.strokeStyle = '#8d6e3f';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx, baseY);
  ctx.quadraticCurveTo(cx - 8, baseY - 14, cx - 14, baseY - 20);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx, baseY);
  ctx.quadraticCurveTo(cx + 6, baseY - 12, cx + 12, baseY - 16);
  ctx.stroke();
  ctx.fillStyle = '#a67c52';
  ctx.beginPath();
  ctx.ellipse(cx - 14, baseY - 20, 8, 4, -0.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(cx + 12, baseY - 16, 7, 4, 0.6, 0, Math.PI * 2);
  ctx.fill();
}

// The watering can, drawn at the mouse or keyboard cursor so the player
// can see it in hand. `pouring` adds falling droplets.
export function drawWateringCan(ctx, x, y, pouring, time) {
  ctx.save();
  ctx.translate(x, y);
  // Body
  ctx.fillStyle = '#4dabf7';
  roundRect(ctx, -26, -14, 52, 30, 8);
  ctx.fill();
  ctx.fillStyle = '#339af0';
  roundRect(ctx, -26, 8, 52, 8, 4);
  ctx.fill();
  // Spout
  ctx.strokeStyle = '#339af0';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(24, -6);
  ctx.lineTo(44, 8);
  ctx.stroke();
  // Rose head
  ctx.fillStyle = '#1971c2';
  ctx.beginPath();
  ctx.arc(47, 10, 7, 0, Math.PI * 2);
  ctx.fill();
  // Handle
  ctx.strokeStyle = '#1971c2';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(-28, 2, 12, Math.PI * 0.6, Math.PI * 1.5);
  ctx.stroke();
  ctx.restore();
  if (pouring) {
    ctx.fillStyle = '#74c0fc';
    for (let i = 0; i < 5; i++) {
      const dy = ((time / 12 + i * 14) % 46);
      ctx.beginPath();
      ctx.arc(x + 44 + (i % 2) * 6 - 3, y + 16 + dy, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

// The full garden canvas. `hover` is the plot under the mouse (or null),
// `pour` is true briefly after watering, for the droplet animation.
export function drawGarden(ctx, state, hover, pour, time) {
  const season = seasonOf(state.day);
  // Grass, tinted by the season.
  const grass = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
  grass.addColorStop(0, '#8fce62');
  grass.addColorStop(1, '#5da244');
  ctx.fillStyle = grass;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  // Season tint wash at the top.
  ctx.fillStyle = SEASON_COLOURS[season];
  ctx.globalAlpha = 0.12;
  ctx.fillRect(0, 0, CANVAS_W, 60);
  ctx.globalAlpha = 1;

  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      const r = plotRect(col, row);
      const plot = plotAt(state, col, row);
      const isHover = hover && hover.col === col && hover.row === row;
      const isCursor = state.cursor.col === col && state.cursor.row === row;
      // Soil: watered soil is dark and damp, dry soil is light.
      ctx.fillStyle = plot.watered ? '#6b4423' : '#8a5a2b';
      roundRect(ctx, r.x, r.y, r.w, r.h, 10);
      ctx.fill();
      ctx.fillStyle = plot.watered ? '#7d4f2a' : '#9c6a33';
      roundRect(ctx, r.x + 5, r.y + 5, r.w - 10, r.h - 10, 8);
      ctx.fill();
      // Furrows.
      ctx.strokeStyle = 'rgba(0,0,0,0.12)';
      ctx.lineWidth = 2;
      for (let f = 1; f < 4; f++) {
        const fy = r.y + (r.h / 4) * f;
        ctx.beginPath();
        ctx.moveTo(r.x + 8, fy);
        ctx.lineTo(r.x + r.w - 8, fy);
        ctx.stroke();
      }
      const cx = r.x + r.w / 2;
      const baseY = r.y + r.h - 14;
      if (plot.crop) {
        const crop = CROP_BY_ID[plot.crop];
        if (plot.withered) {
          drawWithered(ctx, cx, baseY);
        } else {
          drawCrop(ctx, crop, stageOf(plot, crop), cx, baseY, 1, time);
        }
        // Ripe crops get a golden glow and a "READY" tag.
        if (!plot.withered && stageOf(plot, crop) === 3) {
          ctx.fillStyle = 'rgba(255, 212, 59, 0.9)';
          roundRect(ctx, cx - 30, r.y + 6, 60, 18, 9);
          ctx.fill();
          ctx.fillStyle = '#5c3d00';
          ctx.font = 'bold 11px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('READY', cx, r.y + 19);
        }
        // Watered plots sparkle.
        if (plot.watered) {
          ctx.fillStyle = 'rgba(116, 192, 252, 0.9)';
          for (let i = 0; i < 3; i++) {
            ctx.beginPath();
            ctx.arc(r.x + 14 + i * 18, r.y + r.h - 8, 2.5, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      } else {
        // Empty plot: a faint dotted outline inviting a seed.
        ctx.strokeStyle = 'rgba(255,255,255,0.35)';
        ctx.setLineDash([4, 5]);
        ctx.lineWidth = 2;
        roundRect(ctx, r.x + 12, r.y + 12, r.w - 24, r.h - 24, 8);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      // Hover highlight and keyboard cursor.
      if (isHover) {
        ctx.strokeStyle = 'rgba(255,255,255,0.85)';
        ctx.lineWidth = 3;
        roundRect(ctx, r.x - 2, r.y - 2, r.w + 4, r.h + 4, 12);
        ctx.stroke();
      }
      if (isCursor) {
        ctx.strokeStyle = '#ffd43b';
        ctx.lineWidth = 3;
        ctx.setLineDash([8, 5]);
        roundRect(ctx, r.x - 4, r.y - 4, r.w + 8, r.h + 8, 14);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }
  }

  // The watering can in hand, drawn at the cursor plot when that tool is held.
  if (state.tool === 'water') {
    const r = plotRect(state.cursor.col, state.cursor.row);
    drawWateringCan(ctx, r.x + r.w - 8, r.y + 26, pour, time);
  }

  // Stage legend along the bottom of the canvas.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  roundRect(ctx, 12, CANVAS_H - 30, 340, 22, 11);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = '12px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('Stages:  Seed  →  Sprout  →  Growing  →  Ripe (READY)', 22, CANVAS_H - 15);
}
