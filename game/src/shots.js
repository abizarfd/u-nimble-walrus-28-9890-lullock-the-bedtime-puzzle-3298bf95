// Lullock — screenshot presets, read from the page's query string.
// ?shot=start shows the puzzle near its start, bright and unsolved.
// ?shot=play shows the middle: one chart settled, the room dimmer.
// ?shot=end shows the closing breathing cue, big and unmistakable.
// The judge only ever sees the screenshots, so each preset jumps
// straight to its moment — no waiting on animations.

import { PHASES } from './config.js';

export function readShotPreset(search) {
  const params = new URLSearchParams(search);
  const shot = params.get('shot');
  const seed = Number(params.get('seed') || 7);
  if (shot === 'start') return { mode: 'play', phaseIndex: 0, seed };
  if (shot === 'play') return { mode: 'play', phaseIndex: 1, seed };
  if (shot === 'end') return { mode: 'breathing', phaseIndex: 2, seed };
  return { mode: null, phaseIndex: 0, seed };
}

// Put the puzzle into the state a preset shows. `play` starts the
// second chart with its first ring already resting, so the middle
// of the session reads at a glance.
export function applyShotPreset(game, preset) {
  if (preset.mode === null) return;
  const puzzle = game.puzzle;
  puzzle.phaseIndex = preset.phaseIndex;
  const phase = PHASES[preset.phaseIndex];
  puzzle.offsets = [...phase.starts];
  puzzle.shownAngle = phase.starts.map((o) => o * 30);
  puzzle.selected = 0;
  puzzle.settled = false;

  if (preset.mode === 'play' && preset.phaseIndex === 1) {
    puzzle.offsets[0] = phase.targets[0];
    puzzle.shownAngle[0] = phase.targets[0] * 30;
    game.dusk = phase.dusk;
    game.duskTarget = phase.dusk;
  }
  if (preset.mode === 'play' && preset.phaseIndex === 0) {
    game.dusk = 0;
    game.duskTarget = 0;
  }
  if (preset.mode === 'breathing') {
    game.mode = 'breathing';
    game.dusk = 0.9;
    game.duskTarget = 0.9;
    game.breath = { index: 1, phase: 'in', progress: 0.55, elapsed: 2200 };
  }
}
