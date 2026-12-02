// Sunpatch Garden — scenes.js
// Staged garden states for screenshots, picked with ?scene= in the URL.
// Each one is a real game state rendered by the game's own code: the
// cover shows crops at every stage with the watering can in hand, the
// mid-game scene shows a busy watered garden, and the harvest scene shows
// a ripe garden with a full basket. Loading without ?scene= starts a
// fresh Day 1 garden, so these presets never touch normal play.

import { CROP_BY_ID } from './config.js';

// Sow a crop on a bed at a chosen age, optionally watered, sown in the
// given season (which decides its favourite-season speed bonus).
function setBed(state, col, row, cropId, age, wet, sown) {
  const bed = state.beds[row * 6 + col];
  bed.crop = CROP_BY_ID[cropId];
  bed.age = age;
  bed.wet = wet;
  bed.ripeFor = 0;
  bed.dead = false;
  bed.sown = sown;
}

const SCENES = {
  // Cover: every growth stage visible, can in hand, Day 6 of Spring.
  cover(state) {
    state.day = 6;
    state.weather = 'sunny';
    state.coins = 86;
    state.earned = 46;
    state.picked = 5;
    state.tool = 'water';
    state.cursor = { col: 2, row: 1 };
    state.seeds = { tomato: 3, carrot: 2, pumpkin: 1, sunflower: 2 };
    state.basket = { tomato: 2, carrot: 2, pumpkin: 0, sunflower: 1 };
    setBed(state, 0, 0, 'tomato', 0, false, 'Spring'); // seed
    setBed(state, 1, 0, 'carrot', 1, true, 'Summer'); // sprout, watered
    setBed(state, 2, 0, 'tomato', 2, true, 'Spring'); // growing
    setBed(state, 3, 0, 'tomato', 3, true, 'Spring'); // ripe
    setBed(state, 4, 0, 'sunflower', 3, false, 'Spring'); // growing
    setBed(state, 5, 0, 'sunflower', 0, true, 'Summer'); // seed, watered
    setBed(state, 0, 1, 'carrot', 1, false, 'Spring'); // ripe
    setBed(state, 1, 1, 'pumpkin', 4, true, 'Spring'); // growing
    setBed(state, 2, 1, 'sunflower', 3, true, 'Summer'); // ripe
    setBed(state, 3, 1, 'tomato', 1, true, 'Spring'); // sprout
    setBed(state, 4, 1, 'pumpkin', 1, false, 'Spring'); // sprout
    setBed(state, 5, 1, 'carrot', 0, false, 'Summer'); // seed
    setBed(state, 0, 2, 'sunflower', 2, true, 'Summer'); // growing
    setBed(state, 1, 2, 'tomato', 2, false, 'Summer'); // ripe
    setBed(state, 3, 2, 'pumpkin', 4, true, 'Autumn'); // ripe
    setBed(state, 4, 2, 'carrot', 2, true, 'Summer'); // ripe
    setBed(state, 0, 3, 'pumpkin', 0, false, 'Autumn'); // seed
    setBed(state, 2, 3, 'sunflower', 1, true, 'Spring'); // sprout
    setBed(state, 5, 3, 'tomato', 2, false, 'Spring'); // growing
    state.message = 'Day 6 — Spring. The beds are filling in! Water the thirsty plots.';
  },

  // Mid-game: a busy watered garden in Summer, rain doing the watering.
  mid(state) {
    state.day = 12;
    state.weather = 'rainy';
    state.coins = 142;
    state.earned = 128;
    state.picked = 14;
    state.tool = 'water';
    state.cursor = { col: 3, row: 2 };
    state.seeds = { tomato: 4, carrot: 1, pumpkin: 2, sunflower: 3 };
    state.basket = { tomato: 6, carrot: 4, pumpkin: 1, sunflower: 3 };
    const ids = ['tomato', 'carrot', 'sunflower', 'pumpkin'];
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 6; col++) {
        const crop = CROP_BY_ID[ids[(row + col) % 4]];
        const need = Math.max(1, crop.nights - 1); // sown in Summer
        setBed(state, col, row, crop.id, (row * 2 + col) % (need + 1), (col + row) % 2 === 0, 'Summer');
      }
    }
    setBed(state, 5, 3, 'pumpkin', 4, true, 'Autumn'); // ripe pumpkin
    setBed(state, 4, 3, 'tomato', 2, true, 'Summer'); // ripe tomato
    state.message = 'Day 12 — Summer. Rain is watering the beds for free today!';
  },

  // Harvest day: ripe crops everywhere, a full basket, Autumn.
  harvest(state) {
    state.day = 20;
    state.weather = 'sunny';
    state.coins = 214;
    state.earned = 208;
    state.picked = 26;
    state.tool = 'harvest';
    state.cursor = { col: 4, row: 0 };
    state.seeds = { tomato: 1, carrot: 3, pumpkin: 0, sunflower: 1 };
    state.basket = { tomato: 9, carrot: 7, pumpkin: 4, sunflower: 6 };
    const ids = ['pumpkin', 'tomato', 'sunflower', 'carrot'];
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 6; col++) {
        const crop = CROP_BY_ID[ids[(col + row * 2) % 4]];
        const need = Math.max(1, crop.nights - 1); // sown in its favourite season
        setBed(state, col, row, crop.id, need, false, crop.loves);
      }
    }
    setBed(state, 1, 1, 'carrot', 1, true, 'Summer'); // one sprout still growing
    setBed(state, 3, 2, 'tomato', 0, false, 'Autumn'); // one fresh seed
    state.message = 'Day 20 — Autumn. So much ripe! Harvest before it withers.';
  },
};

/** Apply a scene preset by name; returns true when one was applied. */
export function applyScene(state, name) {
  const scene = SCENES[name];
  if (!scene) return false;
  scene(state);
  return true;
}

export function sceneNames() {
  return Object.keys(SCENES);
}
