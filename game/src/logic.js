// Sunpatch Garden — logic.js
// The rules of the garden: planting, watering, harvesting, buying seeds,
// and what happens overnight when a day ends. Every function takes the
// state, changes it, and returns a short message for the log line.

import {
  CROP_BY_ID,
  CROPS,
  HINTS,
  TOTAL_DAYS,
  COIN_GOAL,
  WEATHERS,
  WEATHER_CHANCES,
  WITHER_NIGHTS,
} from './config.js';
import { isRipe, seasonOf } from './state.js';
import {
  playPlant,
  playWater,
  playHarvest,
  playCoin,
  playError,
  playDay,
  playWither,
  playWin,
} from './audio.js';

function fail(state, message) {
  state.message = message;
  playError();
  return message;
}

// Plant the selected seed on a plot. Costs one seed; the plot must be empty.
export function plantSeed(state, plot) {
  if (!plot) return fail(state, HINTS.emptyPlot);
  if (plot.crop) return fail(state, 'Something is already growing there.');
  const crop = CROP_BY_ID[state.selectedCrop];
  if (state.seeds[crop.id] <= 0) return fail(state, HINTS.needSeed);
  state.seeds[crop.id] -= 1;
  plot.crop = crop.id;
  plot.growth = 0;
  plot.watered = false;
  plot.ripeNights = 0;
  plot.withered = false;
  state.planted += 1;
  const season = seasonOf(state.day);
  const loved = crop.favourite === season;
  state.message = loved
    ? `Planted ${crop.name} — it loves ${season}, so it grows a night faster!`
    : `Planted ${crop.name}. Water it so it can grow tonight.`;
  playPlant();
  return state.message;
}

// Water a plot. A watered crop grows overnight; a dry one stands still.
export function waterPlot(state, plot) {
  if (!plot) return fail(state, HINTS.emptyPlot);
  if (!plot.crop) return fail(state, 'Nothing to water — plant a seed first.');
  if (plot.withered) return fail(state, HINTS.withered);
  if (plot.watered) return fail(state, 'Already watered — it will grow tonight.');
  plot.watered = true;
  state.wateredCount += 1;
  state.message = 'Splish! Watered and ready to grow tonight.';
  playWater();
  return state.message;
}

// Harvest a ripe crop. Pays its yield in coins, plus a bonus in its
// favourite season. A withered crop is cleared for nothing.
export function harvestPlot(state, plot) {
  if (!plot) return fail(state, HINTS.emptyPlot);
  if (!plot.crop) return fail(state, HINTS.emptyPlot);
  const crop = CROP_BY_ID[plot.crop];
  if (plot.withered) {
    plot.crop = null;
    plot.growth = 0;
    plot.watered = false;
    plot.ripeNights = 0;
    plot.withered = false;
    state.message = 'Cleared the withered plant. The soil is ready again.';
    playWither();
    return state.message;
  }
  if (!isRipe(plot, crop)) return fail(state, HINTS.notRipe);
  const season = seasonOf(state.day);
  const bonus = crop.favourite === season ? 4 : 0;
  const pay = crop.yield + bonus;
  state.coins += pay;
  state.earned += pay;
  state.harvested += 1;
  state.harvest[crop.id] += 1;
  plot.crop = null;
  plot.growth = 0;
  plot.watered = false;
  plot.ripeNights = 0;
  state.message =
    `Harvested a ${crop.name} for ${pay} coins` +
    (bonus ? ` (includes a ${bonus}-coin ${season} bonus)!` : '!');
  playHarvest();
  setTimeout(playCoin, 120);
  return state.message;
}

// Buy one seed of a crop at the market.
export function buySeed(state, cropId) {
  const crop = CROP_BY_ID[cropId];
  if (!crop) return fail(state, 'No such crop at the market.');
  if (state.coins < crop.seedCost) return fail(state, HINTS.needCoins);
  state.coins -= crop.seedCost;
  state.seeds[cropId] += 1;
  state.message = `Bought a ${crop.name} seed for ${crop.seedCost} coins.`;
  playCoin();
  return state.message;
}

// Roll tomorrow's weather from the chances in config.js.
function rollWeather() {
  const r = Math.random();
  let acc = 0;
  for (const w of WEATHERS) {
    acc += WEATHER_CHANCES[w];
    if (r < acc) return w;
  }
  return 'sunny';
}

// Grow the garden one night, then start the next day.
export function endDay(state) {
  if (state.over) return state.message;
  const season = seasonOf(state.day);
  let grew = 0;
  let withered = 0;
  let rainedOn = 0;
  for (const plot of state.plots) {
    if (!plot.crop) continue;
    // Rain waters every planted plot for free.
    if (state.weather === 'rainy' && !plot.watered) {
      plot.watered = true;
      rainedOn += 1;
    }
    const crop = CROP_BY_ID[plot.crop];
    if (plot.withered) continue;
    if (isRipe(plot, crop)) {
      plot.ripeNights += 1;
      if (plot.ripeNights >= WITHER_NIGHTS) {
        plot.withered = true;
        withered += 1;
      }
      continue;
    }
    if (!plot.watered) continue; // a dry crop stands still
    if (state.weather === 'heatwave') continue; // heatwave stalls growth
    plot.growth += crop.favourite === season ? 2 : 1;
    if (plot.growth > crop.growDays) plot.growth = crop.growDays;
    plot.watered = false;
    grew += 1;
  }
  // Any plot that was watered but had nothing to grow still dries out.
  for (const plot of state.plots) {
    if (plot.crop && !isRipe(plot, CROP_BY_ID[plot.crop])) plot.watered = false;
  }

  if (state.day >= TOTAL_DAYS) {
    state.over = true;
    state.won = state.earned >= COIN_GOAL;
    state.message = state.won
      ? `Harvest Festival! You earned ${state.earned} coins — the garden wins!`
      : `The year is over. You earned ${state.earned} of ${COIN_GOAL} coins — try again!`;
    if (state.won) playWin();
    return state.message;
  }

  state.day += 1;
  state.weather = rollWeather();
  const bits = [];
  if (grew) bits.push(`${grew} crop${grew > 1 ? 's' : ''} grew`);
  if (rainedOn) bits.push(`rain watered ${rainedOn} plot${rainedOn > 1 ? 's' : ''}`);
  if (withered) bits.push(`${withered} withered`);
  const newSeason = seasonOf(state.day);
  state.message =
    `Day ${state.day} — ${newSeason}` +
    (newSeason !== season ? ' begins!' : '.') +
    (bits.length ? ` Overnight: ${bits.join(', ')}.` : ' A quiet night in the garden.') +
    (state.weather === 'rainy' ? ' Rain is coming — no watering needed today!' : '');
  playDay();
  return state.message;
}

// Pick a crop id the player can actually plant, for the keyboard.
export function nextCrop(state, dir) {
  const i = CROPS.findIndex((c) => c.id === state.selectedCrop);
  const n = CROPS[(i + dir + CROPS.length) % CROPS.length];
  state.selectedCrop = n.id;
  state.message = `${n.name}: ${n.growDays} nights to grow, ${n.yield} coins, loves ${n.favourite}.`;
  return state.message;
}
