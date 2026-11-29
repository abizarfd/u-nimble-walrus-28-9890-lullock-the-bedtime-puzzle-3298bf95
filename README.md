# Lullock — Wren's Three Lantern Rings

[![make.fun](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95.svg)](https://make.fun/competitions/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![rank](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/abizarfd/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/rank.svg)](https://make.fun/competitions/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![reward](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/abizarfd/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/reward.svg)](https://make.fun/competitions/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)

A bedtime puzzle that dims you to sleep. Wren, the lighthouse keeper,
is putting the great lamp to rest: turn the three slow lantern rings
until each glass settles on the night chart. Every settled chart
dims the room a little more and thins the sound, until the lamp
breathes with you — three slow breaths — and goes out.

No score, no timer, no fail state. Nothing hurries here.

## Play

Serve `game/` with any static server, then open it in desktop Chrome:

```sh
node serve.ts
# open http://localhost:8080
```

- Click a ring to pick it up, then turn it with the ◀ ▶ buttons,
  the ← → keys, or by dragging the ring itself. Keys 1-2-3 pick a ring.
- Settle all three lantern glasses on their chart marks to finish a
  chart. Three charts — First light, Nightfall, Deep night — then the
  breathing cue closes the session.
- M mutes the soft pad. R starts the session over.

## Files

- `game/index.html` — the page; `game/src/main.js` — the session loop.
- `game/src/puzzle.js` — the rings, their turns, and the charts.
- `game/src/render.js` — everything drawn: sky, lighthouse, dial, chart.
- `game/src/audio.js` — the soft pad and the settle chime (WebAudio, no files).
- `game/src/input.js` — mouse, touch and keyboard.
- `game/src/config.js` — the numbers: phases, palette, timings.
- `game/src/shots.js` — the `?shot=` presets behind the screenshots.
- `main.ts` — the hand-in program; writes `dossier.json` via `vendor/makefun-game.ts`.

Entry for the make.fun competition
[Lullock: the bedtime puzzle that dims you to sleep](https://make.fun/competitions/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95).
