// Lullock — Wren's three lantern rings.
// The session: turn each ring until its lantern glass rests on the
// chart mark. Three charts, each darker and quieter than the last,
// then three slow breaths, then sleep. No score, no timer, no fail
// state — the whole point is switching off.

import { BREATH, DIAL, PHASES, VIEW } from './config.js';
import { createAudio, ensureAudio, playSettleChime, setPadLevel, toggleMute } from './audio.js';
import { angleAt, angleDelta, buttonAt, keyAction, ringAt, BUTTONS } from './input.js';
import {
  createPuzzle,
  dealNextPhase,
  easeRings,
  puzzleSolved,
  resetPuzzle,
  ringsAtRest,
  turnRing,
} from './puzzle.js';
import { createStars, drawScene } from './render.js';
import { applyShotPreset, readShotPreset } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusLine = document.getElementById('status');

// Surface a startup error in the title, so a headless run can see it.
window.addEventListener('error', (event) => {
  document.title = `Lullock error: ${event.message}`;
});

function fitCanvas() {
  const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
  canvas.width = Math.round(VIEW.width * scale * window.devicePixelRatio);
  canvas.height = Math.round(VIEW.height * scale * window.devicePixelRatio);
  canvas.style.width = `${Math.round(VIEW.width * scale)}px`;
  canvas.style.height = `${Math.round(VIEW.height * scale)}px`;
  ctx.setTransform(canvas.width / VIEW.width, 0, 0, canvas.height / VIEW.height, 0, 0);
}

const game = {
  puzzle: createPuzzle(),
  // 'play' | 'settling' | 'dimming' | 'breathing' | 'goodnight'
  mode: 'play',
  dusk: 0,
  duskTarget: 0,
  lockGlow: 0,
  settleTimer: 0,
  dimTimer: 0,
  breath: { index: 0, phase: 'in', progress: 0, elapsed: 0 },
  stars: createStars(7, 90),
  time: 0,
  muted: false,
  audio: createAudio(),
  drag: null,
};

function announce(text) {
  statusLine.textContent = text;
}

function setMode(mode) {
  game.mode = mode;
  if (mode === 'play') {
    announce(
      `${PHASES[game.puzzle.phaseIndex].name}. Turn a ring, settle its lantern on the chart mark.`,
    );
  }
  if (mode === 'breathing') {
    announce('The last chart is settled. Three slow breaths, then sleep.');
  }
}

function beginSettle() {
  game.puzzle.settled = true;
  game.mode = 'settling';
  game.settleTimer = 0;
  game.lockGlow = 1;
  playSettleChime(game.audio);
  announce('The lanterns are resting. The room exhales.');
}

function beginDimming() {
  game.mode = 'dimming';
  game.dimTimer = 0;
  const next = PHASES[game.puzzle.phaseIndex + 1];
  if (next) game.duskTarget = next.dusk;
}

function beginBreathing() {
  setMode('breathing');
  game.breath = { index: 0, phase: 'in', progress: 0, elapsed: 0 };
  game.duskTarget = 0.9;
  setPadLevel(game.audio, 3);
}

function beginGoodnight() {
  game.mode = 'goodnight';
  setPadLevel(game.audio, 3);
  announce('The lamp is out. Goodnight, Wren.');
}

function restartSession() {
  resetPuzzle(game.puzzle);
  game.mode = 'play';
  game.dusk = 0;
  game.duskTarget = 0;
  game.lockGlow = 0;
  game.breath = { index: 0, phase: 'in', progress: 0, elapsed: 0 };
  setPadLevel(game.audio, 0);
  setMode('play');
}

// One slow turn of the selected ring.
function turnSelected(direction) {
  if (game.mode !== 'play') return;
  ensureAudio(game.audio);
  if (turnRing(game.puzzle, game.puzzle.selected, direction, false)) {
    if (puzzleSolved(game.puzzle)) beginSettle();
  }
}

function selectRing(index) {
  if (game.mode !== 'play') return;
  game.puzzle.selected = index;
  ensureAudio(game.audio);
}

function pointerPosition(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * VIEW.width,
    y: ((event.clientY - rect.top) / rect.height) * VIEW.height,
  };
}

canvas.addEventListener('pointerdown', (event) => {
  const { x, y } = pointerPosition(event);
  ensureAudio(game.audio);
  if (game.mode === 'goodnight') {
    if (buttonAt(x, y) === 'again') restartSession();
    return;
  }
  if (game.mode !== 'play') return;
  const button = buttonAt(x, y);
  if (button === 'turnLeft') return turnSelected(-1);
  if (button === 'turnRight') return turnSelected(1);
  if (button === 'mute') {
    game.muted = toggleMute(game.audio, game.puzzle.phaseIndex);
    return;
  }
  const ring = ringAt(x, y);
  if (ring !== -1) {
    selectRing(ring);
    game.drag = { ring, lastAngle: angleAt(x, y), accumulated: 0 };
    canvas.setPointerCapture(event.pointerId);
  }
});

canvas.addEventListener('pointermove', (event) => {
  if (!game.drag || game.mode !== 'play') return;
  const { x, y } = pointerPosition(event);
  const angle = angleAt(x, y);
  const delta = angleDelta(game.drag.lastAngle, angle);
  game.drag.lastAngle = angle;
  game.drag.accumulated += delta;
  // A full detent of dragging turns the ring one slow step.
  while (Math.abs(game.drag.accumulated) >= DIAL.degreesPerDetent) {
    const direction = game.drag.accumulated > 0 ? 1 : -1;
    game.drag.accumulated -= direction * DIAL.degreesPerDetent;
    if (!turnRing(game.puzzle, game.drag.ring, direction, false)) break;
    if (puzzleSolved(game.puzzle)) {
      game.drag = null;
      beginSettle();
      return;
    }
  }
});

function endDrag() {
  game.drag = null;
}
canvas.addEventListener('pointerup', endDrag);
canvas.addEventListener('pointercancel', endDrag);

window.addEventListener('keydown', (event) => {
  const action = keyAction(event);
  if (!action) return;
  if (action === 'left' || action === 'right') {
    event.preventDefault();
    turnSelected(action === 'left' ? -1 : 1);
    return;
  }
  if (action === 'prevRing' || action === 'nextRing') {
    event.preventDefault();
    const step = action === 'nextRing' ? 1 : -1;
    selectRing((game.puzzle.selected + step + 3) % 3);
    return;
  }
  if (action === 'ring0' || action === 'ring1' || action === 'ring2') {
    selectRing(Number(action.slice(-1)));
    return;
  }
  if (action === 'mute') {
    game.muted = toggleMute(game.audio, game.puzzle.phaseIndex);
    return;
  }
  if (action === 'restart' || action === 'confirm') {
    if (game.mode === 'goodnight') restartSession();
  }
});

window.addEventListener('resize', fitCanvas);

// The shot presets jump straight to their moment for screenshots.
const preset = readShotPreset(window.location.search);
if (preset.seed) game.stars = createStars(preset.seed, 90);
applyShotPreset(game, preset);
if (preset.mode === 'play') setMode('play');
if (preset.mode === 'breathing') setMode('breathing');

// A small handle for automated checks (headless runs read the
// session's mode and phase from here). It changes nothing the
// player sees.
window.__lullock = game;

let lastNow = performance.now();

function frame(now) {
  const delta = Math.min(now - lastNow, 100);
  lastNow = now;
  game.time += delta;

  // The dusk eases toward its target over seconds, never in a step.
  const duskRate = delta / 4000;
  game.dusk += (game.duskTarget - game.dusk) * Math.min(duskRate, 1);
  if (Math.abs(game.duskTarget - game.dusk) < 0.001) game.dusk = game.duskTarget;

  easeRings(game.puzzle, delta);

  if (game.mode === 'settling') {
    game.settleTimer += delta;
    if (game.settleTimer > 1400 && ringsAtRest(game.puzzle)) {
      if (game.puzzle.phaseIndex + 1 < PHASES.length) beginDimming();
      else beginBreathing();
    }
  }

  if (game.mode === 'dimming') {
    game.dimTimer += delta;
    game.lockGlow = Math.max(0, 1 - game.dimTimer / 2500);
    if (game.dimTimer > 4200) {
      dealNextPhase(game.puzzle);
      setPadLevel(game.audio, game.puzzle.phaseIndex);
      game.lockGlow = 0;
      setMode('play');
    }
  }

  if (game.mode === 'breathing') {
    const breath = game.breath;
    breath.elapsed += delta;
    const span = breath.phase === 'in' ? BREATH.inMillis : BREATH.outMillis;
    breath.progress = Math.min(breath.elapsed / span, 1);
    // Ease the circle: slow at both ends of the breath.
    const eased = breath.progress * breath.progress * (3 - 2 * breath.progress);
    breath.progress = eased;
    if (breath.elapsed >= span) {
      if (breath.phase === 'in') {
        breath.phase = 'out';
        breath.elapsed = 0;
        breath.progress = 0;
      } else if (breath.index + 1 < BREATH.count) {
        breath.index += 1;
        breath.phase = 'in';
        breath.elapsed = 0;
        breath.progress = 0;
      } else {
        beginGoodnight();
      }
    }
  }

  drawScene(ctx, game);
  requestAnimationFrame(frame);
}

fitCanvas();
setMode(game.mode === 'breathing' ? 'breathing' : 'play');
requestAnimationFrame(frame);
