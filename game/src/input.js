// Sunpatch Garden — input.js
// Mouse and keyboard for the garden. Clicking a bed uses the tool in
// hand; the arrow keys (or WASD) move the cursor and Enter uses the tool
// there. Number keys switch tools and pick seeds, Q/E cycle crops, N ends
// the day, M mutes, and R restarts after the year ends.
//
// Every action flows through one callback, `act`, which main.js supplies:
// it plays the sound the rule returned and redraws the panels. Input
// itself never touches the canvas or the DOM panels.

import { BED_COLS, BED_ROWS, CROPS, TOOLS } from './config.js';
import { plotFromPoint } from './render.js';
import { buySeed, cycleCrop, endDay, useTool } from './logic.js';
import { toggleMute, unlockAudio } from './audio.js';

function canvasPoint(canvas, ev) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((ev.clientX - rect.left) / rect.width) * canvas.width,
    y: ((ev.clientY - rect.top) / rect.height) * canvas.height,
  };
}

/** Wire mouse clicks and hovers on the canvas. */
export function bindCanvas(canvas, state, act) {
  canvas.addEventListener('pointermove', (ev) => {
    const p = canvasPoint(canvas, ev);
    const hit = plotFromPoint(p.x, p.y);
    if (hit) state.cursor = { col: hit.col, row: hit.row };
    act(null);
  });
  canvas.addEventListener('pointerdown', (ev) => {
    unlockAudio();
    const p = canvasPoint(canvas, ev);
    const hit = plotFromPoint(p.x, p.y);
    if (!hit) return;
    state.cursor = { col: hit.col, row: hit.row };
    if (state.over) return;
    act(useTool(state, hit.col, hit.row));
  });
}

/** Wire the keyboard. */
export function bindKeys(state, act, restart) {
  window.addEventListener('keydown', (ev) => {
    unlockAudio();
    const k = ev.key.toLowerCase();
    const cur = state.cursor;
    let result = null;
    if (k === 'arrowleft' || k === 'a') {
      cur.col = (cur.col + BED_COLS - 1) % BED_COLS;
      ev.preventDefault();
    } else if (k === 'arrowright' || k === 'd') {
      cur.col = (cur.col + 1) % BED_COLS;
      ev.preventDefault();
    } else if (k === 'arrowup' || k === 'w') {
      cur.row = (cur.row + BED_ROWS - 1) % BED_ROWS;
      ev.preventDefault();
    } else if (k === 'arrowdown' || k === 's') {
      cur.row = (cur.row + 1) % BED_ROWS;
      ev.preventDefault();
    } else if (k === 'enter' || k === ' ') {
      if (!state.over) result = useTool(state, cur.col, cur.row);
      ev.preventDefault();
    } else if (k === '1' || k === '2' || k === '3') {
      const tool = TOOLS[Number(k) - 1];
      state.tool = tool.id;
      state.message = `${tool.name} in hand — ${tool.hint.toLowerCase()}.`;
    } else if (k >= '4' && k <= '7') {
      const crop = CROPS[Number(k) - 4];
      if (crop) {
        state.seedChoice = crop.id;
        state.tool = 'plant';
        state.message = `${crop.name} selected: ${crop.nights} nights, ${crop.pay} coins, loves ${crop.loves}.`;
      }
    } else if (k === 'q') {
      result = cycleCrop(state, -1);
    } else if (k === 'e') {
      result = cycleCrop(state, 1);
    } else if (k === 'n') {
      if (!state.over) result = endDay(state);
    } else if (k === 'm') {
      state.muted = toggleMute();
      state.message = state.muted ? 'Sound off.' : 'Sound on.';
    } else if (k === 'r') {
      if (state.over) restart();
      return;
    } else {
      return;
    }
    act(result);
  });
}

/** Wire the sidebar buttons: tool belt, seed rows and the End Day button. */
export function bindPanels(state, act, restart) {
  document.querySelectorAll('[data-tool]').forEach((btn) => {
    btn.addEventListener('click', () => {
      unlockAudio();
      state.tool = btn.dataset.tool;
      const tool = TOOLS.find((t) => t.id === state.tool);
      state.message = `${tool.name} in hand — ${tool.hint.toLowerCase()}.`;
      act(null);
    });
  });
  document.querySelectorAll('[data-crop]').forEach((row) => {
    row.addEventListener('click', (ev) => {
      unlockAudio();
      const cropId = row.dataset.crop;
      if (ev.target.closest('[data-buy]')) {
        act(buySeed(state, cropId));
        return;
      }
      state.seedChoice = cropId;
      state.tool = 'plant';
      const crop = CROPS.find((c) => c.id === cropId);
      state.message = `${crop.name} selected: ${crop.nights} nights, ${crop.pay} coins, loves ${crop.loves}.`;
      act(null);
    });
  });
  const endBtn = document.getElementById('end-day');
  if (endBtn) {
    endBtn.addEventListener('click', () => {
      unlockAudio();
      if (!state.over) act(endDay(state));
    });
  }
  const muteBtn = document.getElementById('mute');
  if (muteBtn) {
    muteBtn.addEventListener('click', () => {
      state.muted = toggleMute();
      state.message = state.muted ? 'Sound off.' : 'Sound on.';
      act(null);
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
