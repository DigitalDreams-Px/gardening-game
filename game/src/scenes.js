// Sunpatch Garden — scenes.js
// Staged garden states for screenshots, picked with ?scene= in the URL.
// Each one is a real game state rendered by the game's own code: the
// cover shows crops at every stage with the watering can in hand, the
// mid-game scene shows a busy watered garden, and the harvest scene shows
// a ripe garden with a full basket. Loading without ?scene= starts a
// fresh Day 1 garden, so these presets never touch normal play.

import { CROP_BY_ID } from './config.js';

// Plant a crop on a plot at a chosen growth, optionally watered.
function setPlot(state, col, row, cropId, growth, watered) {
  const plot = state.plots[row * 6 + col];
  plot.crop = cropId;
  plot.growth = growth;
  plot.watered = watered;
  plot.ripeNights = 0;
  plot.withered = false;
}

const SCENES = {
  // Cover: every growth stage visible, can in hand, Day 6 of Spring.
  cover(state) {
    state.day = 6;
    state.weather = 'sunny';
    state.coins = 86;
    state.earned = 46;
    state.harvested = 5;
    state.tool = 'water';
    state.cursor = { col: 2, row: 1 };
    state.seeds = { tomato: 3, carrot: 2, pumpkin: 1, sunflower: 2 };
    state.harvest = { tomato: 2, carrot: 2, pumpkin: 0, sunflower: 1 };
    setPlot(state, 0, 0, 'tomato', 0, false); // seed
    setPlot(state, 1, 0, 'carrot', 1, true); // sprout, watered
    setPlot(state, 2, 0, 'tomato', 2, true); // growing
    setPlot(state, 3, 0, 'tomato', 3, true); // ripe
    setPlot(state, 4, 0, 'carrot', 2, false); // growing
    setPlot(state, 5, 0, 'sunflower', 0, true); // seed, watered
    setPlot(state, 0, 1, 'carrot', 3, false); // ripe
    setPlot(state, 1, 1, 'pumpkin', 2, true); // growing
    setPlot(state, 2, 1, 'sunflower', 3, true); // ripe
    setPlot(state, 3, 1, 'tomato', 1, true); // sprout
    setPlot(state, 4, 1, 'pumpkin', 1, false); // sprout
    setPlot(state, 5, 1, 'carrot', 0, false); // seed
    setPlot(state, 0, 2, 'sunflower', 2, true);
    setPlot(state, 1, 2, 'tomato', 3, false);
    setPlot(state, 3, 2, 'pumpkin', 4, true);
    setPlot(state, 4, 2, 'carrot', 3, true);
    setPlot(state, 0, 3, 'pumpkin', 0, false);
    setPlot(state, 2, 3, 'sunflower', 1, true);
    setPlot(state, 5, 3, 'tomato', 2, false);
    state.message = 'Day 6 — Spring. The beds are filling in! Water the thirsty plots.';
  },

  // Mid-game: a busy watered garden in Summer, basket tool ready.
  mid(state) {
    state.day = 12;
    state.weather = 'rainy';
    state.coins = 142;
    state.earned = 128;
    state.harvested = 14;
    state.tool = 'water';
    state.cursor = { col: 3, row: 2 };
    state.seeds = { tomato: 4, carrot: 1, pumpkin: 2, sunflower: 3 };
    state.harvest = { tomato: 6, carrot: 4, pumpkin: 1, sunflower: 3 };
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 6; col++) {
        const ids = ['tomato', 'carrot', 'sunflower', 'pumpkin'];
        const crop = CROP_BY_ID[ids[(row + col) % 4]];
        setPlot(state, col, row, crop.id, (row * 2 + col) % (crop.growDays + 1), (col + row) % 2 === 0);
      }
    }
    setPlot(state, 5, 3, 'pumpkin', 5, true);
    setPlot(state, 4, 3, 'tomato', 3, true);
    state.message = 'Day 12 — Summer. Rain is watering the beds for free today!';
  },

  // Harvest day: ripe crops everywhere, a full basket, Autumn.
  harvest(state) {
    state.day = 20;
    state.weather = 'sunny';
    state.coins = 214;
    state.earned = 208;
    state.harvested = 26;
    state.tool = 'harvest';
    state.cursor = { col: 4, row: 0 };
    state.seeds = { tomato: 1, carrot: 3, pumpkin: 0, sunflower: 1 };
    state.harvest = { tomato: 9, carrot: 7, pumpkin: 4, sunflower: 6 };
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 6; col++) {
        const ids = ['pumpkin', 'tomato', 'sunflower', 'carrot'];
        const crop = CROP_BY_ID[ids[(col + row * 2) % 4]];
        setPlot(state, col, row, crop.id, crop.growDays, false);
      }
    }
    setPlot(state, 1, 1, 'carrot', 1, true);
    setPlot(state, 3, 2, 'tomato', 0, false);
    state.message = 'Day 20 — Autumn. So much ripe! Harvest before it withers.';
  },
};

/** Apply a scene preset by name; returns true when one was applied. */
export function applyScene(state, name) {
  const scene = SCENES[name];
  if (!scene) return false;
  scene(state);
  // Keep the stats line honest: count the watered plots the scene staged.
  state.wateredCount = state.plots.filter((p) => p.watered).length;
  return true;
}

export function sceneNames() {
  return Object.keys(SCENES);
}
