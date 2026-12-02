// Sunpatch Garden — state.js
// The game state and the small helpers that read it: the calendar, the
// beds and the counts the panels show. This file holds no rules about
// what the player may do — those live in logic.js — it only describes
// what a garden is and how to ask questions about it.

import {
  BED_COLS,
  BED_COUNT,
  SEASON_DAYS,
  SEASON_NAMES,
  START_COINS,
  START_SEEDS,
  YEAR_DAYS,
} from './config.js';

/** A fresh garden on the morning of Day 1. */
export function newGarden() {
  return {
    day: 1,
    weather: 'sunny',
    coins: START_COINS,
    earned: 0,
    picked: 0,
    tool: 'plant',
    seedChoice: 'carrot',
    cursor: { col: 0, row: 0 },
    seeds: { ...START_SEEDS },
    basket: { carrot: 0, tomato: 0, sunflower: 0, pumpkin: 0 },
    beds: Array.from({ length: BED_COUNT }, () => emptyBed()),
    message: 'Welcome to Sunpatch Garden! Sow some seeds, water them, and earn 250 coins before the year ends.',
    muted: false,
    over: false,
    won: false,
  };
}

/** One empty bed: nothing sown, dry, no nights ripe, not withered. */
export function emptyBed() {
  return { crop: null, age: 0, wet: false, ripeFor: 0, dead: false, sown: null };
}

/** Which season a day number falls in (0 Spring … 3 Winter). */
export function seasonIndex(day) {
  return Math.min(SEASON_NAMES.length - 1, Math.floor((day - 1) / SEASON_DAYS));
}

/** The season name for a day number. */
export function seasonOf(day) {
  return SEASON_NAMES[seasonIndex(day)];
}

/** Day within its season, 1-based. */
export function dayInSeason(day) {
  return ((day - 1) % SEASON_DAYS) + 1;
}

/** How many days are left after today, counting today. */
export function daysLeft(state) {
  return YEAR_DAYS - state.day + 1;
}

/** The bed at a grid position, or null outside the garden. */
export function bedAt(state, col, row) {
  if (col < 0 || col >= BED_COLS || row < 0 || row >= state.beds.length / BED_COLS) return null;
  return state.beds[row * BED_COLS + col];
}

/** How many beds hold a living crop right now. */
export function plantedCount(state) {
  return state.beds.filter((b) => b.crop && !b.dead).length;
}

/** How many beds are watered right now. */
export function wateredCount(state) {
  return state.beds.filter((b) => b.wet).length;
}

/** How many beds hold a ripe crop waiting to be picked. */
export function ripeCount(state) {
  return state.beds.filter((b) => b.crop && !b.dead && stageOf(b) === 3).length;
}

/** How many beds hold a withered crop. */
export function witheredCount(state) {
  return state.beds.filter((b) => b.dead).length;
}

/**
 * The growth stage of a bed: 0 seed, 1 sprout, 2 growing, 3 ripe.
 * A crop sown in its favourite season ripens one night sooner.
 */
export function stageOf(bed) {
  if (!bed.crop) return 0;
  const need = Math.max(1, bed.crop.nights - (bed.sown === bed.crop.loves ? 1 : 0));
  if (bed.age >= need) return 3;
  if (bed.age >= Math.ceil(need * 0.66)) return 2;
  if (bed.age >= 1) return 1;
  return 0;
}

/** The stage name for a bed, or 'Withered' / 'Empty'. */
export function stageName(bed) {
  if (bed.dead) return 'Withered';
  if (!bed.crop) return 'Empty';
  return ['Seed', 'Sprout', 'Growing', 'Ripe'][stageOf(bed)];
}

/** Coins a bed pays when harvested, favourite-season bonus included. */
export function payoutOf(bed) {
  if (!bed.crop) return 0;
  return bed.crop.pay + (bed.sown === bed.crop.loves ? bed.crop.bonus : 0);
}

/** Total seeds in the pouch. */
export function seedTotal(state) {
  return Object.values(state.seeds).reduce((a, b) => a + b, 0);
}

/** Total crops in the harvest basket. */
export function basketTotal(state) {
  return Object.values(state.basket).reduce((a, b) => a + b, 0);
}
