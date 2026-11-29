// Lullock — the sound the player never quite notices leaving.
// A soft low pad that thins as the night deepens, and one quiet
// chime when a chart settles. All of it is made here, in the
// browser, from oscillators — no sound files, no network.
// The game is fully playable muted: every change in sound is also
// drawn on screen (the sound bars at the bottom right).

import { SOUND } from './config.js';

export function createAudio() {
  return {
    context: null,
    padGain: null,
    padOscillators: [],
    muted: false,
    started: false,
  };
}

// Browsers only let sound start after a gesture, so the first
// click or keypress wakes the pad. Until then the game is silent.
export function ensureAudio(audio) {
  if (audio.started) return;
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const gain = ctx.createGain();
    gain.gain.value = 0;
    gain.connect(ctx.destination);
    const notes = [110.0, 164.81, 220.0];
    const oscs = notes.map((freq, i) => {
      const osc = ctx.createOscillator();
      osc.type = i === 0 ? 'sine' : 'triangle';
      osc.frequency.value = freq;
      osc.detune.value = i === 1 ? 4 : -3;
      const voice = ctx.createGain();
      voice.gain.value = i === 0 ? 0.5 : 0.25;
      osc.connect(voice);
      voice.connect(gain);
      osc.start();
      return osc;
    });
    audio.context = ctx;
    audio.padGain = gain;
    audio.padOscillators = oscs;
    audio.started = true;
    setPadLevel(audio, 0);
  } catch {
    audio.started = false;
  }
}

function padTarget(phaseIndex) {
  const level = SOUND.padGain[Math.min(phaseIndex, SOUND.padGain.length - 1)];
  return level;
}

export function setPadLevel(audio, phaseIndex) {
  if (!audio.started || !audio.padGain) return;
  const target = audio.muted ? 0 : padTarget(phaseIndex);
  const now = audio.context.currentTime;
  audio.padGain.gain.cancelScheduledValues(now);
  audio.padGain.gain.setValueAtTime(audio.padGain.gain.value, now);
  // Five slow seconds: the quieting is a slope, never a step.
  audio.padGain.gain.linearRampToValueAtTime(target, now + 5);
}

export function toggleMute(audio, phaseIndex) {
  audio.muted = !audio.muted;
  setPadLevel(audio, phaseIndex);
  return audio.muted;
}

// One soft chime when a chart settles: three high notes, far apart,
// each quieter than the last — a sound that exhales.
export function playSettleChime(audio) {
  if (!audio.started || audio.muted) return;
  try {
    const ctx = audio.context;
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const gain = ctx.createGain();
      const start = now + i * 0.45;
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(SOUND.chimeGain * (1 - i * 0.25), start + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 2.2);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 2.4);
    });
  } catch {
    // Sound is garnish; a failure here must never stop the game.
  }
}

export function stopAudio(audio) {
  if (!audio.started) return;
  try {
    audio.padOscillators.forEach((osc) => osc.stop());
    audio.context.close();
  } catch {
    // Already closed; nothing to do.
  }
  audio.started = false;
}
