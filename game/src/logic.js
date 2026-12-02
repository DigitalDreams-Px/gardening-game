// Sunpatch Garden — logic: the rules of the garden. Planting, watering,
// growth, harvest, buying, selling and the end of a day. No drawing here.

import {
  BOARD, CROPS, DRY_PER_DAY, DRY_PER_DAY_SUMMER, DRY_PER_DAY_WINTER,
  GOAL_COINS, TOTAL_DAYS, WATER_ADD, cropById,
} from './config.js';
import { dayInSeason, harvestValue, seasonIndex, stageOf } from './state.js';

export function seasonOf(state) {
  return ['Spring', 'Summer', 'Autumn', 'Winter'][seasonIndex(state.day)];
}

// How fast a crop grows today: full pace in its favourite seasons,
// half pace elsewhere, and a crawl in winter.
export function growthRate(crop, seasonName) {
  if (crop.seasons.includes(seasonName)) return 1;
  if (seasonName === 'Winter') return 0.35;
  return 0.55;
}

export function canPlant(state, plotIndex) {
  const plot = state.plots[plotIndex];
  if (!plot || plot.crop !== null) return false;
  return (state.seeds[state.selectedSeed] || 0) > 0;
}

export function plantSeed(state, plotIndex) {
  const plot = state.plots[plotIndex];
  const crop = cropById(state.selectedSeed);
  if (!plot || plot.crop !== null || !crop) return 'That bed is already planted.';
  if ((state.seeds[crop.id] || 0) <= 0) return `No ${crop.name} seeds left — buy some first.`;
  state.seeds[crop.id] -= 1;
  plot.crop = crop.id;
  plot.growth = 0;
  plot.moisture = 20;
  state.plantedTotal += 1;
  addLog(state, `Planted ${crop.name} in bed ${plotIndex + 1}.`);
  burst(state, plotCenter(plotIndex), 'leaf');
  return `Planted ${crop.name}. Water it so it grows!`;
}

export function waterPlot(state, plotIndex) {
  const plot = state.plots[plotIndex];
  if (!plot || plot.crop === null) return 'Nothing growing there to water.';
  const before = plot.moisture;
  plot.moisture = Math.min(100, plot.moisture + WATER_ADD);
  if (plot.moisture === before) return 'That soil is already soaked.';
  state.wateredTotal += 1;
  burst(state, plotCenter(plotIndex), 'water');
  return `Watered the ${cropById(plot.crop).name}.`;
}

export function harvestPlot(state, plotIndex) {
  const plot = state.plots[plotIndex];
  if (!plot || plot.crop === null) return null;
  if (plot.growth < 1) return null;
  const crop = cropById(plot.crop);
  state.harvest[crop.id] = (state.harvest[crop.id] || 0) + 1;
  state.harvestedTotal += 1;
  plot.crop = null;
  plot.growth = 0;
  plot.moisture = 0;
  addLog(state, `Harvested a ${crop.name}. It is in the basket.`);
  burst(state, plotCenter(plotIndex), 'harvest');
  return `Harvested a ${crop.name}! Sell it from the basket.`;
}

export function buySeed(state, cropId) {
  const crop = cropById(cropId);
  if (!crop) return 'Unknown seed.';
  if (state.coins < crop.cost) return `Not enough coins for ${crop.name} seeds (${crop.cost} coins).`;
  state.coins -= crop.cost;
  state.seeds[cropId] = (state.seeds[cropId] || 0) + 1;
  state.selectedSeed = cropId;
  addLog(state, `Bought a ${crop.name} seed for ${crop.cost} coins.`);
  return `Bought a ${crop.name} seed.`;
}

export function sellHarvest(state) {
  const value = harvestValue(state);
  if (value <= 0) return 'The basket is empty — harvest something first.';
  let names = [];
  for (const crop of CROPS) {
    const n = state.harvest[crop.id] || 0;
    if (n > 0) {
      names.push(`${n} ${crop.name}`);
      state.harvest[crop.id] = 0;
    }
  }
  state.coins += value;
  state.earned += value;
  addLog(state, `Sold ${names.join(', ')} for ${value} coins.`);
  return `Sold the harvest for ${value} coins!`;
}

// One day passes: crops with wet soil grow, soil dries, the calendar moves.
export function endDay(state) {
  const season = seasonOf(state);
  const dry = season === 'Summer' ? DRY_PER_DAY_SUMMER : season === 'Winter' ? DRY_PER_DAY_WINTER : DRY_PER_DAY;
  let grew = 0;
  let becameReady = 0;
  let thirsty = 0;
  for (const plot of state.plots) {
    if (plot.crop === null) continue;
    const crop = cropById(plot.crop);
    const wasReady = plot.growth >= 1;
    if (plot.moisture > 0) {
      plot.growth = Math.min(1, plot.growth + growthRate(crop, season) / crop.days);
      if (!wasReady && plot.growth >= 1) becameReady += 1;
      if (plot.growth > 0) grew += 1;
    } else {
      thirsty += 1;
    }
    plot.moisture = Math.max(0, plot.moisture - dry);
  }
  state.day += 1;
  const lastDay = state.day > TOTAL_DAYS;
  const lines = [];
  if (grew > 0) lines.push(`${grew} crop${grew === 1 ? '' : 's'} grew today.`);
  if (becameReady > 0) lines.push(`${becameReady} ${becameReady === 1 ? 'is' : 'are'} ripe and ready to pick!`);
  if (thirsty > 0) lines.push(`${thirsty} crop${thirsty === 1 ? '' : 's'} sat in dry soil and did not grow — water them.`);
  if (grew === 0 && becameReady === 0 && thirsty === 0) lines.push('A quiet day in the garden.');
  if (lastDay) {
    lines.push(`Day ${TOTAL_DAYS} is done — the season is over.`);
  } else {
    lines.push(`Day ${state.day} of ${seasonOf(state)} begins.`);
  }
  state.summary = {
    grew, becameReady, thirsty, lastDay,
    text: lines.join(' '),
  };
  addLog(state, `Day ${state.day - 1} ended. ${lines.join(' ')}`);
  return state.summary;
}

export function goalReached(state) {
  return state.earned >= GOAL_COINS;
}

export function plotCenter(plotIndex) {
  const col = plotIndex % BOARD.cols;
  const row = Math.floor(plotIndex / BOARD.cols);
  return {
    x: BOARD.x + col * (BOARD.plot + BOARD.gap) + BOARD.plot / 2,
    y: BOARD.y + row * (BOARD.plot + BOARD.gap) + BOARD.plot / 2,
  };
}

export function addLog(state, line) {
  state.log.unshift(line);
  if (state.log.length > 6) state.log.length = 6;
}

export function burst(state, at, kind) {
  for (let i = 0; i < 12; i++) {
    const angle = (i / 12) * Math.PI * 2 + Math.random() * 0.4;
    const speed = 30 + Math.random() * 50;
    state.particles.push({
      x: at.x, y: at.y,
      vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 30,
      life: 0, maxLife: 0.5 + Math.random() * 0.4,
      kind, size: 3 + Math.random() * 4,
      color: kind === 'water' ? '#5aa9e6' : kind === 'harvest' ? '#f2b705' : '#7cc24a',
    });
  }
}

export function tickParticles(state, dt) {
  for (const p of state.particles) {
    p.life += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 120 * dt;
  }
  state.particles = state.particles.filter((p) => p.life < p.maxLife);
}

// A short line describing a crop's prospects this season, for the season panel.
export function seasonAdvice(state) {
  const season = seasonOf(state);
  const loved = CROPS.filter((c) => c.seasons.includes(season)).map((c) => c.name);
  const slow = CROPS.filter((c) => !c.seasons.includes(season)).map((c) => c.name);
  return { season, loved, slow, dayInSeason: dayInSeason(state.day) };
}
