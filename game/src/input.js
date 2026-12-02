// Sunpatch Garden — input: mouse and keyboard, turned into game actions.
// Hit-testing uses the same layout rectangles the renderer draws.

import {
  BOARD, BUTTONS, CROPS, SELL_BUTTON, plotRect, seedCardRect,
} from './config.js';
import { createState } from './state.js';
import {
  buySeed, endDay, goalReached, harvestPlot, plantSeed, sellHarvest,
  waterPlot,
} from './logic.js';
import { sounds } from './audio.js';

function inside(x, y, r) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

function plotAt(x, y) {
  for (let row = 0; row < BOARD.rows; row++) {
    for (let col = 0; col < BOARD.cols; col++) {
      if (inside(x, y, plotRect(col, row))) return row * BOARD.cols + col;
    }
  }
  return -1;
}

function seedCardAt(x, y) {
  for (let i = 0; i < CROPS.length; i++) {
    if (inside(x, y, seedCardRect(i))) return i;
  }
  return -1;
}

// The buy strip is the bottom band of a seed card.
function onBuyStrip(x, y, card) {
  return y >= card.y + card.h - 24;
}

export function attachInput(canvas, state) {
  const toGame = (event) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * (canvas.width / rect.width),
      y: (event.clientY - rect.top) * (canvas.height / rect.height),
    };
  };

  canvas.addEventListener('pointermove', (event) => {
    const p = toGame(event);
    state.cursor = { x: p.x, y: p.y, inside: true };
    state.hoverPlot = state.scene === 'play' ? plotAt(p.x, p.y) : -1;
  });
  canvas.addEventListener('pointerleave', () => {
    state.cursor.inside = false;
    state.hoverPlot = -1;
  });

  canvas.addEventListener('pointerdown', (event) => {
    sounds.unlock();
    const p = toGame(event);
    if (state.scene === 'title') {
      startGame(state);
      sounds.day(state.muted);
      return;
    }
    if (state.scene === 'summary') {
      closeSummary(state);
      return;
    }
    if (state.scene === 'over') {
      restart(state);
      sounds.day(state.muted);
      return;
    }
    handlePlayClick(state, p);
  });

  window.addEventListener('keydown', (event) => {
    if (state.scene !== 'play') {
      if ((event.key === 'Enter' || event.key === ' ') && state.scene !== 'title') {
        event.preventDefault();
        if (state.scene === 'summary') closeSummary(state);
        else if (state.scene === 'over') restart(state);
      }
      return;
    }
    const key = event.key.toLowerCase();
    if (key >= '1' && key <= '6') {
      const crop = CROPS[Number(key) - 1];
      if (crop && (state.seeds[crop.id] || 0) > 0) {
        state.selectedSeed = crop.id;
        state.tool = 'seed';
        state.message = `${crop.name} seeds selected. Click an empty bed to plant.`;
        sounds.click(state.muted);
      }
    } else if (key === 'w' || key === 'c') {
      state.tool = state.tool === 'can' ? 'seed' : 'can';
      state.message = state.tool === 'can'
        ? 'Watering can in hand. Click a planted bed to water it.'
        : 'Seed hand ready. Pick a seed, then click an empty bed.';
      sounds.click(state.muted);
    } else if (key === 's') {
      state.message = sellHarvest(state);
      sounds.coin(state.muted);
    } else if (key === 'n' || key === ' ') {
      event.preventDefault();
      finishDay(state);
    } else if (key === 'm') {
      state.muted = !state.muted;
      state.message = state.muted ? 'Sound off.' : 'Sound on.';
    }
  });
}

function handlePlayClick(state, p) {
  // Seed shop: buy strip buys, the rest of the card selects.
  const cardIndex = seedCardAt(p.x, p.y);
  if (cardIndex >= 0) {
    const crop = CROPS[cardIndex];
    const card = seedCardRect(cardIndex);
    if (onBuyStrip(p.x, p.y, card)) {
      const before = state.coins;
      state.message = buySeed(state, crop.id);
      if (state.coins < before) sounds.buy(state.muted);
      else sounds.error(state.muted);
    } else if ((state.seeds[crop.id] || 0) > 0) {
      state.selectedSeed = crop.id;
      state.tool = 'seed';
      state.message = `${crop.name} seeds selected. Click an empty bed to plant.`;
      sounds.click(state.muted);
    } else {
      state.message = `No ${crop.name} seeds — use the Buy strip on its card.`;
      sounds.error(state.muted);
    }
    return;
  }

  // Basket: sell the harvest.
  if (inside(p.x, p.y, SELL_BUTTON)) {
    state.message = sellHarvest(state);
    sounds.coin(state.muted);
    return;
  }

  // Controls: watering can, mute, end day.
  if (inside(p.x, p.y, BUTTONS.can)) {
    state.tool = state.tool === 'can' ? 'seed' : 'can';
    state.message = state.tool === 'can'
      ? 'Watering can in hand. Click a planted bed to water it.'
      : 'Seed hand ready. Pick a seed, then click an empty bed.';
    sounds.click(state.muted);
    return;
  }
  if (inside(p.x, p.y, BUTTONS.mute)) {
    state.muted = !state.muted;
    state.message = state.muted ? 'Sound off.' : 'Sound on.';
    sounds.click(state.muted);
    return;
  }
  if (inside(p.x, p.y, BUTTONS.endDay)) {
    finishDay(state);
    return;
  }

  // The beds themselves.
  const plotIndex = plotAt(p.x, p.y);
  if (plotIndex >= 0) {
    const plot = state.plots[plotIndex];
    if (plot.crop !== null && plot.growth >= 1) {
      state.message = harvestPlot(state, plotIndex) || '';
      sounds.harvest(state.muted);
      return;
    }
    if (state.tool === 'can') {
      const before = plot.moisture;
      state.message = waterPlot(state, plotIndex);
      if (plot.moisture > before) sounds.water(state.muted);
      else sounds.error(state.muted);
      return;
    }
    const before = state.seeds[state.selectedSeed] || 0;
    state.message = plantSeed(state, plotIndex);
    if ((state.seeds[state.selectedSeed] || 0) < before) sounds.plant(state.muted);
    else sounds.error(state.muted);
    return;
  }

  // Clicks elsewhere do nothing.
}

function finishDay(state) {
  const summary = endDay(state);
  sounds.day(state.muted);
  if (goalReached(state)) {
    state.won = true;
    state.scene = 'over';
    sounds.win(state.muted);
    return;
  }
  if (summary.lastDay) {
    state.won = false;
    state.scene = 'over';
    sounds.lose(state.muted);
    return;
  }
  state.scene = 'summary';
}

function closeSummary(state) {
  state.scene = 'play';
  sounds.click(state.muted);
}

function startGame(state) {
  const fresh = createState();
  Object.assign(state, fresh, { scene: 'play' });
}

function restart(state) {
  const fresh = createState();
  Object.assign(state, fresh, { scene: 'play' });
}
