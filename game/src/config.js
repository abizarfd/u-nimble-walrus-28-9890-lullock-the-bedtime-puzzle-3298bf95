// Lullock — Wren's three lantern rings.
// One file, one job: every number the game tunes on, in one place.
// Nothing here moves, draws or listens; it only describes.

export const VIEW = { width: 1280, height: 800 };

// The dial: three slow rings around one brass hub.
export const DIAL = {
  centerX: 460,
  centerY: 410,
  radii: [88, 146, 204],
  detents: 12,
  degreesPerDetent: 30,
  // One gentle step takes this long; the puzzle never hurries.
  stepMillis: 680,
};

// The three rings, inner to outer. Each carries one lantern glass
// (the piece the player settles) among small painted stars.
export const RINGS = [
  { name: 'Crescent', color: '#f2c078', decoys: [3, 7] },
  { name: 'Star', color: '#e8b4c8', decoys: [4, 9] },
  { name: 'Lantern', color: '#a8c8e8', decoys: [2, 6, 10] },
];

// One session is three charts. Each chart says where the three
// lantern glasses must rest (detent 0 is straight up), where the
// rings start, and how dark and quiet the room has become.
export const PHASES = [
  {
    name: 'First light',
    sub: 'Dusk',
    targets: [0, 0, 0],
    starts: [4, 8, 2],
    dusk: 0.0,
    soundBars: 5,
    chartNote: 'all three glasses at the top, one beam',
  },
  {
    name: 'Nightfall',
    sub: 'the stars come out',
    targets: [1, 5, 9],
    starts: [10, 2, 6],
    dusk: 0.38,
    soundBars: 4,
    chartNote: 'a wide triangle, open to the sea',
  },
  {
    name: 'Deep night',
    sub: 'the lamp grows small',
    targets: [3, 7, 11],
    starts: [1, 9, 5],
    dusk: 0.68,
    soundBars: 3,
    chartNote: 'a crescent arc, low over the water',
  },
];

// The closing breathing cue: three slow breaths, then sleep.
export const BREATH = {
  count: 3,
  inMillis: 4000,
  outMillis: 6000,
  minRadius: 92,
  maxRadius: 196,
};

// Soft, low-contrast palette. `dusk` (0..1) lerps every colour
// from its evening stop to its night stop — never a sudden jump.
export const PALETTE = {
  skyTop: ['#2e3558', '#12172e'],
  skyBottom: ['#6b5a7a', '#1d2340'],
  sea: ['#3a4066', '#141a30'],
  star: '#e8e4d8',
  brass: '#8a6f4d',
  brassDim: '#5d4c36',
  ink: '#e8e0d0',
  inkDim: '#b3a996',
  panel: 'rgba(20, 24, 46, 0.55)',
  panelLine: 'rgba(232, 224, 208, 0.22)',
  veil: 'rgba(10, 12, 30, 0.42)',
};

export const SOUND = {
  padGain: [0.05, 0.035, 0.02, 0.012],
  chimeGain: 0.12,
};
