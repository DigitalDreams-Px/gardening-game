// Sunpatch Garden — render: everything the player sees, drawn on one canvas.
// The beds are the hero; the panels stay tidy around them. No images, no
// fonts from the network: every plant is drawn from shapes.

import {
  BASKET, BOARD, BUTTONS, CALENDAR, CANVAS_H, CANVAS_W, CONTROLS,
  CROPS, DAYS_PER_SEASON, GOAL_COINS, LOG, MESSAGE, PALETTE, SEASON_PANEL,
  SEASONS, SELL_BUTTON, SHOP, TOTAL_DAYS, cropById, plotRect, seedCardRect,
} from './config.js';
import { dayInSeason, harvestTotal, harvestValue, seasonIndex, stageOf } from './state.js';
import { seasonAdvice, seasonOf } from './logic.js';
import { endLines, summaryLines, titleLines } from './scenes.js';

// ---------------------------------------------------------------- helpers

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h, fill = PALETTE.panel) {
  rr(ctx, x, y, w, h, 12);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  ctx.stroke();
}

function text(ctx, str, x, y, size, color, weight = 600, align = 'left', font = 'system-ui, sans-serif') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
}

function leaf(ctx, x, y, rx, ry, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function sparkle(ctx, x, y, s, t, phase) {
  const a = 0.45 + 0.55 * Math.sin(t * 3 + phase);
  ctx.save();
  ctx.globalAlpha = Math.max(0.15, a);
  ctx.fillStyle = '#fff3b0';
  ctx.beginPath();
  ctx.moveTo(x, y - s);
  ctx.quadraticCurveTo(x, y, x + s, y);
  ctx.quadraticCurveTo(x, y, x, y + s);
  ctx.quadraticCurveTo(x, y, x - s, y);
  ctx.quadraticCurveTo(x, y, x, y - s);
  ctx.fill();
  ctx.restore();
}

function mix(a, b, t) {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const r = Math.round(((pa >> 16) & 255) * (1 - t) + ((pb >> 16) & 255) * t);
  const g = Math.round(((pa >> 8) & 255) * (1 - t) + ((pb >> 8) & 255) * t);
  const bl = Math.round((pa & 255) * (1 - t) + (pb & 255) * t);
  return `rgb(${r},${g},${bl})`;
}

// ---------------------------------------------------------------- the plant

// One crop, drawn at (cx, cy) — cy is the soil line — at size s.
// Stage 0 seed, 1 sprout, 2 growing, 3 ripe. t is seconds, for shimmer.
export function drawCrop(ctx, crop, stage, cx, cy, s, t) {
  if (stage === 0) {
    ctx.fillStyle = '#5a3d24';
    ctx.beginPath();
    ctx.ellipse(cx, cy, s * 0.22, s * 0.08, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8d8b0';
    for (const dx of [-s * 0.09, 0, s * 0.09]) {
      ctx.beginPath();
      ctx.arc(cx + dx, cy - s * 0.02, s * 0.035, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  if (stage === 1) {
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = s * 0.05;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx, cy - s * 0.28);
    ctx.stroke();
    leaf(ctx, cx - s * 0.1, cy - s * 0.3, s * 0.14, s * 0.06, -0.6, crop.leaf);
    leaf(ctx, cx + s * 0.1, cy - s * 0.3, s * 0.14, s * 0.06, 0.6, crop.leaf);
    return;
  }
  drawMaturePlant(ctx, crop, stage, cx, cy, s, t);
}

function drawMaturePlant(ctx, crop, stage, cx, cy, s, t) {
  const ripe = stage === 3;
  const k = ripe ? 1 : 0.72; // growing plants are smaller, fruitless
  const L = crop.leaf;
  switch (crop.id) {
    case 'lettuce': {
      for (const [dx, dy, rx] of [[-0.16, -0.1, 0.2], [0.16, -0.1, 0.2], [0, -0.22, 0.24], [-0.08, -0.05, 0.18], [0.08, -0.05, 0.18]]) {
        leaf(ctx, cx + dx * s * k, cy + dy * s * k, rx * s * k, rx * s * k * 0.75, dx * 0.8, ripe ? '#8ed06a' : L);
      }
      leaf(ctx, cx, cy - s * 0.3 * k, s * 0.14 * k, s * 0.1 * k, 0, '#b9e39a');
      break;
    }
    case 'carrot': {
      ctx.strokeStyle = L;
      ctx.lineWidth = s * 0.05;
      for (const a of [-0.5, -0.15, 0.2, 0.55]) {
        ctx.beginPath();
        ctx.moveTo(cx, cy - s * 0.05);
        ctx.quadraticCurveTo(cx + Math.sin(a) * s * 0.2 * k, cy - s * 0.3 * k, cx + Math.sin(a) * s * 0.3 * k, cy - s * 0.42 * k);
        ctx.stroke();
      }
      if (ripe) {
        ctx.fillStyle = crop.color;
        ctx.beginPath();
        ctx.ellipse(cx, cy - s * 0.02, s * 0.16, s * 0.09, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'tomato': {
      ctx.fillStyle = L;
      for (const [dx, dy, r] of [[-0.2, -0.12, 0.2], [0.2, -0.12, 0.2], [0, -0.26, 0.22], [-0.1, -0.02, 0.18], [0.12, -0.02, 0.18]]) {
        ctx.beginPath();
        ctx.arc(cx + dx * s * k, cy + dy * s * k, r * s * k, 0, Math.PI * 2);
        ctx.fill();
      }
      if (ripe) {
        ctx.fillStyle = crop.color;
        for (const [dx, dy] of [[-0.16, -0.14], [0.14, -0.2], [0.05, -0.06], [-0.02, -0.28]]) {
          ctx.beginPath();
          ctx.arc(cx + dx * s, cy + dy * s, s * 0.09, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#f2807a';
          ctx.beginPath();
          ctx.arc(cx + dx * s - s * 0.03, cy + dy * s - s * 0.03, s * 0.03, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = crop.color;
        }
      }
      break;
    }
    case 'strawberry': {
      ctx.fillStyle = L;
      for (const a of [0, 1.1, 2.2, 3.3, 4.4, 5.5]) {
        leaf(ctx, cx + Math.cos(a) * s * 0.16 * k, cy - s * 0.08 * k + Math.sin(a) * s * 0.05, s * 0.16 * k, s * 0.07 * k, a, L);
      }
      if (ripe) {
        ctx.fillStyle = crop.color;
        for (const [dx, dy] of [[-0.18, 0], [0.18, -0.02], [0, -0.12], [-0.06, -0.14], [0.1, -0.1]]) {
          ctx.beginPath();
          ctx.arc(cx + dx * s, cy + dy * s, s * 0.075, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      break;
    }
    case 'sunflower': {
      ctx.strokeStyle = '#4f9e3a';
      ctx.lineWidth = s * 0.06;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx, cy - s * 0.62 * k);
      ctx.stroke();
      leaf(ctx, cx - s * 0.12 * k, cy - s * 0.3 * k, s * 0.16 * k, s * 0.07 * k, -0.5, L);
      leaf(ctx, cx + s * 0.12 * k, cy - s * 0.42 * k, s * 0.16 * k, s * 0.07 * k, 0.5, L);
      const hy = cy - s * 0.68 * k;
      if (ripe) {
        ctx.fillStyle = crop.color;
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * Math.PI * 2 + t * 0.05;
          leaf(ctx, cx + Math.cos(a) * s * 0.2, hy + Math.sin(a) * s * 0.2, s * 0.13, s * 0.06, a, crop.color);
        }
        ctx.fillStyle = '#6b4423';
        ctx.beginPath();
        ctx.arc(cx, hy, s * 0.14, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#8a5a33';
        for (const [dx, dy] of [[-0.05, -0.04], [0.05, 0.02], [0, 0.06]]) {
          ctx.beginPath();
          ctx.arc(cx + dx * s, hy + dy * s, s * 0.02, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        ctx.fillStyle = '#7a9e4d';
        ctx.beginPath();
        ctx.arc(cx, hy, s * 0.1, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'pumpkin': {
      ctx.strokeStyle = '#3e8f3a';
      ctx.lineWidth = s * 0.05;
      ctx.beginPath();
      ctx.moveTo(cx - s * 0.3 * k, cy);
      ctx.quadraticCurveTo(cx, cy - s * 0.2 * k, cx + s * 0.3 * k, cy - s * 0.05);
      ctx.stroke();
      leaf(ctx, cx - s * 0.2 * k, cy - s * 0.14 * k, s * 0.16 * k, s * 0.1 * k, -0.4, L);
      leaf(ctx, cx + s * 0.18 * k, cy - s * 0.16 * k, s * 0.16 * k, s * 0.1 * k, 0.4, L);
      if (ripe) {
        ctx.fillStyle = crop.color;
        ctx.beginPath();
        ctx.ellipse(cx, cy - s * 0.06, s * 0.24, s * 0.18, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#b25a24';
        ctx.lineWidth = 2;
        for (const dx of [-0.12, 0, 0.12]) {
          ctx.beginPath();
          ctx.moveTo(cx + dx * s, cy - s * 0.22);
          ctx.quadraticCurveTo(cx + dx * s * 1.2, cy - s * 0.06, cx + dx * s, cy + s * 0.1);
          ctx.stroke();
        }
        ctx.strokeStyle = '#3e8f3a';
        ctx.lineWidth = s * 0.04;
        ctx.beginPath();
        ctx.moveTo(cx, cy - s * 0.24);
        ctx.quadraticCurveTo(cx + s * 0.06, cy - s * 0.34, cx + s * 0.12, cy - s * 0.3);
        ctx.stroke();
      } else {
        ctx.fillStyle = '#7a9e4d';
        ctx.beginPath();
        ctx.ellipse(cx, cy - s * 0.02, s * 0.09, s * 0.07, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    default:
      break;
  }
  if (ripe) {
    sparkle(ctx, cx - s * 0.3, cy - s * 0.35, 5, t, 0);
    sparkle(ctx, cx + s * 0.32, cy - s * 0.2, 4, t, 2);
  }
}

// ---------------------------------------------------------------- the can

export function drawWateringCan(ctx, x, y, s, tilt = -0.25) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  // body
  ctx.fillStyle = '#5aa9e6';
  rr(ctx, -s * 0.5, -s * 0.35, s, s * 0.7, s * 0.18);
  ctx.fill();
  ctx.fillStyle = '#3d8bc9';
  rr(ctx, -s * 0.5, s * 0.1, s, s * 0.25, s * 0.12);
  ctx.fill();
  // spout
  ctx.strokeStyle = '#3d8bc9';
  ctx.lineWidth = s * 0.14;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(s * 0.42, -s * 0.05);
  ctx.lineTo(s * 0.85, s * 0.28);
  ctx.stroke();
  ctx.fillStyle = '#2f6ea6';
  ctx.beginPath();
  ctx.arc(s * 0.88, s * 0.3, s * 0.12, 0, Math.PI * 2);
  ctx.fill();
  // handle
  ctx.strokeStyle = '#2f6ea6';
  ctx.lineWidth = s * 0.1;
  ctx.beginPath();
  ctx.arc(-s * 0.5, 0, s * 0.32, Math.PI * 0.5, Math.PI * 1.5);
  ctx.stroke();
  ctx.restore();
}

// ---------------------------------------------------------------- panels

function drawHeader(ctx, state) {
  text(ctx, 'Sunpatch Garden', 24, 40, 30, PALETTE.ink, 800, 'left', 'Georgia, serif');
  // Day and season, centred.
  const season = seasonOf(state);
  const seasonColor = SEASONS[seasonIndex(state.day)].dark;
  text(ctx, `Day ${state.day} of ${TOTAL_DAYS}  ·  ${season}`, CANVAS_W / 2, 32, 20, seasonColor, 700, 'center');
  text(ctx, `Day ${dayInSeason(state.day)} of ${DAYS_PER_SEASON} in ${season}`, CANVAS_W / 2, 54, 13, PALETTE.inkSoft, 600, 'center');
  // Coins, right.
  ctx.fillStyle = PALETTE.gold;
  ctx.beginPath();
  ctx.arc(950, 30, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#c98f04';
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, 'C', 950, 35, 15, '#7a5b00', 800, 'center');
  text(ctx, `${state.coins} coins`, 972, 36, 20, PALETTE.ink, 700);
  // Goal progress.
  const gw = 150;
  const gx = CANVAS_W - 24 - gw;
  text(ctx, `Goal: ${state.earned} / ${GOAL_COINS}`, gx, 20, 12, PALETTE.inkSoft, 700, 'left');
  rr(ctx, gx, 26, gw, 12, 6);
  ctx.fillStyle = '#e5d9bd';
  ctx.fill();
  const fill = Math.min(1, state.earned / GOAL_COINS);
  if (fill > 0) {
    rr(ctx, gx, 26, gw * fill, 12, 6);
    ctx.fillStyle = PALETTE.gold;
    ctx.fill();
  }
}

function drawCalendar(ctx, state) {
  const cellW = (CALENDAR.w - 27 * 2) / 28;
  const cellH = 26;
  for (let d = 1; d <= TOTAL_DAYS; d++) {
    const s = SEASONS[seasonIndex(d)];
    const x = CALENDAR.x + (d - 1) * (cellW + 2);
    const y = CALENDAR.y;
    rr(ctx, x, y, cellW, cellH, 5);
    ctx.fillStyle = s.color;
    ctx.fill();
    if (d === state.day) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.strokeStyle = PALETTE.ink;
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    text(ctx, `${d}`, x + cellW / 2, y + 18, 12, d === state.day ? '#ffffff' : PALETTE.ink, d === state.day ? 800 : 600, 'center');
  }
  for (let s = 0; s < 4; s++) {
    const x = CALENDAR.x + s * 7 * (cellW + 2) + (7 * cellW + 6 * 2) / 2;
    text(ctx, SEASONS[s].name, x, CALENDAR.y + 44, 12, SEASONS[s].dark, 700, 'center');
  }
}

function drawBoard(ctx, state) {
  text(ctx, 'Your garden beds', BOARD.x, BOARD.y - 12, 15, PALETTE.inkSoft, 700);
  for (let row = 0; row < BOARD.rows; row++) {
    for (let col = 0; col < BOARD.cols; col++) {
      const index = row * BOARD.cols + col;
      const plot = state.plots[index];
      const r = plotRect(col, row);
      const wet = plot.moisture / 100;
      rr(ctx, r.x, r.y, r.w, r.h, 10);
      ctx.fillStyle = mix(PALETTE.soilDry, PALETTE.soilWet, wet);
      ctx.fill();
      ctx.strokeStyle = PALETTE.soilLine;
      ctx.lineWidth = 2;
      ctx.stroke();
      // Furrow lines.
      ctx.strokeStyle = 'rgba(0,0,0,0.12)';
      ctx.lineWidth = 2;
      for (let f = 1; f <= 3; f++) {
        const fy = r.y + (r.h / 4) * f;
        ctx.beginPath();
        ctx.moveTo(r.x + 8, fy);
        ctx.lineTo(r.x + r.w - 8, fy);
        ctx.stroke();
      }
      // Moisture bar along the bottom of the bed.
      if (plot.moisture > 0) {
        rr(ctx, r.x + 8, r.y + r.h - 10, (r.w - 16) * wet, 5, 2);
        ctx.fillStyle = '#5aa9e6';
        ctx.fill();
      }
      if (plot.crop !== null) {
        const crop = cropById(plot.crop);
        const stage = stageOf(plot);
        drawCrop(ctx, crop, stage, r.x + r.w / 2, r.y + r.h * 0.72, 46, state.time);
        if (stage === 3) {
          ctx.save();
          ctx.globalAlpha = 0.55 + 0.35 * Math.sin(state.time * 3);
          ctx.strokeStyle = PALETTE.gold;
          ctx.lineWidth = 3;
          rr(ctx, r.x + 2, r.y + 2, r.w - 4, r.h - 4, 9);
          ctx.stroke();
          ctx.restore();
          text(ctx, 'READY', r.x + r.w / 2, r.y + 18, 11, '#fff3b0', 800, 'center');
        }
      }
      if (state.hoverPlot === index) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 3;
        rr(ctx, r.x + 1, r.y + 1, r.w - 2, r.h - 2, 9);
        ctx.stroke();
      }
    }
  }
  // Hover tooltip: follows the cursor so it never hides the beds.
  if (state.hoverPlot >= 0 && state.cursor.inside) {
    const plot = state.plots[state.hoverPlot];
    let tip;
    if (plot.crop === null) tip = 'Empty bed — plant a seed here.';
    else {
      const crop = cropById(plot.crop);
      const stage = stageOf(plot);
      tip = stage === 3
        ? `${crop.name} is ripe! Click to harvest.`
        : `${crop.name} — ${['seed', 'sprout', 'growing', 'ripe'][stage]}, soil ${Math.round(plot.moisture)}% wet.`;
    }
    ctx.font = '600 13px system-ui, sans-serif';
    const tw = Math.min(ctx.measureText(tip).width + 20, 340);
    const tx = Math.min(Math.max(state.cursor.x + 16, 24), CANVAS_W - tw - 24);
    const ty = Math.min(Math.max(state.cursor.y + 18, 120), CANVAS_H - 40);
    rr(ctx, tx, ty, tw, 24, 7);
    ctx.fillStyle = 'rgba(58,42,24,0.92)';
    ctx.fill();
    text(ctx, tip, tx + 10, ty + 17, 13, '#fff8e7', 600);
  }
}

function drawShop(ctx, state) {
  panel(ctx, SHOP.x, SHOP.y, SHOP.w, SHOP.h);
  text(ctx, 'Seed shop — click a card to pick it, Buy to get more', SHOP.x + 16, SHOP.y + 22, 15, PALETTE.ink, 700);
  for (let i = 0; i < CROPS.length; i++) {
    const crop = CROPS[i];
    const card = seedCardRect(i);
    const owned = state.seeds[crop.id] || 0;
    const selected = state.selectedSeed === crop.id && state.tool === 'seed';
    rr(ctx, card.x, card.y, card.w, card.h, 10);
    ctx.fillStyle = owned > 0 ? '#ffffff' : '#f3ead6';
    ctx.fill();
    ctx.strokeStyle = selected ? PALETTE.gold : PALETTE.panelEdge;
    ctx.lineWidth = selected ? 3 : 2;
    ctx.stroke();
    drawCrop(ctx, crop, 3, card.x + 34, card.y + 52, 30, state.time);
    text(ctx, crop.name, card.x + 64, card.y + 24, 16, PALETTE.ink, 700);
    text(ctx, `${crop.cost} coins  →  sells ${crop.sell}`, card.x + 64, card.y + 43, 13, PALETTE.inkSoft, 600);
    text(ctx, `${crop.days} days · ${crop.seasons.join('/')}`, card.x + 64, card.y + 60, 12, PALETTE.inkSoft, 600);
    text(ctx, `×${owned}`, card.x + card.w - 16, card.y + 26, 20, owned > 0 ? PALETTE.ink : '#b09a78', 800, 'right');
    // Buy strip.
    rr(ctx, card.x, card.y + card.h - 24, card.w, 24, 8);
    ctx.fillStyle = state.coins >= crop.cost ? '#7cc24a' : '#cbbd9f';
    ctx.fill();
    text(ctx, `Buy 1 for ${crop.cost} coins  (keys 1–6 pick)`, card.x + card.w / 2, card.y + card.h - 7, 12, '#ffffff', 700, 'center');
  }
}

function drawBasket(ctx, state) {
  panel(ctx, BASKET.x, BASKET.y, BASKET.w, BASKET.h);
  text(ctx, 'Harvest basket', BASKET.x + 16, BASKET.y + 22, 15, PALETTE.ink, 700);
  const total = harvestTotal(state);
  if (total === 0) {
    text(ctx, 'Nothing harvested yet — ripe crops glow gold. Click one to pick it.', BASKET.x + 16, BASKET.y + 52, 14, PALETTE.inkSoft, 600);
  } else {
    let x = BASKET.x + 16;
    for (const crop of CROPS) {
      const n = state.harvest[crop.id] || 0;
      if (n === 0) continue;
      drawCrop(ctx, crop, 3, x + 14, BASKET.y + 58, 20, state.time);
      text(ctx, `×${n}`, x + 30, BASKET.y + 62, 15, PALETTE.ink, 700);
      x += 62;
    }
    text(ctx, `Worth ${harvestValue(state)} coins`, BASKET.x + BASKET.w - 160, BASKET.y + 62, 14, PALETTE.ink, 700, 'right');
  }
  const canSell = total > 0;
  rr(ctx, SELL_BUTTON.x, SELL_BUTTON.y, SELL_BUTTON.w, SELL_BUTTON.h, 9);
  ctx.fillStyle = canSell ? '#3e8f3a' : '#cbbd9f';
  ctx.fill();
  text(ctx, 'Sell (S)', SELL_BUTTON.x + SELL_BUTTON.w / 2, SELL_BUTTON.y + 29, 16, '#ffffff', 700, 'center');
}

function drawControls(ctx, state) {
  // Watering can tool.
  rr(ctx, BUTTONS.can.x, BUTTONS.can.y, BUTTONS.can.w, BUTTONS.can.h, 12);
  ctx.fillStyle = state.tool === 'can' ? '#d6ecff' : PALETTE.panel;
  ctx.fill();
  ctx.strokeStyle = state.tool === 'can' ? '#5aa9e6' : PALETTE.panelEdge;
  ctx.lineWidth = state.tool === 'can' ? 3 : 2;
  ctx.stroke();
  drawWateringCan(ctx, BUTTONS.can.x + 36, BUTTONS.can.y + 44, 36);
  text(ctx, 'Water can', BUTTONS.can.x + 84, BUTTONS.can.y + 40, 15, PALETTE.ink, 700);
  text(ctx, state.tool === 'can' ? 'in hand (W)' : 'press W', BUTTONS.can.x + 84, BUTTONS.can.y + 62, 12, PALETTE.inkSoft, 600);
  // Mute.
  rr(ctx, BUTTONS.mute.x, BUTTONS.mute.y, BUTTONS.mute.w, BUTTONS.mute.h, 12);
  ctx.fillStyle = PALETTE.panel;
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, state.muted ? 'Muted' : 'Sound', BUTTONS.mute.x + BUTTONS.mute.w / 2, BUTTONS.mute.y + 38, 14, PALETTE.ink, 700, 'center');
  text(ctx, '(M)', BUTTONS.mute.x + BUTTONS.mute.w / 2, BUTTONS.mute.y + 60, 12, PALETTE.inkSoft, 600, 'center');
  // End day.
  rr(ctx, BUTTONS.endDay.x, BUTTONS.endDay.y, BUTTONS.endDay.w, BUTTONS.endDay.h, 12);
  ctx.fillStyle = '#3e8f3a';
  ctx.fill();
  ctx.strokeStyle = '#2c6b29';
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, 'End Day  →', BUTTONS.endDay.x + BUTTONS.endDay.w / 2, BUTTONS.endDay.y + 40, 22, '#ffffff', 800, 'center');
  text(ctx, 'crops grow overnight  (N)', BUTTONS.endDay.x + BUTTONS.endDay.w / 2, BUTTONS.endDay.y + 64, 13, '#e3f2d8', 600, 'center');
}

function drawSeasonPanel(ctx, state) {
  const advice = seasonAdvice(state);
  panel(ctx, SEASON_PANEL.x, SEASON_PANEL.y, SEASON_PANEL.w, SEASON_PANEL.h);
  text(ctx, `${advice.season} — day ${advice.dayInSeason} of ${DAYS_PER_SEASON}`, SEASON_PANEL.x + 16, SEASON_PANEL.y + 24, 15, PALETTE.ink, 700);
  text(ctx, `Loves it here: ${advice.loved.join(', ')}`, SEASON_PANEL.x + 16, SEASON_PANEL.y + 48, 13, '#3e8f3a', 600);
  text(ctx, `Slow now: ${advice.slow.join(', ')}`, SEASON_PANEL.x + 16, SEASON_PANEL.y + 70, 13, PALETTE.inkSoft, 600);
}

function drawLog(ctx, state) {
  panel(ctx, LOG.x, LOG.y, LOG.w, LOG.h);
  text(ctx, 'Garden log', LOG.x + 16, LOG.y + 24, 15, PALETTE.ink, 700);
  state.log.forEach((line, i) => {
    text(ctx, `• ${line}`, LOG.x + 16, LOG.y + 48 + i * 22, 13, PALETTE.inkSoft, 500);
  });
}

function drawMessage(ctx, state) {
  rr(ctx, MESSAGE.x, MESSAGE.y, MESSAGE.w, MESSAGE.h, 9);
  ctx.fillStyle = '#3a2a18';
  ctx.fill();
  text(ctx, state.message, MESSAGE.x + 16, MESSAGE.y + 21, 14, '#fff8e7', 600);
}

function drawParticles(ctx, state) {
  for (const p of state.particles) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawCursorCan(ctx, state) {
  if (state.tool !== 'can' || !state.cursor.inside || state.scene !== 'play') return;
  const { x, y } = state.cursor;
  drawWateringCan(ctx, x, y - 6, 40, -0.3);
  // Falling droplets from the spout.
  const dropY = ((state.time * 90) % 26);
  for (let i = 0; i < 3; i++) {
    const dy = (dropY + i * 9) % 26;
    ctx.fillStyle = `rgba(90,169,230,${0.9 - dy / 30})`;
    ctx.beginPath();
    ctx.arc(x + 34, y + 8 + dy, 3, 0, Math.PI * 2);
    ctx.fill();
  }
}

// ---------------------------------------------------------------- overlays

function overlayShell(ctx, title, subtitle) {
  ctx.fillStyle = 'rgba(30,20,8,0.55)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  panel(ctx, 290, 130, 700, 520, 'rgba(255,248,231,0.98)');
  text(ctx, title, CANVAS_W / 2, 190, 40, PALETTE.ink, 800, 'center', 'Georgia, serif');
  text(ctx, subtitle, CANVAS_W / 2, 222, 16, PALETTE.inkSoft, 600, 'center');
}

function drawTitle(ctx, state) {
  overlayShell(ctx, 'Sunpatch Garden', 'A little garden, a whole season — 28 days to a 200-coin harvest.');
  const lines = titleLines();
  lines.forEach((line, i) => {
    text(ctx, `•  ${line}`, 340, 270 + i * 30, 15, PALETTE.ink, 500);
  });
  // A row of the crops, ripe and waiting.
  CROPS.forEach((crop, i) => {
    drawCrop(ctx, crop, 3, 350 + i * 100, 480, 40, state.time);
    text(ctx, crop.name, 350 + i * 100, 520, 13, PALETTE.inkSoft, 600, 'center');
  });
  text(ctx, 'Click anywhere to start planting', CANVAS_W / 2, 590, 18, '#3e8f3a', 700, 'center');
  text(ctx, 'Mouse to plant, water and harvest · Keys 1–6 pick seeds · W water can · N end day · S sell', CANVAS_W / 2, 622, 13, PALETTE.inkSoft, 600, 'center');
}

function drawSummary(ctx, state) {
  overlayShell(ctx, `Day ${state.day - 1} is done`, 'The garden slept, the crops grew.');
  const lines = summaryLines(state);
  lines.forEach((line, i) => {
    text(ctx, `•  ${line}`, 340, 270 + i * 30, 15, PALETTE.ink, 500);
  });
  text(ctx, 'Click anywhere to start the new day', CANVAS_W / 2, 590, 18, '#3e8f3a', 700, 'center');
}

function drawOver(ctx, state) {
  overlayShell(ctx, state.won ? 'Harvest Triumph!' : 'Season Over', state.won ? 'The Sunpatch garden paid off.' : 'The season ended before the goal.');
  const lines = endLines(state);
  lines.forEach((line, i) => {
    text(ctx, `•  ${line}`, 340, 270 + i * 30, 15, PALETTE.ink, 500);
  });
}

// ---------------------------------------------------------------- main draw

export function render(ctx, state) {
  // Sky and grass.
  const sky = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
  sky.addColorStop(0, PALETTE.skyTop);
  sky.addColorStop(0.55, PALETTE.skyBottom);
  sky.addColorStop(0.55, PALETTE.grass);
  sky.addColorStop(1, PALETTE.grassDark);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  drawHeader(ctx, state);
  drawCalendar(ctx, state);
  drawBoard(ctx, state);
  drawShop(ctx, state);
  drawBasket(ctx, state);
  drawControls(ctx, state);
  drawSeasonPanel(ctx, state);
  drawLog(ctx, state);
  drawMessage(ctx, state);
  drawParticles(ctx, state);
  drawCursorCan(ctx, state);

  if (state.scene === 'title') drawTitle(ctx, state);
  else if (state.scene === 'summary') drawSummary(ctx, state);
  else if (state.scene === 'over') drawOver(ctx, state);
}
