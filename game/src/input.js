// Lullock — hands on the game: mouse, touch and keyboard.
// This file only answers "where did the player point, and what key
// did they press". What the game does about it lives in main.js.

import { DIAL } from './config.js';

// Every clickable thing, in one place, so the drawing in render.js
// and the hit-testing here can never drift apart.
export const BUTTONS = {
  turnLeft: { x: 366, y: 680, r: 27 },
  turnRight: { x: 554, y: 680, r: 27 },
  mute: { x: 1226, y: 728, r: 20 },
  again: { x: 640, y: 622, w: 300, h: 56 },
};

export function pointInCircle(x, y, circle) {
  const dx = x - circle.x;
  const dy = y - circle.y;
  return dx * dx + dy * dy <= circle.r * circle.r;
}

export function pointInRect(x, y, rect) {
  return (
    x >= rect.x - rect.w / 2 &&
    x <= rect.x + rect.w / 2 &&
    y >= rect.y - rect.h / 2 &&
    y <= rect.y + rect.h / 2
  );
}

// Which ring band (inner 0, middle 1, outer 2) holds this point,
// or -1 when the point is not on any ring.
export function ringAt(x, y) {
  const dx = x - DIAL.centerX;
  const dy = y - DIAL.centerY;
  const dist = Math.sqrt(dx * dx + dy * dy);
  if (dist > DIAL.radii[2] + 24) return -1;
  let best = -1;
  let bestGap = Infinity;
  DIAL.radii.forEach((radius, i) => {
    const gap = Math.abs(dist - radius);
    if (gap < 24 && gap < bestGap) {
      best = i;
      bestGap = gap;
    }
  });
  return best;
}

// Angle around the dial, in degrees, with 0 straight up.
export function angleAt(x, y) {
  const dx = x - DIAL.centerX;
  const dy = y - DIAL.centerY;
  const deg = (Math.atan2(dx, -dy) * 180) / Math.PI;
  return (deg + 360) % 360;
}

// Shortest signed hop between two dial angles, in degrees.
export function angleDelta(from, to) {
  let d = (to - from + 540) % 360;
  return d - 180;
}

export function buttonAt(x, y) {
  if (pointInCircle(x, y, BUTTONS.turnLeft)) return 'turnLeft';
  if (pointInCircle(x, y, BUTTONS.turnRight)) return 'turnRight';
  if (pointInCircle(x, y, BUTTONS.mute)) return 'mute';
  if (pointInRect(x, y, BUTTONS.again)) return 'again';
  return null;
}

// Keyboard: arrows turn the selected ring, 1/2/3 pick a ring,
// M quiets the sound, R starts the session over. Nothing here is
// timed or scored — a key is just a slow turn.
export function keyAction(event) {
  const key = event.key;
  if (key === 'ArrowLeft' || key === 'a' || key === 'A') return 'left';
  if (key === 'ArrowRight' || key === 'd' || key === 'D') return 'right';
  if (key === 'ArrowUp' || key === 'w' || key === 'W') return 'prevRing';
  if (key === 'ArrowDown' || key === 's' || key === 'S') return 'nextRing';
  if (key === '1') return 'ring0';
  if (key === '2') return 'ring1';
  if (key === '3') return 'ring2';
  if (key === 'm' || key === 'M') return 'mute';
  if (key === 'r' || key === 'R') return 'restart';
  if (key === 'Enter' || key === ' ') return 'confirm';
  return null;
}
