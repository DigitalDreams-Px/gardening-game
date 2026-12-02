// Sunpatch Garden — scenes: which screen the player sees and how we get there.
// The garden itself is always the play scene; title, day summary and the
// end screen are overlays on top of it. Input drives the transitions.

import { GOAL_COINS, TOTAL_DAYS } from './config.js';

export function isOverlay(state) {
  return state.scene !== 'play';
}

export function titleLines() {
  return [
    'Plant seeds in the beds, water them, and harvest when ripe.',
    'Sell the harvest to earn coins. Reach 200 coins by the end of Day 28.',
    'Crops love some seasons and sulk in others — plant what the season rewards.',
    'Dry soil grows nothing: water every day, especially in summer.',
  ];
}

export function summaryLines(state) {
  if (!state.summary) return [];
  const s = state.summary;
  const lines = [s.text];
  if (s.lastDay) {
    lines.push(`The garden earned ${state.earned} of ${GOAL_COINS} coins over ${TOTAL_DAYS} days.`);
  }
  return lines;
}

export function endLines(state) {
  if (state.won) {
    return [
      `You did it! ${state.earned} coins earned — the Sunpatch harvest is a triumph.`,
      `Finished with ${TOTAL_DAYS - state.day + 1} day${TOTAL_DAYS - state.day + 1 === 1 ? '' : 's'} to spare.`,
      `Planted ${state.plantedTotal}, watered ${state.wateredTotal} times, harvested ${state.harvestedTotal}.`,
      'Click anywhere to play again.',
    ];
  }
  return [
    `The season ended at ${state.earned} of ${GOAL_COINS} coins — just short of the goal.`,
    `Planted ${state.plantedTotal}, watered ${state.wateredTotal} times, harvested ${state.harvestedTotal}.`,
    'Tip: fast crops like lettuce fund the slow, big payers like pumpkin.',
    'Click anywhere to try again.',
  ];
}
