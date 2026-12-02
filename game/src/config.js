// Sunpatch Garden — configuration: crops, seasons, layout and tuning.
// Every number the game runs on lives here, so the other files stay logic.

export const CANVAS_W = 1280;
export const CANVAS_H = 800;

export const TOTAL_DAYS = 28;
export const DAYS_PER_SEASON = 7;
export const GOAL_COINS = 200;
export const START_COINS = 20;

export const SEASONS = [
  { name: 'Spring', color: '#8fce6e', dark: '#5da83c', blurb: 'Mild days, kind soil.' },
  { name: 'Summer', color: '#f2c14e', dark: '#d99413', blurb: 'Hot sun, thirsty soil.' },
  { name: 'Autumn', color: '#d97b3f', dark: '#b25a24', blurb: 'Cool air, slow and steady.' },
  { name: 'Winter', color: '#7fb2d9', dark: '#4a7ba6', blurb: 'Cold ground, everything crawls.' },
];

// A crop pays off on its own schedule: cheap fast crops fund slow big ones,
// and each crop has seasons it loves. Out of season it grows at half pace,
// in winter everything crawls.
export const CROPS = [
  {
    id: 'lettuce', name: 'Lettuce', cost: 3, sell: 6, days: 2,
    seasons: ['Spring', 'Summer'], color: '#5da83c', leaf: '#8ed06a',
    desc: 'Quick and crisp. Loves spring.',
  },
  {
    id: 'carrot', name: 'Carrot', cost: 4, sell: 9, days: 3,
    seasons: ['Spring', 'Summer'], color: '#e07b28', leaf: '#4f9e3a',
    desc: 'Sweet roots, ready in 3 days.',
  },
  {
    id: 'tomato', name: 'Tomato', cost: 6, sell: 15, days: 4,
    seasons: ['Summer'], color: '#d9392b', leaf: '#3e8f3a',
    desc: 'Sun-hungry summer star.',
  },
  {
    id: 'strawberry', name: 'Strawberry', cost: 8, sell: 18, days: 4,
    seasons: ['Spring'], color: '#e23b5e', leaf: '#3e8f3a',
    desc: 'Spring berries, worth the wait.',
  },
  {
    id: 'sunflower', name: 'Sunflower', cost: 7, sell: 16, days: 5,
    seasons: ['Summer'], color: '#f2b705', leaf: '#4f9e3a',
    desc: 'Tall, bright summer gold.',
  },
  {
    id: 'pumpkin', name: 'Pumpkin', cost: 10, sell: 26, days: 6,
    seasons: ['Autumn'], color: '#e07b28', leaf: '#3e8f3a',
    desc: 'Slow autumn giant, big payout.',
  },
];

export function cropById(id) {
  return CROPS.find((c) => c.id === id) ?? null;
}

// Water: a full can adds this much moisture, soil dries by this much a day.
export const WATER_ADD = 55;
export const DRY_PER_DAY = 30;
export const DRY_PER_DAY_SUMMER = 40;
export const DRY_PER_DAY_WINTER = 20;

// ---------------------------------------------------------------- layout

// The garden board: 6 beds across, 4 down.
export const BOARD = { x: 24, y: 134, cols: 6, rows: 4, plot: 96, gap: 10 };

// Right-hand column panels.
export const SHOP = { x: 676, y: 128, w: 580, h: 308 };
export const BASKET = { x: 676, y: 448, w: 580, h: 92 };
export const CONTROLS = { x: 676, y: 552, w: 580, h: 88 };
export const SEASON_PANEL = { x: 676, y: 652, w: 580, h: 84 };

// Bottom strips.
export const CALENDAR = { x: 24, y: 66, w: 1232, h: 48 };
export const LOG = { x: 24, y: 556, w: 626, h: 180 };
export const MESSAGE = { x: 24, y: 748, w: 1232, h: 32 };

export function plotRect(col, row) {
  return {
    x: BOARD.x + col * (BOARD.plot + BOARD.gap),
    y: BOARD.y + row * (BOARD.plot + BOARD.gap),
    w: BOARD.plot,
    h: BOARD.plot,
  };
}

// Seed cards: two columns, three rows inside the shop panel.
export function seedCardRect(index) {
  const col = index % 2;
  const row = Math.floor(index / 2);
  const w = (SHOP.w - 12) / 2;
  const h = 84;
  return {
    x: SHOP.x + col * (w + 12),
    y: SHOP.y + 30 + row * (h + 12),
    w,
    h,
  };
}

// Buttons inside the controls panel.
export const BUTTONS = {
  can: { x: CONTROLS.x, y: CONTROLS.y, w: 170, h: 88 },
  mute: { x: CONTROLS.x + 182, y: CONTROLS.y, w: 92, h: 88 },
  endDay: { x: CONTROLS.x + 286, y: CONTROLS.y, w: 294, h: 88 },
};

export const SELL_BUTTON = { x: BASKET.x + BASKET.w - 150, y: BASKET.y + 24, w: 130, h: 44 };

// Palette for the garden itself.
export const PALETTE = {
  skyTop: '#bfe3f2',
  skyBottom: '#e8f6df',
  grass: '#79b657',
  grassDark: '#5d9c42',
  soilDry: '#a9805a',
  soilWet: '#6e4a2f',
  soilLine: '#8a6a45',
  wood: '#8a5a33',
  woodDark: '#6e4525',
  panel: '#fff8e7',
  panelEdge: '#d9c49a',
  ink: '#3a2a18',
  inkSoft: '#6b543a',
  gold: '#f2b705',
  red: '#d9392b',
};
