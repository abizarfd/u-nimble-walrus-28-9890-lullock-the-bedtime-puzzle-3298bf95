// Lullock — the puzzle itself: three rings, one lantern glass each,
// and the charts that say where the glasses must rest.
// No drawing here, no input here — just the slow turning state.

import { DIAL, PHASES, RINGS } from './config.js';

const DETENTS = DIAL.detents;

function wrapDetent(n) {
  return ((n % DETENTS) + DETENTS) % DETENTS;
}

// Shortest signed hop between two detents, e.g. 11 -> 0 is +1.
export function detentDelta(from, to) {
  let d = wrapDetent(to - from);
  if (d > DETENTS / 2) d -= DETENTS;
  return d;
}

export function createPuzzle() {
  return {
    phaseIndex: 0,
    // offset[i]: which detent ring i currently rests on.
    offsets: [...PHASES[0].starts],
    // shownAngle[i]: the angle the ring is drawn at, in degrees.
    // It eases toward offset * 30, so a turn is seen, not jumped.
    shownAngle: PHASES[0].starts.map((o) => o * DIAL.degreesPerDetent),
    selected: 0,
    settled: false,
  };
}

export function phaseOf(puzzle) {
  return PHASES[puzzle.phaseIndex];
}

export function targetDetent(puzzle, ring) {
  return phaseOf(puzzle).targets[ring];
}

export function ringSettled(puzzle, ring) {
  return puzzle.offsets[ring] === targetDetent(puzzle, ring);
}

export function puzzleSolved(puzzle) {
  return RINGS.every((_, i) => ringSettled(puzzle, i));
}

// Turn one ring one detent. Returns false when the ring cannot
// move (the puzzle is settling or the session has moved on).
export function turnRing(puzzle, ring, direction, locked) {
  if (locked) return false;
  if (direction !== 1 && direction !== -1) return false;
  puzzle.offsets[ring] = wrapDetent(puzzle.offsets[ring] + direction);
  puzzle.settled = false;
  return true;
}

// Ease every ring's drawn angle toward its resting detent.
// A step is slow on purpose: at most one detent per stepMillis.
export function easeRings(puzzle, deltaMillis) {
  const maxStep = (DIAL.degreesPerDetent * deltaMillis) / DIAL.stepMillis;
  for (let i = 0; i < RINGS.length; i++) {
    const target = puzzle.offsets[i] * DIAL.degreesPerDetent;
    let shown = puzzle.shownAngle[i];
    // Keep the drawn angle near the target so the ring never spins
    // the long way round after wrapping past detent 11 to 0.
    while (shown - target > 180) shown -= 360;
    while (target - shown > 180) shown += 360;
    const diff = target - shown;
    if (Math.abs(diff) <= maxStep) {
      puzzle.shownAngle[i] = target;
    } else {
      puzzle.shownAngle[i] = shown + Math.sign(diff) * maxStep;
    }
  }
}

export function ringsAtRest(puzzle) {
  return RINGS.every((_, i) => {
    let shown = puzzle.shownAngle[i];
    const target = puzzle.offsets[i] * DIAL.degreesPerDetent;
    while (shown - target > 180) shown -= 360;
    while (target - shown > 180) shown += 360;
    return Math.abs(target - shown) < 0.5;
  });
}

// Deal the next chart: fresh starts, a slow spin-in, nothing solved.
export function dealNextPhase(puzzle) {
  puzzle.phaseIndex += 1;
  const phase = phaseOf(puzzle);
  puzzle.offsets = [...phase.starts];
  puzzle.shownAngle = phase.starts.map((o) => o * DIAL.degreesPerDetent);
  puzzle.selected = 0;
  puzzle.settled = false;
}

export function resetPuzzle(puzzle) {
  puzzle.phaseIndex = 0;
  puzzle.offsets = [...PHASES[0].starts];
  puzzle.shownAngle = PHASES[0].starts.map((o) => o * DIAL.degreesPerDetent);
  puzzle.selected = 0;
  puzzle.settled = false;
}
