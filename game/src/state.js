// Sunpatch Garden — state.js
// The whole game state in one plain object, and the small helpers that
// read it: which season and day it is, what a plot holds, and how the
// seed and harvest inventories add up. Logic lives in logic.js; this file
// only shapes the data.

import {
  COLS,
  ROWS,
  PLOT_COUNT,
  DAYS_PER_SEASON,
  SEASONS,
  TOTAL_DAYS,
  CROPS,
  START_COINS,
} from './config.js';

// A plot is { crop: cropId | null, growth: nights of watered growth,
// watered: bool, ripeNights: nights spent ripe, withered: bool }.
function emptyPlot() {
  return { crop: null, growth: 0, watered: false, ripeNights: 0, withered: false };
}

export function newGame() {
  const plots = [];
  for (let i = 0; i < PLOT_COUNT; i++) plots.push(emptyPlot());
  const seeds = {};
  const harvest = {};
  for (const c of CROPS) {
    seeds[c.id] = 2;
    harvest[c.id] = 0;
  }
  return {
    day: 1, // 1-based day of the year
    coins: START_COINS,
    earned: 0, // coins earned from harvests across the whole year
    harvested: 0, // total crops harvested
    planted: 0,
    wateredCount: 0,
    weather: 'sunny',
    plots,
    seeds,
    harvest,
    tool: 'plant',
    selectedCrop: 'tomato',
    cursor: { col: 0, row: 0 }, // keyboard cursor over the beds
    message: 'Welcome to Sunpatch Garden! Plant a seed, water it, and harvest when ripe.',
    over: false,
    won: false,
    muted: false,
  };
}

// --- Calendar helpers ---

export function seasonOf(day) {
  return SEASONS[Math.floor((day - 1) / DAYS_PER_SEASON) % SEASONS.length];
}

export function dayInSeason(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}

export function isLastDay(state) {
  return state.day >= TOTAL_DAYS;
}

export function daysLeft(state) {
  return TOTAL_DAYS - state.day;
}

// --- Plot helpers ---

export function plotAt(state, col, row) {
  if (col < 0 || col >= COLS || row < 0 || row >= ROWS) return null;
  return state.plots[row * COLS + col];
}

export function plotIndex(col, row) {
  return row * COLS + col;
}

// Growth stage of a planted plot: 0 seed, 1 sprout, 2 growing, 3 ripe.
// A crop needs `growDays` watered nights; each stage is a third of that.
export function stageOf(plot, crop) {
  if (!plot.crop || plot.withered) return 0;
  if (plot.growth >= crop.growDays) return 3;
  const per = Math.max(1, crop.growDays / 3);
  return Math.min(2, Math.floor(plot.growth / per));
}

export function isRipe(plot, crop) {
  return !!plot.crop && !plot.withered && plot.growth >= crop.growDays;
}

// --- Inventory helpers ---

export function totalSeeds(state) {
  return Object.values(state.seeds).reduce((a, b) => a + b, 0);
}

export function totalHarvest(state) {
  return Object.values(state.harvest).reduce((a, b) => a + b, 0);
}

export function plantedCount(state) {
  return state.plots.filter((p) => p.crop && !p.withered).length;
}

export function ripeCount(state) {
  return state.plots.filter((p) => {
    if (!p.crop || p.withered) return false;
    const crop = CROPS.find((c) => c.id === p.crop);
    return crop && p.growth >= crop.growDays;
  }).length;
}
