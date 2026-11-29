// Lullock — everything the eye sees, drawn on one canvas.
// The scene is a lighthouse cliff at night, a brass dial of three
// rings, and a small chart that says where the lantern glasses rest.
// `dusk` (0..1) darkens the whole scene gradually — never a jump.

import { BREATH, DIAL, PALETTE, PHASES, RINGS, VIEW } from './config.js';
import { BUTTONS } from './input.js';
import { mulberry32, range } from './random.js';

function hexRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function lerpColor(a, b, t) {
  const ca = hexRgb(a);
  const cb = hexRgb(b);
  const mix = ca.map((v, i) => Math.round(v + (cb[i] - v) * t));
  return `rgb(${mix[0]}, ${mix[1]}, ${mix[2]})`;
}

function withAlpha(color, alpha) {
  // Accepts '#rrggbb' or 'rgb(r, g, b)' (the latter is what
  // lerpColor returns) and adds an alpha channel to it.
  let r;
  let g;
  let b;
  if (color.startsWith('rgb(')) {
    [r, g, b] = color
      .slice(4, -1)
      .split(',')
      .map((v) => Number(v.trim()));
  } else {
    [r, g, b] = hexRgb(color);
  }
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function createStars(seed, count) {
  const rand = mulberry32(seed);
  const stars = [];
  for (let i = 0; i < count; i++) {
    stars.push({
      x: range(rand, 20, VIEW.width - 20),
      y: range(rand, 20, 560),
      r: range(rand, 0.7, 2.1),
      twinkle: range(rand, 0.4, 1.4),
      offset: range(rand, 0, Math.PI * 2),
    });
  }
  return stars;
}

function roundRectPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawText(ctx, text, x, y, font, color, align = 'left') {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(text, x, y);
}

// Angle for a detent: detent 0 is straight up, clockwise.
export function detentAngle(detent) {
  return (detent * DIAL.degreesPerDetent - 90) * (Math.PI / 180);
}

function pointOnRing(radius, angleRad) {
  return {
    x: DIAL.centerX + radius * Math.cos(angleRad),
    y: DIAL.centerY + radius * Math.sin(angleRad),
  };
}

function drawSky(ctx, dusk, stars, time) {
  const top = lerpColor(PALETTE.skyTop[0], PALETTE.skyTop[1], dusk);
  const bottom = lerpColor(PALETTE.skyBottom[0], PALETTE.skyBottom[1], dusk);
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  grad.addColorStop(0, top);
  grad.addColorStop(0.72, bottom);
  grad.addColorStop(1, bottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  // The moon, high and clear of the chart panel, a little clearer
  // as night deepens.
  const moonX = 700;
  const moonY = 70;
  const moonGlow = ctx.createRadialGradient(moonX, moonY, 8, moonX, moonY, 90);
  moonGlow.addColorStop(0, `rgba(232, 228, 216, ${0.5 + dusk * 0.2})`);
  moonGlow.addColorStop(0.35, `rgba(232, 228, 216, ${0.16})`);
  moonGlow.addColorStop(1, 'rgba(232, 228, 216, 0)');
  ctx.fillStyle = moonGlow;
  ctx.fillRect(moonX - 90, moonY - 90, 180, 180);
  ctx.fillStyle = `rgba(238, 234, 220, ${0.75 + dusk * 0.2})`;
  ctx.beginPath();
  ctx.arc(moonX, moonY, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = `rgba(200, 196, 180, ${0.5 + dusk * 0.2})`;
  ctx.beginPath();
  ctx.arc(moonX - 9, moonY - 6, 6, 0, Math.PI * 2);
  ctx.arc(moonX + 10, moonY + 9, 4, 0, Math.PI * 2);
  ctx.fill();

  // Stars come out as the lamp dims.
  for (const star of stars) {
    const tw = 0.55 + 0.45 * Math.sin(time / 1000 * star.twinkle + star.offset);
    ctx.fillStyle = `rgba(232, 228, 216, ${(0.15 + dusk * 0.75) * tw})`;
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawSea(ctx, dusk, time) {
  const seaTop = 742;
  ctx.fillStyle = lerpColor(PALETTE.sea[0], PALETTE.sea[1], dusk);
  ctx.fillRect(0, seaTop, VIEW.width, VIEW.height - seaTop);
  ctx.strokeStyle = `rgba(232, 228, 216, ${0.16 - dusk * 0.06})`;
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 3; i++) {
    const y = seaTop + 14 + i * 16;
    const drift = Math.sin(time / 2600 + i * 2.1) * 8;
    ctx.beginPath();
    for (let x = 0; x <= VIEW.width; x += 40) {
      const yy = y + Math.sin(x / 90 + i + time / 3000) * 2;
      if (x === 0) ctx.moveTo(x + drift, yy);
      else ctx.lineTo(x + drift, yy);
    }
    ctx.stroke();
  }
}

function drawLighthouse(ctx, dusk) {
  // The cliff the lighthouse stands on, bottom left.
  ctx.fillStyle = lerpColor('#2a2f4a', '#12172e', dusk);
  ctx.beginPath();
  ctx.moveTo(0, 800);
  ctx.lineTo(0, 700);
  ctx.quadraticCurveTo(140, 668, 300, 700);
  ctx.quadraticCurveTo(360, 716, 380, 742);
  ctx.lineTo(380, 800);
  ctx.closePath();
  ctx.fill();

  // The tower: a tapered silhouette, darker as night deepens.
  const glow = 1 - dusk * 0.75;
  const lampX = 118;
  const lampY = 566;
  const halo = ctx.createRadialGradient(lampX, lampY, 4, lampX, lampY, 150 * glow + 30);
  halo.addColorStop(0, `rgba(242, 192, 120, ${0.5 * glow + 0.08})`);
  halo.addColorStop(1, 'rgba(242, 192, 120, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(lampX - 180, lampY - 180, 360, 360);

  ctx.fillStyle = lerpColor('#232840', '#0e1226', dusk);
  ctx.beginPath();
  ctx.moveTo(88, 700);
  ctx.lineTo(100, 590);
  ctx.lineTo(136, 590);
  ctx.lineTo(148, 700);
  ctx.closePath();
  ctx.fill();
  // Gallery and lamp room.
  ctx.fillRect(94, 582, 48, 10);
  ctx.fillStyle = `rgba(242, 192, 120, ${0.35 + 0.55 * glow})`;
  ctx.fillRect(104, 560, 28, 22);
  ctx.fillStyle = lerpColor('#232840', '#0e1226', dusk);
  ctx.beginPath();
  ctx.moveTo(100, 560);
  ctx.lineTo(118, 544);
  ctx.lineTo(136, 560);
  ctx.closePath();
  ctx.fill();
  // Two small lit windows, going dark with the night.
  ctx.fillStyle = `rgba(242, 192, 120, ${0.55 * glow + 0.05})`;
  ctx.fillRect(110, 622, 16, 12);
  ctx.fillRect(110, 656, 16, 12);

  // Wren, the keeper, sitting on the cliff edge with her own
  // small lantern — a dark shape against the sea, easy to find.
  const wx = 268;
  const wy = 724;
  ctx.fillStyle = lerpColor('#1c2138', '#0a0e20', dusk);
  ctx.beginPath();
  ctx.arc(wx, wy - 26, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(wx - 12, wy);
  ctx.quadraticCurveTo(wx - 14, wy - 22, wx - 2, wy - 20);
  ctx.lineTo(wx + 8, wy - 20);
  ctx.quadraticCurveTo(wx + 14, wy - 12, wx + 12, wy);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = `rgba(242, 192, 120, ${0.5 + 0.4 * glow})`;
  ctx.beginPath();
  ctx.arc(wx + 22, wy - 4, 4.5, 0, Math.PI * 2);
  ctx.fill();
}

function drawDial(ctx, game) {
  const { puzzle, dusk, time } = game;
  const cx = DIAL.centerX;
  const cy = DIAL.centerY;

  // A faint halo behind the dial, brightest at first light.
  const halo = ctx.createRadialGradient(cx, cy, 40, cx, cy, 260);
  halo.addColorStop(0, `rgba(242, 192, 120, ${0.14 * (1 - dusk)})`);
  halo.addColorStop(1, 'rgba(242, 192, 120, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(cx - 260, cy - 260, 520, 520);

  // The brass hub.
  ctx.fillStyle = lerpColor(PALETTE.brass, PALETTE.brassDim, dusk);
  ctx.beginPath();
  ctx.arc(cx, cy, 52, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(232, 224, 208, 0.35)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = withAlpha(PALETTE.ink, 0.85);
  ctx.font = '26px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('☾', cx, cy + 1);

  // The three rings, each drawn at its eased angle.
  DIAL.radii.forEach((radius, i) => {
    const ring = RINGS[i];
    const selected = puzzle.selected === i;
    const settled = puzzle.offsets[i] === PHASES[puzzle.phaseIndex].targets[i];
    const angleDeg = puzzle.shownAngle[i];

    ctx.lineWidth = selected ? 7 : 5;
    ctx.strokeStyle = selected
      ? withAlpha(ring.color, 0.95)
      : withAlpha(lerpColor(PALETTE.brass, PALETTE.brassDim, dusk), 0.9);
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.stroke();

    // Tick marks around the ring, one per detent.
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = withAlpha(PALETTE.ink, 0.28);
    for (let d = 0; d < DIAL.detents; d++) {
      const a = detentAngle(d);
      const inner = pointOnRing(radius - 12, a);
      const outer = pointOnRing(radius + 12, a);
      ctx.beginPath();
      ctx.moveTo(inner.x, inner.y);
      ctx.lineTo(outer.x, outer.y);
      ctx.stroke();
    }

    // The chart mark: a hollow circle where this ring's glass rests.
    const target = pointOnRing(radius, detentAngle(PHASES[puzzle.phaseIndex].targets[i]));
    ctx.lineWidth = 2;
    ctx.strokeStyle = settled
      ? withAlpha(ring.color, 0.95)
      : withAlpha(ring.color, 0.45);
    ctx.setLineDash([4, 5]);
    ctx.beginPath();
    ctx.arc(target.x, target.y, 13, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // The painted decoy stars, fixed to the ring.
    ring.decoys.forEach((detent) => {
      const a = detentAngle(detent) + (angleDeg * Math.PI) / 180;
      const p = pointOnRing(radius, a);
      drawStar(ctx, p.x, p.y, 5, withAlpha(PALETTE.ink, 0.4));
    });

    // The lantern glass itself, glowing on its ring. Its number is
    // the ring's number, matching the chart legend.
    const glassAngle = detentAngle(0) + (angleDeg * Math.PI) / 180;
    const g = pointOnRing(radius, glassAngle);
    const glowR = settled ? 26 + Math.sin(time / 500) * 3 : 20;
    const glow = ctx.createRadialGradient(g.x, g.y, 2, g.x, g.y, glowR);
    glow.addColorStop(0, withAlpha(ring.color, 0.9));
    glow.addColorStop(1, withAlpha(ring.color, 0));
    ctx.fillStyle = glow;
    ctx.fillRect(g.x - glowR, g.y - glowR, glowR * 2, glowR * 2);
    ctx.fillStyle = ring.color;
    ctx.beginPath();
    ctx.arc(g.x, g.y, settled ? 10 : 8.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(20, 24, 46, 0.85)';
    ctx.font = 'bold 11px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(i + 1), g.x, g.y + 0.5);
  });

  // When a chart settles, one soft thread joins the three glasses.
  if (game.lockGlow > 0.01) {
    ctx.strokeStyle = `rgba(242, 192, 120, ${0.7 * game.lockGlow})`;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    DIAL.radii.forEach((radius, i) => {
      const a = detentAngle(PHASES[puzzle.phaseIndex].targets[i]);
      const p = pointOnRing(radius, a);
      if (i === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    });
    ctx.closePath();
    ctx.stroke();
  }
}

function drawStar(ctx, x, y, size, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 - Math.PI / 2;
    const r = i % 2 === 0 ? size : size * 0.4;
    const px = x + r * Math.cos(a);
    const py = y + r * Math.sin(a);
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

function drawChart(ctx, game) {
  const { puzzle, dusk } = game;
  const phase = PHASES[puzzle.phaseIndex];
  const x = 800;
  const y = 96;
  const w = 400;
  const h = 268;

  ctx.fillStyle = PALETTE.panel;
  roundRectPath(ctx, x, y, w, h, 18);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelLine;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  drawText(ctx, 'NIGHT CHART', x + 24, y + 36, '600 15px system-ui, sans-serif', withAlpha(PALETTE.ink, 0.75));
  drawText(ctx, 'where the lanterns rest', x + 24, y + 60, 'italic 15px Georgia, serif', withAlpha(PALETTE.inkDim, 0.9));

  // A small map of the dial: three dots at their target angles.
  const mx = x + 96;
  const my = y + 172;
  ctx.strokeStyle = withAlpha(PALETTE.ink, 0.35);
  ctx.lineWidth = 2;
  [26, 46, 66].forEach((r) => {
    ctx.beginPath();
    ctx.arc(mx, my, r, 0, Math.PI * 2);
    ctx.stroke();
  });
  RINGS.forEach((ring, i) => {
    const a = detentAngle(phase.targets[i]);
    const px = mx + [26, 46, 66][i] * Math.cos(a);
    const py = my + [26, 46, 66][i] * Math.sin(a);
    ctx.fillStyle = ring.color;
    ctx.beginPath();
    ctx.arc(px, py, 8, 0, Math.PI * 2);
    ctx.fill();
  });
  drawText(ctx, '☾', mx, my + 1, '20px Georgia, serif', withAlpha(PALETTE.ink, 0.8), 'center');

  const tx = x + 210;
  drawText(ctx, phase.chartNote, tx, y + 128, 'italic 16px Georgia, serif', withAlpha(PALETTE.ink, 0.9));
  RINGS.forEach((ring, i) => {
    const rowY = y + 162 + i * 34;
    const settled = puzzle.offsets[i] === phase.targets[i];
    ctx.fillStyle = ring.color;
    ctx.beginPath();
    ctx.arc(tx, rowY - 5, 6, 0, Math.PI * 2);
    ctx.fill();
    drawText(ctx, `${i + 1} · ${ring.name}`, tx + 16, rowY, '15px system-ui, sans-serif', withAlpha(PALETTE.ink, 0.9));
    drawText(
      ctx,
      settled ? 'resting ✓' : 'turn me',
      tx + 130, rowY, 'italic 14px Georgia, serif',
      withAlpha(settled ? '#a8d8a0' : PALETTE.inkDim, 0.95),
    );
  });
  void dusk;
}

function drawChrome(ctx, game) {
  const { puzzle, dusk, muted } = game;
  const phase = PHASES[puzzle.phaseIndex];

  // Title, top left.
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  try {
    ctx.letterSpacing = '7px';
  } catch {
    // Older canvas: spacing is a nicety, not a need.
  }
  drawText(ctx, 'LULLOCK', 40, 62, '44px Georgia, serif', withAlpha(PALETTE.ink, 0.95));
  try {
    ctx.letterSpacing = '0px';
  } catch {
    // Reset for the lines that follow.
  }
  drawText(ctx, "Wren's three lantern rings", 42, 92, 'italic 19px Georgia, serif', withAlpha(PALETTE.inkDim, 0.95));
  drawText(
    ctx,
    'Turn a ring, settle its lantern on the chart mark. Nothing hurries here.',
    42, 122, '15px system-ui, sans-serif', withAlpha(PALETTE.inkDim, 0.85),
  );

  // Phase, top right.
  drawText(ctx, phase.name, 1240, 62, '28px Georgia, serif', withAlpha(PALETTE.ink, 0.95), 'right');
  drawText(ctx, phase.sub, 1240, 90, 'italic 16px Georgia, serif', withAlpha(PALETTE.inkDim, 0.9), 'right');

  // Turn buttons under the dial, with their hint. The triangles
  // are drawn as paths, never glyphs, so they point the right way
  // in every font the machine happens to have.
  const left = BUTTONS.turnLeft;
  const right = BUTTONS.turnRight;
  [left, right].forEach((b, i) => {
    ctx.fillStyle = PALETTE.panel;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelLine;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    const dir = i === 0 ? -1 : 1;
    ctx.fillStyle = withAlpha(PALETTE.ink, 0.9);
    ctx.beginPath();
    ctx.moveTo(b.x + dir * 10, b.y);
    ctx.lineTo(b.x - dir * 7, b.y - 9);
    ctx.lineTo(b.x - dir * 7, b.y + 9);
    ctx.closePath();
    ctx.fill();
  });
  drawText(ctx, 'turn the ring', 460, 716, 'italic 15px Georgia, serif', withAlpha(PALETTE.inkDim, 0.85), 'center');
  drawText(ctx, 'click a ring, or press 1-2-3 then the arrow keys', 460, 738, '13px system-ui, sans-serif', withAlpha(PALETTE.inkDim, 0.65), 'center');

  // The sound meter: five bars that go out one by one, so the
  // quieting is visible even with the sound off.
  const meterX = 1010;
  const meterY = 706;
  drawText(ctx, 'the room grows quieter', meterX, meterY - 12, 'italic 15px Georgia, serif', withAlpha(PALETTE.inkDim, 0.9));
  for (let i = 0; i < 5; i++) {
    const lit = i < phase.soundBars;
    ctx.fillStyle = lit ? withAlpha('#f2c078', 0.85) : 'rgba(232, 224, 208, 0.14)';
    roundRectPath(ctx, meterX + i * 26, meterY, 18, 22 - i * 2, 4);
    ctx.fill();
  }
  // Mute button, beside the meter.
  ctx.fillStyle = PALETTE.panel;
  ctx.beginPath();
  ctx.arc(1226, 728, 20, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelLine;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  drawText(ctx, muted ? '✕' : '♪', 1226, 728 + 6, '17px system-ui, sans-serif', withAlpha(PALETTE.ink, 0.9), 'center');

  void dusk;
}

function drawBreathing(ctx, game) {
  const { breath, dusk } = game;
  // The room goes darker still for the breathing cue.
  ctx.fillStyle = `rgba(8, 10, 26, ${0.45 + dusk * 0.2})`;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  // The breath circle grows as the player breathes in and shrinks
  // as they breathe out — the same slow tempo, both directions.
  const t = breath.progress;
  const radius =
    breath.phase === 'in'
      ? BREATH.minRadius + (BREATH.maxRadius - BREATH.minRadius) * t
      : BREATH.maxRadius - (BREATH.maxRadius - BREATH.minRadius) * t;
  const cx = VIEW.width / 2;
  const cy = 380;

  // Three faint rings mark the three breaths.
  for (let i = 0; i < BREATH.count; i++) {
    ctx.strokeStyle = `rgba(242, 192, 120, ${i < breath.index ? 0.7 : 0.18})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx - 150 + i * 150, 620, 10, 0, Math.PI * 2);
    ctx.stroke();
    if (i < breath.index) {
      ctx.fillStyle = 'rgba(242, 192, 120, 0.7)';
      ctx.beginPath();
      ctx.arc(cx - 150 + i * 150, 620, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const glow = ctx.createRadialGradient(cx, cy, 10, cx, cy, radius + 40);
  glow.addColorStop(0, 'rgba(242, 192, 120, 0.5)');
  glow.addColorStop(0.7, 'rgba(242, 192, 120, 0.14)');
  glow.addColorStop(1, 'rgba(242, 192, 120, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(cx - radius - 60, cy - radius - 60, (radius + 60) * 2, (radius + 60) * 2);
  ctx.strokeStyle = 'rgba(242, 192, 120, 0.9)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.stroke();

  const inBreath = breath.phase === 'in';
  drawText(
    ctx,
    inBreath ? 'breathe in…' : 'breathe out…',
    cx, cy + 8, '40px Georgia, serif', withAlpha(PALETTE.ink, 0.97), 'center',
  );
  drawText(
    ctx,
    `breath ${Math.min(breath.index + 1, BREATH.count)} of ${BREATH.count} — slow, all the way down`,
    cx, 700, 'italic 18px Georgia, serif', withAlpha(PALETTE.inkDim, 0.9), 'center',
  );
  drawText(ctx, 'LULLOCK', cx, 120, '30px Georgia, serif', withAlpha(PALETTE.ink, 0.7), 'center');
}

function drawGoodnight(ctx, game) {
  ctx.fillStyle = 'rgba(8, 10, 26, 0.72)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  drawText(ctx, 'The lamp is out.', 640, 340, '46px Georgia, serif', withAlpha(PALETTE.ink, 0.97), 'center');
  drawText(ctx, 'Goodnight, Wren.', 640, 396, 'italic 28px Georgia, serif', withAlpha('#f2c078', 0.95), 'center');
  drawText(
    ctx,
    'Three lanterns resting, the sea asleep, the room dark and quiet.',
    640, 448, '17px system-ui, sans-serif', withAlpha(PALETTE.inkDim, 0.9), 'center',
  );
  ctx.fillStyle = PALETTE.panel;
  roundRectPath(ctx, 640 - 150, 622 - 28, 300, 56, 28);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelLine;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  drawText(ctx, 'turn the rings again', 640, 622 + 6, '18px Georgia, serif', withAlpha(PALETTE.ink, 0.95), 'center');
  void game;
}

// The whole scene, in order. `game` carries puzzle, dusk, mode,
// breath, stars, time, muted and lockGlow.
export function drawScene(ctx, game) {
  const { dusk, stars, time, mode } = game;
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  drawSky(ctx, dusk, stars, time);
  drawSea(ctx, dusk, time);
  drawLighthouse(ctx, dusk);

  // The veil: the scene behind the puzzle darkens with the night,
  // while the dial itself stays readable.
  ctx.fillStyle = `rgba(10, 12, 30, ${dusk * 0.3})`;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  if (mode === 'breathing') {
    drawBreathing(ctx, game);
    return;
  }
  if (mode === 'goodnight') {
    drawGoodnight(ctx, game);
    return;
  }

  drawDial(ctx, game);
  drawChart(ctx, game);
  drawChrome(ctx, game);
}
