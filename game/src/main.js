// Sunpatch Garden — main.js
// Boots the game: builds the state, wires the canvas and sidebar, draws
// the garden every animation frame, and keeps the DOM panels (calendar,
// seed and harvest inventories, tool belt, top bar) in step with the state.

import {
  VIEW_W,
  VIEW_H,
  CROPS,
  TOOLS,
  SEASON_DAYS,
  SEASON_NAMES,
  YEAR_DAYS,
  GOAL_COINS,
  WEATHER_LABEL,
  WEATHER_ICON,
} from './config.js';
import {
  newGarden,
  seasonOf,
  dayInSeason,
  daysLeft,
  seedTotal,
  basketTotal,
  plantedCount,
  ripeCount,
  wateredCount,
  witheredCount,
} from './state.js';
import { drawGarden } from './render.js';
import { bindCanvas, bindKeys, bindPanels } from './input.js';
import { applyScene } from './scenes.js';
import { playSound, unlockAudio } from './audio.js';

let state = newGarden();
let canvas;
let ctx;

function el(id) {
  return document.getElementById(id);
}

function updateTopBar() {
  el('day-label').textContent = `Day ${state.day} of ${YEAR_DAYS}`;
  el('season-label').textContent = seasonOf(state.day);
  el('coins-label').textContent = `${state.coins} 🪙`;
  el('weather-label').textContent = `${WEATHER_ICON[state.weather]} ${WEATHER_LABEL[state.weather]}`;
  el('goal-label').textContent = `Goal: ${state.earned}/${GOAL_COINS} coins`;
  el('goal-fill').style.width = `${Math.min(100, (state.earned / GOAL_COINS) * 100)}%`;
  el('end-day').disabled = state.over;
  el('end-day').textContent = state.over ? 'Year Over' : `End Day ${state.day} (N)`;
  el('mute').textContent = state.muted ? '🔇' : '🔊';
}

function updateCalendar() {
  const season = seasonOf(state.day);
  const today = dayInSeason(state.day);
  el('cal-season').textContent = `${season} — Day ${today} of the season`;
  const grid = el('cal-grid');
  grid.innerHTML = '';
  for (let d = 1; d <= SEASON_DAYS; d++) {
    const cell = document.createElement('div');
    cell.className = 'cal-day' + (d === today ? ' today' : '') + (d < today ? ' past' : '');
    cell.textContent = d;
    grid.appendChild(cell);
  }
  const seasonsRow = el('cal-seasons');
  seasonsRow.innerHTML = '';
  for (const s of SEASON_NAMES) {
    const chip = document.createElement('span');
    chip.className = 'season-chip' + (s === season ? ' now' : '');
    chip.textContent = s;
    seasonsRow.appendChild(chip);
  }
  const left = daysLeft(state);
  el('cal-note').textContent = `${left} day${left === 1 ? '' : 's'} left in the year — harvest festival on Day ${YEAR_DAYS}!`;
}

function updateSeeds() {
  const list = el('seed-list');
  list.innerHTML = '';
  for (const crop of CROPS) {
    const row = document.createElement('div');
    row.className = 'inv-row' + (state.seedChoice === crop.id ? ' selected' : '');
    row.dataset.crop = crop.id;
    row.innerHTML =
      `<span class="dot" style="background:${crop.fruit}"></span>` +
      `<span class="inv-name">${crop.name}</span>` +
      `<span class="inv-count">${state.seeds[crop.id]} seeds</span>` +
      `<button data-buy="1" title="Buy one seed">Buy ${crop.seedPrice}🪙</button>` +
      `<span class="inv-sub">${crop.nights} nights · ${crop.pay}🪙 · loves ${crop.loves}</span>`;
    list.appendChild(row);
  }
  el('seed-total').textContent = `${seedTotal(state)} seeds in pouch`;
}

function updateBasket() {
  const list = el('basket-list');
  list.innerHTML = '';
  for (const crop of CROPS) {
    const row = document.createElement('div');
    row.className = 'inv-row';
    row.innerHTML =
      `<span class="dot" style="background:${crop.fruit}"></span>` +
      `<span class="inv-name">${crop.name}</span>` +
      `<span class="inv-count">${state.basket[crop.id]} picked</span>` +
      `<span class="inv-value">${state.basket[crop.id] * crop.pay}🪙 earned</span>`;
    list.appendChild(row);
  }
  el('basket-total').textContent = `${basketTotal(state)} crops in basket`;
}

function updateTools() {
  document.querySelectorAll('[data-tool]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.tool === state.tool);
  });
  const tool = TOOLS.find((t) => t.id === state.tool);
  el('tool-label').textContent = `Holding: ${tool.name} (${tool.key})`;
  el('stats-line').textContent =
    `${plantedCount(state)} planted · ${ripeCount(state)} ripe · ${wateredCount(state)} watered · ${witheredCount(state)} withered · ${state.picked} picked`;
  el('message').textContent = state.message;
  const banner = el('end-banner');
  if (state.over) {
    banner.hidden = false;
    banner.className = state.won ? 'end-banner won' : 'end-banner lost';
    el('end-title').textContent = state.won ? '🌻 Harvest Festival! You did it!' : '🍂 The year is over';
    el('end-text').textContent = state.won
      ? `You earned ${state.earned} coins — past the ${GOAL_COINS}-coin goal — with ${state.picked} crops picked.`
      : `You earned ${state.earned} of ${GOAL_COINS} coins with ${state.picked} crops picked. Sow in favourite seasons and water every night!`;
  } else {
    banner.hidden = true;
  }
}

function updateAll() {
  updateTopBar();
  updateCalendar();
  updateSeeds();
  updateBasket();
  updateTools();
}

// One callback for every input action: play its sound, then redraw.
function act(result) {
  if (result) {
    state.message = result.message;
    if (result.sound) playSound(result.sound);
  }
  updateAll();
}

function restart() {
  const scene = new URLSearchParams(location.search).get('scene');
  state = newGarden();
  if (scene) applyScene(state, scene);
  updateAll();
}

function boot() {
  canvas = el('garden');
  canvas.width = VIEW_W;
  canvas.height = VIEW_H;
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

  bindCanvas(canvas, state, act);
  bindKeys(state, act, restart);
  bindPanels(state, act, restart);
  document.addEventListener('pointerdown', unlockAudio, { once: true });

  updateAll();
  requestAnimationFrame(function frame(time) {
    drawGarden(ctx, state, time);
    requestAnimationFrame(frame);
  });
}

document.addEventListener('DOMContentLoaded', boot);
