// Sunpatch Garden — main.js
// Boots the game: builds the state, wires the canvas and sidebar, draws
// the garden every animation frame, and keeps the DOM panels (calendar,
// seed and harvest inventories, tool belt, top bar) in step with the state.

import {
  CANVAS_W,
  CANVAS_H,
  CROPS,
  TOOLS,
  DAYS_PER_SEASON,
  SEASONS,
  TOTAL_DAYS,
  COIN_GOAL,
  WEATHER_LABEL,
  WEATHER_ICON,
} from './config.js';
import { newGame, seasonOf, dayInSeason, daysLeft, totalSeeds, totalHarvest, plantedCount, ripeCount } from './state.js';
import { drawGarden } from './render.js';
import { bindCanvas, bindKeys, bindSidebar } from './input.js';
import { applyScene } from './scenes.js';
import { unlockAudio } from './audio.js';

let state = newGame();
let canvas;
let ctx;
let pour = { pouring: () => false };

// --- DOM panels ---

function el(id) {
  return document.getElementById(id);
}

function updateTopBar() {
  el('day-label').textContent = `Day ${state.day} of ${TOTAL_DAYS}`;
  el('season-label').textContent = seasonOf(state.day);
  el('season-label').style.background = `var(--season-${seasonOf(state.day).toLowerCase()})`;
  el('coins-label').textContent = `${state.coins} 🪙`;
  el('weather-label').textContent = `${WEATHER_ICON[state.weather]} ${WEATHER_LABEL[state.weather]}`;
  el('goal-label').textContent = `Goal: ${state.earned}/${COIN_GOAL} coins`;
  el('goal-fill').style.width = `${Math.min(100, (state.earned / COIN_GOAL) * 100)}%`;
  el('end-day').disabled = state.over;
  el('end-day').textContent = state.over ? 'Year Over' : `End Day ${state.day} (N)`;
}

function updateCalendar() {
  const season = seasonOf(state.day);
  const today = dayInSeason(state.day);
  el('cal-season').textContent = `${season} — Week ${Math.ceil(state.day / 7)} of the year`;
  const grid = el('cal-grid');
  grid.innerHTML = '';
  for (let d = 1; d <= DAYS_PER_SEASON; d++) {
    const cell = document.createElement('div');
    cell.className = 'cal-day' + (d === today ? ' today' : '') + (d < today ? ' past' : '');
    cell.textContent = d;
    grid.appendChild(cell);
  }
  // Season progress: which of the four seasons we are in, and how far.
  const seasonsRow = el('cal-seasons');
  seasonsRow.innerHTML = '';
  for (const s of SEASONS) {
    const chip = document.createElement('span');
    chip.className = 'season-chip' + (s === season ? ' now' : '');
    chip.textContent = s;
    seasonsRow.appendChild(chip);
  }
  el('cal-note').textContent = `${daysLeft(state)} day${daysLeft(state) === 1 ? '' : 's'} left in the year`;
}

function updateInventory() {
  const seedList = el('seed-list');
  seedList.innerHTML = '';
  for (const crop of CROPS) {
    const row = document.createElement('div');
    row.className = 'inv-row' + (state.selectedCrop === crop.id ? ' selected' : '');
    row.dataset.crop = crop.id;
    row.innerHTML =
      `<span class="dot" style="background:${crop.fruit}"></span>` +
      `<span class="inv-name">${crop.name}</span>` +
      `<span class="inv-count">${state.seeds[crop.id]} seeds</span>` +
      `<button data-buy="1" title="Buy one seed">Buy ${crop.seedCost}🪙</button>`;
    seedList.appendChild(row);
  }
  const harvList = el('harvest-list');
  harvList.innerHTML = '';
  for (const crop of CROPS) {
    const row = document.createElement('div');
    row.className = 'inv-row';
    row.innerHTML =
      `<span class="dot" style="background:${crop.fruit}"></span>` +
      `<span class="inv-name">${crop.name}</span>` +
      `<span class="inv-count">${state.harvest[crop.id]} harvested</span>` +
      `<span class="inv-value">${state.harvest[crop.id] * crop.yield}🪙 earned</span>`;
    harvList.appendChild(row);
  }
  el('seed-total').textContent = `${totalSeeds(state)} seeds in pouch`;
  el('harvest-total').textContent = `${totalHarvest(state)} crops in basket`;
}

function updateTools() {
  document.querySelectorAll('[data-tool]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.tool === state.tool);
  });
  const tool = TOOLS.find((t) => t.id === state.tool);
  el('tool-label').textContent = `Holding: ${tool.name}  (${tool.key})`;
  el('stats-line').textContent =
    `${plantedCount(state)} planted · ${ripeCount(state)} ripe · ${state.harvested} harvested · ${state.wateredCount} watered`;
  el('message').textContent = state.message;
  const banner = el('end-banner');
  if (state.over) {
    banner.hidden = false;
    banner.className = state.won ? 'end-banner won' : 'end-banner lost';
    el('end-title').textContent = state.won ? '🌻 Harvest Festival! You did it!' : '🍂 The year is over';
    el('end-text').textContent = state.won
      ? `You earned ${state.earned} coins — past the ${COIN_GOAL}-coin goal — with ${state.harvested} crops harvested.`
      : `You earned ${state.earned} of ${COIN_GOAL} coins with ${state.harvested} crops harvested. Plant in favourite seasons and water every night!`;
  } else {
    banner.hidden = true;
  }
}

function updateAll() {
  updateTopBar();
  updateCalendar();
  updateInventory();
  updateTools();
}

// --- Boot ---

function restart() {
  const scene = new URLSearchParams(location.search).get('scene');
  state = newGame();
  if (scene) applyScene(state, scene);
  updateAll();
}

function boot() {
  canvas = el('garden');
  canvas.width = CANVAS_W;
  canvas.height = CANVAS_H;
  ctx = canvas.getContext('2d');

  const scene = new URLSearchParams(location.search).get('scene');
  if (scene) applyScene(state, scene);

  // Any loading error (a missing file, a bad module) is reported on the
  // page itself so a headless play-test can see it in the DOM.
  window.addEventListener('error', (ev) => {
    document.body.dataset.error = String(ev.message || ev.error || 'unknown error');
  });
  window.addEventListener('unhandledrejection', (ev) => {
    document.body.dataset.error = String(ev.reason || 'unhandled rejection');
  });

  pour = bindCanvas(canvas, state, updateAll);
  bindKeys(state, updateAll, restart);
  bindSidebar(state, updateAll);
  document.addEventListener('pointerdown', unlockAudio, { once: true });

  updateAll();
  let last = 0;
  function frame(time) {
    if (time - last > 100 || time < last) {
      drawGarden(ctx, state, state.hover || null, pour.pouring(), time);
      last = time;
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

document.addEventListener('DOMContentLoaded', boot);
