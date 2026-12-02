// Sunpatch Garden — logic.js
// The rules of the garden: sowing, watering, picking, buying seeds and
// what happens overnight when a day ends. Every function here is pure:
// it takes the state, changes it, and returns a small result
// { ok, sound, message } that main.js turns into a sound and a log line.
// Nothing in this file touches the DOM or the canvas, so the rules can
// be tested on their own in Node.

import {
  CROP_BY_ID,
  CROPS,
  GOAL_COINS,
  NOTES,
  WEATHERS,
  WEATHER_CHANCES,
  WITHER_NIGHTS,
  YEAR_DAYS,
} from './config.js';
import {
  bedAt,
  emptyBed,
  payoutOf,
  seasonOf,
  stageOf,
} from './state.js';

function done(ok, sound, message) {
  return { ok, sound, message };
}

function fail(message) {
  return done(false, 'error', message);
}

/** Sow the chosen seed on a bed. Costs one seed; the bed must be empty. */
export function sowSeed(state, col, row) {
  const bed = bedAt(state, col, row);
  if (!bed) return fail(NOTES.emptyBed);
  if (bed.crop) return fail('Something is already growing there.');
  const crop = CROP_BY_ID[state.seedChoice];
  if (state.seeds[crop.id] <= 0) return fail(NOTES.needSeed);
  state.seeds[crop.id] -= 1;
  bed.crop = crop;
  bed.age = 0;
  bed.wet = false;
  bed.ripeFor = 0;
  bed.dead = false;
  bed.sown = seasonOf(state.day);
  const loved = crop.loves === bed.sown;
  return done(
    true,
    'plant',
    loved
      ? `Sowed ${crop.name} — it loves ${seasonOf(state.day)}, so it ripens a night sooner!`
      : NOTES.planted(crop.name),
  );
}

/** Water a bed. A watered crop grows overnight; a dry one stands still. */
export function waterBed(state, col, row) {
  const bed = bedAt(state, col, row);
  if (!bed) return fail(NOTES.emptyBed);
  if (!bed.crop) return fail('Nothing to water — sow a seed first.');
  if (bed.dead) return fail(NOTES.withered);
  if (bed.wet) return fail(NOTES.alreadyWet);
  bed.wet = true;
  return done(true, 'water', NOTES.watered);
}

/**
 * Pick a bed with the basket. A ripe crop pays out; a withered one is
 * cleared for nothing; anything else just gets a note.
 */
export function pickBed(state, col, row) {
  const bed = bedAt(state, col, row);
  if (!bed) return fail(NOTES.emptyBed);
  if (!bed.crop) return fail(NOTES.emptyBed);
  if (bed.dead) {
    Object.assign(bed, emptyBed());
    return done(true, 'clear', NOTES.cleared);
  }
  if (stageOf(bed) !== 3) return fail(NOTES.notRipe);
  const pay = payoutOf(bed);
  const name = bed.crop.name;
  state.coins += pay;
  state.earned += pay;
  state.picked += 1;
  state.basket[bed.crop.id] += 1;
  Object.assign(bed, emptyBed());
  return done(true, 'harvest', NOTES.harvested(name, pay));
}

/** Buy one seed of a crop at the market. */
export function buySeed(state, cropId) {
  const crop = CROP_BY_ID[cropId];
  if (!crop) return fail('No such crop at the market.');
  if (state.coins < crop.seedPrice) return fail(NOTES.needCoins);
  state.coins -= crop.seedPrice;
  state.seeds[cropId] += 1;
  return done(true, 'coin', `Bought a ${crop.name} seed for ${crop.seedPrice} coins.`);
}

/** Roll tomorrow's weather from the chances in config.js. */
export function rollWeather() {
  const r = Math.random();
  let acc = 0;
  for (const w of WEATHERS) {
    acc += WEATHER_CHANCES[w];
    if (r < acc) return w;
  }
  return 'sunny';
}

/**
 * Grow the garden one night, then start the next day. Rain waters every
 * planted bed for free; a heatwave bakes the soil so nothing grows;
 * ripe crops left standing wither after WITHER_NIGHTS nights.
 * Returns a summary of the night for the log line.
 */
export function endDay(state) {
  if (state.over) return done(false, null, state.message);
  const season = seasonOf(state.day);
  let grew = 0;
  let rainedOn = 0;
  let withered = 0;
  const rainy = state.weather === 'rainy';
  const baking = state.weather === 'heatwave';

  for (const bed of state.beds) {
    if (!bed.crop || bed.dead) continue;
    if (rainy && !bed.wet) {
      bed.wet = true;
      rainedOn += 1;
    }
    if (stageOf(bed) === 3) {
      bed.ripeFor += 1;
      if (bed.ripeFor >= WITHER_NIGHTS) {
        bed.dead = true;
        withered += 1;
      }
      continue;
    }
    if (!bed.wet) continue; // a dry crop stands still
    if (baking) continue; // a heatwave stalls growth
    bed.age += 1;
    bed.wet = false;
    grew += 1;
  }

  if (state.day >= YEAR_DAYS) {
    state.over = true;
    state.won = state.earned >= GOAL_COINS;
    state.message = state.won
      ? `Harvest Festival! You earned ${state.earned} coins — the garden wins!`
      : `The year is over. You earned ${state.earned} of ${GOAL_COINS} coins — try again!`;
    return done(true, state.won ? 'win' : 'day', state.message);
  }

  state.day += 1;
  state.weather = rollWeather();
  const nextSeason = seasonOf(state.day);
  const bits = [];
  if (grew) bits.push(`${grew} crop${grew > 1 ? 's' : ''} grew`);
  if (rainedOn) bits.push(`rain watered ${rainedOn} bed${rainedOn > 1 ? 's' : ''}`);
  if (withered) bits.push(`${withered} withered`);
  state.message =
    `Day ${state.day} — ${nextSeason}` +
    (nextSeason !== season ? ' begins!' : '.') +
    (bits.length ? ` Overnight: ${bits.join(', ')}.` : ' A quiet night in the garden.') +
    (state.weather === 'rainy' ? ' Rain is coming — no watering needed today!' : '');
  return done(true, 'day', state.message);
}

/** Use whichever tool the player is holding on a bed. */
export function useTool(state, col, row) {
  if (state.tool === 'plant') return sowSeed(state, col, row);
  if (state.tool === 'water') return waterBed(state, col, row);
  return pickBed(state, col, row);
}

/** Step the chosen seed one crop forward or back (Q / E). */
export function cycleCrop(state, dir) {
  const i = CROPS.findIndex((c) => c.id === state.seedChoice);
  const next = CROPS[(i + dir + CROPS.length) % CROPS.length];
  state.seedChoice = next.id;
  return done(
    true,
    null,
    `${next.name}: ${next.nights} nights to grow, ${next.pay} coins, loves ${next.loves}.`,
  );
}
