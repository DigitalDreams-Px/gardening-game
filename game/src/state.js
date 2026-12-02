// Sunpatch Garden — state: everything the game remembers, and nothing else.
// A plot holds one crop (or nothing), how far along it is, and how wet its soil is.

import { BOARD, CROPS } from './config.js';

export function emptyPlot() {
  return { crop: null, growth: 0, moisture: 0 };
}

export function createState() {
  const plots = [];
  for (let i = 0; i < BOARD.cols * BOARD.rows; i++) plots.push(emptyPlot());
  return {
    scene: 'title', // 'title' | 'play' | 'summary' | 'over'
    day: 1,
    coins: 20,
    earned: 0,
    seeds: { lettuce: 2, carrot: 1, tomato: 0, strawberry: 0, sunflower: 0, pumpkin: 0 },
    harvest: { lettuce: 0, carrot: 0, tomato: 0, strawberry: 0, sunflower: 0, pumpkin: 0 },
    plots,
    tool: 'seed', // 'seed' | 'can'
    selectedSeed: 'lettuce',
    hoverPlot: -1,
    cursor: { x: -100, y: -100, inside: false },
    message: 'Welcome to Sunpatch Garden! Pick a seed, plant it, and keep it watered.',
    log: ['Day 1 of Spring. The soil is ready — plant something!'],
    summary: null, // { grew, ready, sold, text } shown after a day ends
    won: false,
    muted: false,
    particles: [], // { x, y, vx, vy, life, maxLife, kind, text, color, size }
    plantedTotal: 0,
    harvestedTotal: 0,
    wateredTotal: 0,
    time: 0, // seconds since boot, drives animation
  };
}

export function seasonIndex(day) {
  return Math.min(Math.floor((day - 1) / 7), 3);
}

export function dayInSeason(day) {
  return ((day - 1) % 7) + 1;
}

export function plotsOf(state) {
  return state.plots;
}

export function cropCount(state, id) {
  return state.plots.filter((p) => p.crop === id).length;
}

export function readyCount(state) {
  return state.plots.filter((p) => p.crop !== null && p.growth >= 1).length;
}

export function plantedCount(state) {
  return state.plots.filter((p) => p.crop !== null).length;
}

export function harvestTotal(state) {
  return CROPS.reduce((n, c) => n + (state.harvest[c.id] || 0), 0);
}

export function harvestValue(state) {
  return CROPS.reduce((n, c) => n + (state.harvest[c.id] || 0) * c.sell, 0);
}

export function seedTotal(state) {
  return CROPS.reduce((n, c) => n + (state.seeds[c.id] || 0), 0);
}

// Growth stage of a plot: 0 seed, 1 sprout, 2 growing, 3 ripe and ready.
export function stageOf(plot) {
  if (plot.crop === null) return -1;
  if (plot.growth >= 1) return 3;
  if (plot.growth >= 0.66) return 2;
  if (plot.growth >= 0.33) return 1;
  return 0;
}
