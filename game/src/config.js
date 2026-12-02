// Sunpatch Garden — config.js
// Every number that tunes the game lives here: the crops, the seasons,
// the market prices and the win goal. Nothing else in the game hard-codes
// a crop name or a price, so balancing is a one-file job.

export const CANVAS_W = 864;
export const CANVAS_H = 510;

export const COLS = 6;
export const ROWS = 4;
export const PLOT_COUNT = COLS * ROWS;

// A season lasts this many days; a full year is four seasons.
export const DAYS_PER_SEASON = 7;
export const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];
export const SEASON_COLOURS = {
  Spring: '#7ec850',
  Summer: '#f2b705',
  Autumn: '#e07b39',
  Winter: '#7fb3d5',
};

// The coin goal: reach it before the year ends to win the Harvest Festival.
export const COIN_GOAL = 250;
export const START_COINS = 40;
export const TOTAL_DAYS = DAYS_PER_SEASON * SEASONS.length;

// Crops. growDays is how many watered nights a seed needs to ripen.
// favourite is the season the crop loves: planted in it, it grows one
// night faster and pays a bonus on harvest. yield is coins per harvest.
export const CROPS = [
  {
    id: 'tomato',
    name: 'Sunny Tomato',
    short: 'Tomato',
    seedCost: 4,
    growDays: 3,
    yield: 12,
    favourite: 'Summer',
    leaf: '#2f9e44',
    fruit: '#e03131',
    sprout: '#69b34c',
  },
  {
    id: 'carrot',
    name: 'Crunchy Carrot',
    short: 'Carrot',
    seedCost: 3,
    growDays: 2,
    yield: 8,
    favourite: 'Spring',
    leaf: '#37b24d',
    fruit: '#fd7e14',
    sprout: '#8ce99a',
  },
  {
    id: 'pumpkin',
    name: 'Golden Pumpkin',
    short: 'Pumpkin',
    seedCost: 8,
    growDays: 5,
    yield: 25,
    favourite: 'Autumn',
    leaf: '#2b8a3e',
    fruit: '#f08c00',
    sprout: '#74c69d',
  },
  {
    id: 'sunflower',
    name: 'Happy Sunflower',
    short: 'Sunflower',
    seedCost: 6,
    growDays: 4,
    yield: 18,
    favourite: 'Summer',
    leaf: '#40a02e',
    fruit: '#ffd43b',
    sprout: '#a9e34b',
  },
];

export const CROP_BY_ID = Object.fromEntries(CROPS.map((c) => [c.id, c]));

// Growth stages shown on a plot: 0 seed, 1 sprout, 2 growing, 3 ripe.
export const STAGE_NAMES = ['Seed', 'Sprout', 'Growing', 'Ripe'];

// Tools the player can hold. Keys 1-3 switch between them.
export const TOOLS = [
  { id: 'plant', name: 'Seed Pouch', key: '1', hint: 'Click a plot to plant the chosen seed' },
  { id: 'water', name: 'Watering Can', key: '2', hint: 'Click a plot to water it' },
  { id: 'harvest', name: 'Harvest Basket', key: '3', hint: 'Click a ripe crop to harvest it' },
];

// Weather for a day. Rain waters every plot for free; a heatwave dries
// unwatered plots out so they cannot grow that night.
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

// A ripe crop left unharvested for this many nights withers away.
export const WITHER_NIGHTS = 2;

// Messages the game shows when the player tries something that cannot work.
export const HINTS = {
  needSeed: 'No seeds of that crop left — buy more at the market.',
  needCoins: 'Not enough coins for those seeds.',
  notRipe: 'That crop is not ripe yet — water it and wait a night.',
  dryPlot: 'That plot is dry — water it so the crop can grow tonight.',
  emptyPlot: 'Nothing planted here yet.',
  withered: 'That crop withered — clear it and plant something new.',
};
