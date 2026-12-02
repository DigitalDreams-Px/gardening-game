// Sunpatch Garden — input.js
// Mouse and keyboard for the garden. Clicking a plot uses the tool in
// hand; the arrow keys (or WASD) move the yellow cursor and Enter uses
// the tool there. Number keys switch tools and pick seeds, N ends the
// day, M mutes, and R restarts after the year ends.

import { COLS, ROWS, CROPS, TOOLS } from './config.js';
import { plotAtPoint } from './render.js';
import { plantSeed, waterPlot, harvestPlot, buySeed, endDay, nextCrop } from './logic.js';
import { toggleMute, unlockAudio } from './audio.js';

// Use the tool in hand on the plot at (col, row).
export function useToolOn(state, col, row) {
  const plot = state.plots[row * COLS + col];
  if (state.tool === 'plant') return plantSeed(state, plot);
  if (state.tool === 'water') return waterPlot(state, plot);
  return harvestPlot(state, plot);
}

// Wire mouse clicks on the canvas. `redraw` is called after every action
// so the garden, the sidebar and the log update together.
export function bindCanvas(canvas, state, redraw) {
  let pourUntil = 0;
  canvas.addEventListener('pointermove', (ev) => {
    const rect = canvas.getBoundingClientRect();
    const x = ((ev.clientX - rect.left) / rect.width) * canvas.width;
    const y = ((ev.clientY - rect.top) / rect.height) * canvas.height;
    const hit = plotAtPoint(state, x, y);
    state.hover = hit;
    if (hit) state.cursor = { col: hit.col, row: hit.row };
    redraw();
  });
  canvas.addEventListener('pointerleave', () => {
    state.hover = null;
    redraw();
  });
  canvas.addEventListener('pointerdown', (ev) => {
    unlockAudio();
    const rect = canvas.getBoundingClientRect();
    const x = ((ev.clientX - rect.left) / rect.width) * canvas.width;
    const y = ((ev.clientY - rect.top) / rect.height) * canvas.height;
    const hit = plotAtPoint(state, x, y);
    if (!hit) return;
    state.cursor = { col: hit.col, row: hit.row };
    if (state.tool === 'water') pourUntil = performance.now() + 450;
    useToolOn(state, hit.col, hit.row);
    redraw();
  });
  // The render loop reads this to animate droplets after watering.
  return { pouring: () => performance.now() < pourUntil };
}

// Wire the keyboard. Returns nothing; every key updates state then redraws.
export function bindKeys(state, redraw, restart) {
  window.addEventListener('keydown', (ev) => {
    unlockAudio();
    const k = ev.key.toLowerCase();
    const cur = state.cursor;
    if (k === 'arrowleft' || k === 'a') {
      cur.col = (cur.col + COLS - 1) % COLS;
      ev.preventDefault();
    } else if (k === 'arrowright' || k === 'd') {
      cur.col = (cur.col + 1) % COLS;
      ev.preventDefault();
    } else if (k === 'arrowup' || k === 'w') {
      cur.row = (cur.row + ROWS - 1) % ROWS;
      ev.preventDefault();
    } else if (k === 'arrowdown' || k === 's') {
      cur.row = (cur.row + 1) % ROWS;
      ev.preventDefault();
    } else if (k === 'enter' || k === ' ') {
      if (!state.over) useToolOn(state, cur.col, cur.row);
      ev.preventDefault();
    } else if (k === '1' || k === '2' || k === '3') {
      const tool = TOOLS[Number(k) - 1];
      state.tool = tool.id;
      state.message = `${tool.name} in hand — ${tool.hint.toLowerCase()}.`;
    } else if (k >= '4' && k <= '7') {
      const crop = CROPS[Number(k) - 4];
      if (crop) {
        state.selectedCrop = crop.id;
        state.tool = 'plant';
        state.message = `${crop.name} selected: ${crop.growDays} nights, ${crop.yield} coins, loves ${crop.favourite}.`;
      }
    } else if (k === 'q') {
      nextCrop(state, -1);
    } else if (k === 'e') {
      nextCrop(state, 1);
    } else if (k === 'n') {
      if (!state.over) endDay(state);
    } else if (k === 'm') {
      state.muted = toggleMute();
      state.message = state.muted ? 'Sound off.' : 'Sound on.';
    } else if (k === 'r') {
      if (state.over) restart();
    } else {
      return;
    }
    redraw();
  });
}

// Wire the sidebar buttons: tool belt, seed rows (click to select, the
// Buy button to buy one), and the End Day button.
export function bindSidebar(state, redraw) {
  document.querySelectorAll('[data-tool]').forEach((btn) => {
    btn.addEventListener('click', () => {
      unlockAudio();
      state.tool = btn.dataset.tool;
      const tool = TOOLS.find((t) => t.id === state.tool);
      state.message = `${tool.name} in hand — ${tool.hint.toLowerCase()}.`;
      redraw();
    });
  });
  document.querySelectorAll('[data-crop]').forEach((row) => {
    row.addEventListener('click', (ev) => {
      unlockAudio();
      const cropId = row.dataset.crop;
      if (ev.target.closest('[data-buy]')) {
        buySeed(state, cropId);
      } else {
        state.selectedCrop = cropId;
        state.tool = 'plant';
        const crop = CROPS.find((c) => c.id === cropId);
        state.message = `${crop.name} selected: ${crop.growDays} nights, ${crop.yield} coins, loves ${crop.favourite}.`;
      }
      redraw();
    });
  });
  const endBtn = document.getElementById('end-day');
  if (endBtn) {
    endBtn.addEventListener('click', () => {
      unlockAudio();
      if (!state.over) endDay(state);
      redraw();
    });
  }
  const muteBtn = document.getElementById('mute');
  if (muteBtn) {
    muteBtn.addEventListener('click', () => {
      state.muted = toggleMute();
      state.message = state.muted ? 'Sound off.' : 'Sound on.';
      redraw();
    });
  }
  const againBtn = document.getElementById('play-again');
  if (againBtn) {
    againBtn.addEventListener('click', () => {
      unlockAudio();
      restart();
    });
  }
}
