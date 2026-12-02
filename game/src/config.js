// Sunpatch Garden — config.js
// Every number that tunes the game lives in this one file: the bed
// layout, the crops and their schedules, the seasons, the weather and
// the win goal. Nothing else in the game hard-codes a crop or a price,
// so rebalancing the game is a one-file job.

export const VIEW_W = 900;
export const VIEW_H = 560;

export const BED_COLS = 6;
export const BED_ROWS = 4;
export const BED_COUNT = BED_COLS * BED_ROWS;

// The garden sits inside the canvas with this margin and gap.
export const GARDEN_X = 36;
export const GARDEN_Y = 86;
export const PLOT_W = 128;
export const PLOT_H = 104;
export const PLOT_GAP = 10;

// A season lasts this many days; a year is four seasons back to back.
export const SEASON_DAYS = 7;
export const SEASON_NAMES = ['Spring', 'Summer', 'Autumn', 'Winter'];
export const SEASON_TINTS = {
  Spring: '#8fd35f',
  Summer: '#f4c531',
  Autumn: '#e08a3c',
  Winter: '#8fb8d8',
};
export const SEASON_SKIES = {
  Spring: ['#bfe8a8', '#e8f7d9'],
  Summer: ['#ffe9a3', '#fff6d6'],
  Autumn: ['#f7c98f', '#fdeeda'],
  Winter: ['#cfe0ee', '#eef4fa'],
};

// The year, the purse and the goal: reach the goal before the last day
// ends and the village holds its Harvest Festival in your honour.
export const YEAR_DAYS = SEASON_DAYS * SEASON_NAMES.length;
export const GOAL_COINS = 250;
export const START_COINS = 40;
export const START_SEEDS = { carrot: 2, tomato: 2, sunflower: 1, pumpkin: 0 };

// Crops. nights is how many watered nights a seed needs to ripen.
// loves is the season the crop adores: sown in it, it ripens one night
// sooner and pays a bonus on harvest. pay is coins per harvest.
export const CROPS = [
  {
    id: 'carrot',
    name: 'Crunchy Carrot',
    short: 'Carrot',
    seedPrice: 3,
    nights: 2,
    pay: 8,
    loves: 'Spring',
    bonus: 4,
    leaf: '#2fa84f',
    fruit: '#f97b1e',
    sprout: '#7ed957',
    blurb: 'Quick and cheerful. Loves Spring.',
  },
  {
    id: 'tomato',
    name: 'Sunny Tomato',
    short: 'Tomato',
    seedPrice: 4,
    nights: 3,
    pay: 12,
    loves: 'Summer',
    bonus: 4,
    leaf: '#2b8a3e',
    fruit: '#e63946',
    sprout: '#69b34c',
    blurb: 'A steady earner. Loves Summer.',
  },
  {
    id: 'sunflower',
    name: 'Happy Sunflower',
    short: 'Sunflower',
    seedPrice: 6,
    nights: 4,
    pay: 18,
    loves: 'Summer',
    bonus: 5,
    leaf: '#3d8b2f',
    fruit: '#ffd60a',
    sprout: '#a3e635',
    blurb: 'Tall and bright. Loves Summer.',
  },
  {
    id: 'pumpkin',
    name: 'Golden Pumpkin',
    short: 'Pumpkin',
    seedPrice: 8,
    nights: 5,
    pay: 25,
    loves: 'Autumn',
    bonus: 6,
    leaf: '#27632e',
    fruit: '#f48c06',
    sprout: '#74c69d',
    blurb: 'Slow, heavy, worth it. Loves Autumn.',
  },
];

export const CROP_BY_ID = Object.fromEntries(CROPS.map((c) => [c.id, c]));

// Growth stages a plot can show: 0 seed, 1 sprout, 2 growing, 3 ripe.
export const STAGE_NAMES = ['Seed', 'Sprout', 'Growing', 'Ripe'];

// Tools the player can hold. Keys 1-3 switch between them.
export const TOOLS = [
  { id: 'plant', name: 'Seed Pouch', key: '1', hint: 'Click a plot to sow the chosen seed' },
  { id: 'water', name: 'Watering Can', key: '2', hint: 'Click a plot to water it' },
  { id: 'harvest', name: 'Harvest Basket', key: '3', hint: 'Click a ripe crop to pick it' },
];

// Weather for a day. Rain waters every bed for free; a heatwave bakes
// the soil so nothing grows that night.
export const WEATHERS = ['sunny', 'cloudy', 'rainy', 'heatwave'];
export const WEATHER_LABEL = {
  sunny: 'Sunny',
  cloudy: 'Cloudy',
  rainy: 'Rainy',
  heatwave: 'Heatwave',
};
export const WEATHER_ICON = {
  sunny: '☀',
  cloudy: '☁',
  rainy: '🌧',
  heatwave: '🔥',
};

// Chance (out of 1) of each weather when a new day is rolled.
export const WEATHER_CHANCES = { sunny: 0.45, cloudy: 0.25, rainy: 0.2, heatwave: 0.1 };

// A ripe crop left standing for this many nights withers away.
export const WITHER_NIGHTS = 2;

// Messages shown when the player tries something that cannot work.
export const NOTES = {
  needSeed: 'Out of those seeds — buy more at the market.',
  needCoins: 'Not enough coins for those seeds.',
  notRipe: 'Not ripe yet — keep it watered and wait a night.',
  dryBed: 'That bed is dry — water it so the crop grows tonight.',
  emptyBed: 'Nothing sown here yet.',
  withered: 'That crop withered — clear it and sow something new.',
  cleared: 'Cleared the withered crop.',
  planted: (name) => `Sowed ${name}. Water it tonight!`,
  watered: 'Watered. It will grow overnight.',
  alreadyWet: 'Already watered today.',
  harvested: (name, coins) => `Picked ${name} — earned ${coins} coins!`,
};
