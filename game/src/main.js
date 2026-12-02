// Sunpatch Garden — main: boots the game, runs the loop, wires input to logic.
// A ?shot=cover|plant|harvest query sets the garden up in a fixed state for
// screenshots: the same code path as real play, just pre-planted.

import { CANVAS_H, CANVAS_W, plotRect } from './config.js';
import { createState } from './state.js';
import { attachInput } from './input.js';
import { render } from './render.js';
import { tickParticles } from './logic.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = CANVAS_W;
canvas.height = CANVAS_H;

const state = createState();
attachInput(canvas, state);

// Set one plot up by hand: a crop at a chosen growth and wetness.
function setPlot(state, index, cropId, growth, moisture) {
  const plot = state.plots[index];
  plot.crop = cropId;
  plot.growth = growth;
  plot.moisture = moisture;
}

// A fixed garden for a screenshot: plant with the real rules, then set the
// growth and wetness each bed shows, so the picture is the game itself.
function applyShot(state, name) {
  state.scene = 'play';
  if (name === 'cover') {
    // Mid-summer, beds at every stage, the can in hand over a ripe tomato.
    state.day = 12;
    state.coins = 86;
    state.earned = 132;
    state.seeds = { lettuce: 3, carrot: 2, tomato: 1, strawberry: 1, sunflower: 0, pumpkin: 2 };
    state.harvest = { lettuce: 2, carrot: 1, tomato: 0, strawberry: 3, sunflower: 0, pumpkin: 0 };
    const beds = [
      [0, 'lettuce', 1, 80], [1, 'carrot', 0.55, 60], [2, 'tomato', 1, 90], [3, 'strawberry', 0.8, 40],
      [4, 'sunflower', 0.45, 70], [5, 'pumpkin', 0.3, 50], [6, 'lettuce', 1, 85], [7, 'tomato', 0.95, 30],
      [8, 'carrot', 1, 75], [9, 'strawberry', 0.15, 65], [10, 'sunflower', 1, 80], [11, 'pumpkin', 0.6, 45],
      [12, 'lettuce', 0.4, 55], [13, 'carrot', 0.7, 35], [14, 'tomato', 0.2, 60], [15, 'strawberry', 1, 90],
      [16, 'sunflower', 0.75, 50], [17, 'pumpkin', 0.9, 40], [18, 'lettuce', 0.1, 70], [19, 'carrot', 0.3, 65],
    ];
    for (const [i, crop, growth, moisture] of beds) setPlot(state, i, crop, growth, moisture);
    state.tool = 'can';
    state.selectedSeed = 'tomato';
    const r = plotRect(2, 0);
    state.cursor = { x: r.x + r.w / 2, y: r.y + r.h / 2, inside: true };
    state.hoverPlot = 2;
    state.message = 'Summer is here — the tomatoes are ripe! Click one to harvest, or water a thirsty bed.';
    state.log = [
      'Day 12 of Summer. The tomatoes are ripe!',
      'Sold 2 lettuces and a strawberry for 30 coins.',
      'Watered the pumpkins — autumn will reward them.',
      'Planted sunflowers along the back row.',
    ];
  } else if (name === 'plant') {
    // Early spring: first sprouts, a seed in hand, beds waiting.
    state.day = 2;
    state.coins = 14;
    state.earned = 0;
    state.seeds = { lettuce: 2, carrot: 1, tomato: 0, strawberry: 0, sunflower: 0, pumpkin: 0 };
    setPlot(state, 0, 'lettuce', 0.35, 70);
    setPlot(state, 1, 'lettuce', 0.2, 60);
    setPlot(state, 6, 'carrot', 0.1, 55);
    state.tool = 'seed';
    state.selectedSeed = 'lettuce';
    const r = plotRect(2, 0);
    state.cursor = { x: r.x + r.w / 2, y: r.y + r.h / 2, inside: true };
    state.hoverPlot = 2;
    state.message = 'Spring, day 2. Lettuce seeds in hand — click an empty bed to plant.';
    state.log = ['Day 2 of Spring. The first sprouts are up!', 'Planted 2 lettuces and a carrot yesterday.'];
  } else if (name === 'harvest') {
    // Late autumn: a full basket, ripe beds everywhere.
    state.day = 20;
    state.coins = 148;
    state.earned = 176;
    state.seeds = { lettuce: 1, carrot: 0, tomato: 0, strawberry: 0, sunflower: 1, pumpkin: 3 };
    state.harvest = { lettuce: 1, carrot: 2, tomato: 2, strawberry: 0, sunflower: 1, pumpkin: 1 };
    const beds = [
      [0, 'pumpkin', 1, 60], [1, 'pumpkin', 0.85, 40], [2, 'carrot', 1, 70], [3, 'lettuce', 1, 80],
      [4, 'tomato', 1, 55], [5, 'sunflower', 1, 65], [6, 'pumpkin', 1, 50], [7, 'carrot', 0.9, 45],
      [8, 'strawberry', 1, 75], [9, 'lettuce', 0.5, 60], [10, 'tomato', 0.7, 35], [11, 'pumpkin', 0.55, 50],
    ];
    for (const [i, crop, growth, moisture] of beds) setPlot(state, i, crop, growth, moisture);
    state.tool = 'seed';
    state.selectedSeed = 'pumpkin';
    const r = plotRect(0, 0);
    state.cursor = { x: r.x + r.w / 2, y: r.y + r.h / 2, inside: true };
    state.hoverPlot = 0;
    state.message = 'Autumn harvest! The pumpkins are ripe — pick them, then sell the basket.';
    state.log = [
      'Day 20 of Autumn. Pumpkins everywhere!',
      'Sold the summer tomatoes for 45 coins.',
      'Only 24 coins short of the 200-coin goal.',
    ];
  }
}

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot) applyShot(state, shot);

// The loop: advance time, fade particles, draw everything.
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  state.time += dt;
  tickParticles(state, dt);
  canvas.style.cursor = state.tool === 'can' && state.scene === 'play' ? 'none' : 'default';
  render(ctx, state);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
