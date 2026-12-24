import { describe, expect, it } from 'vitest';
import { createSim } from '../sim/state';
import { drive, inDrive, running } from '../sim/testing';
import { listen, type Heard } from './heard';
import { createSynth } from './synth';
import type { Voice } from './voices';

const RATE = 24_000;

/** Lets the synth settle, then gives some seconds of sound. */
function record(heard: Heard, seconds = 2): Float32Array {
  const synth = createSynth(RATE);
  synth.set(heard);
  synth.render(new Float32Array(RATE));
  const wave = new Float32Array(RATE * seconds);
  for (let at = 0; at < wave.length; at += 128) synth.render(wave.subarray(at, at + 128));
  return wave;
}

const loudness = (wave: Float32Array) =>
  Math.sqrt(wave.reduce((sum, value) => sum + value * value, 0) / wave.length);

/** Strength of one tone in the sound (Goertzel). */
function tone(wave: Float32Array, hz: number): number {
  const k = 2 * Math.cos((2 * Math.PI * hz) / RATE);
  let [a, b] = [0, 0];
  for (const value of wave) [a, b] = [value + k * a - b, a];
  return Math.sqrt(Math.max(0, a * a + b * b - k * a * b)) / wave.length;
}

/** One voice alone, at a chosen level. */
function only(voice: Voice, change: Partial<Heard> = {}, level = 0.8): Heard {
  const silent = listen(createSim(), 'outside');
  return { ...silent, ...change, levels: { ...silent.levels, [voice]: level } };
}

/** How often the sound jumps up from near silence, per second. */
function strikes(wave: Float32Array): number {
  let quick = 0;
  let quiet = true;
  let count = 0;
  const top = wave.reduce((most, value) => Math.max(most, Math.abs(value)), 0);
  for (const value of wave) {
    quick = Math.max(Math.abs(value), quick * 0.9985);
    if (quiet && quick > 0.5 * top) {
      count += 1;
      quiet = false;
    } else if (quick < 0.2 * top) quiet = true;
  }
  return count / (wave.length / RATE);
}

describe('the synth', () => {
  it('is silent when nothing makes a noise', () => {
    expect(loudness(record(listen(createSim(), 'outside')))).toBe(0);
  });

  it('beats twice per turn of the crankshaft, like every four-cylinder engine', () => {
    for (const rpm of [800, 3000]) {
      const wave = record(only('exhaust', { rpm, push: 0.6 }));
      const fires = rpm / 30;
      expect(tone(wave, fires), `${rpm}`).toBeGreaterThan(5 * tone(wave, fires * 1.37));
      expect(tone(wave, fires), `${rpm}`).toBeGreaterThan(3 * tone(wave, rpm / 120));
    }
  });

  it('limps when one cylinder does not fire', () => {
    const limp = (misses: number) => {
      const wave = record(only('exhaust', { rpm: 800, push: 0.4, misses }));
      return tone(wave, 800 / 120) + tone(wave, (3 * 800) / 120);
    };
    expect(limp(1)).toBeGreaterThan(4 * limp(0));
  });

  it('is not only a rumble that small speakers cannot play', () => {
    const wave = record(listen(running(), 'outside'));
    let above = 0;
    for (let hz = 150; hz < 900; hz += 800 / 60) above += tone(wave, hz) ** 2;
    let below = 0;
    for (let hz = 800 / 60; hz < 150; hz += 800 / 60) below += tone(wave, hz) ** 2;
    expect(Math.sqrt(above / below)).toBeGreaterThan(0.15);
  });

  it('clicks once per turn of the wheel with a worn joint', () => {
    expect(strikes(record(only('joint', { wheel: 3 }), 4))).toBeCloseTo(3, 0);
  });

  it('puffs with every firing at a leak in the exhaust', () => {
    expect(strikes(record(only('leak', { rpm: 300, push: 0.5 }), 4))).toBeCloseTo(10, 0);
  });

  it('chatters at the starter switch of an empty battery, but clicks only once otherwise', () => {
    const clicks = (chatter: number) => {
      const synth = createSynth(RATE);
      synth.set(only('relay', { connected: false, chatter: 0 }));
      synth.render(new Float32Array(2400));
      synth.set(only('relay', { connected: true, chatter }));
      const wave = new Float32Array(RATE * 2);
      synth.render(wave);
      return strikes(wave) * 2;
    };
    expect(clicks(0)).toBe(1);
    expect(clicks(8)).toBeGreaterThan(12);
  });

  it('clicks when the A/C clutch closes, but not when it is first heard', () => {
    const synth = createSynth(RATE);
    const quiet = (clutch: boolean) => only('compressor', { clutch }, 0.5);
    const render = () => {
      const wave = new Float32Array(2400);
      synth.render(wave);
      return wave.reduce((most, value) => Math.max(most, Math.abs(value)), 0);
    };
    synth.set(quiet(true));
    const before = render();
    synth.set(quiet(false));
    expect(render()).toBeGreaterThan(before + 0.05);
  });

  it('knocks at once when a loose link starts to knock, and then rings out', () => {
    const synth = createSynth(RATE);
    synth.set(only('knock', {}, 0));
    synth.render(new Float32Array(2400));
    synth.set(only('knock', {}, 0.8));
    const first = new Float32Array(2400);
    synth.render(first);
    synth.render(new Float32Array(RATE));
    const later = new Float32Array(2400);
    synth.render(later);
    expect(loudness(first)).toBeGreaterThan(0.01);
    expect(loudness(later)).toBeLessThan(0.05 * loudness(first));
  });

  it('is darker inside the cabin', () => {
    const sim = inDrive();
    drive(sim, 0.6, 8);
    const bright = (from: 'outside' | 'cabin') => {
      const wave = record({ ...listen(sim, 'outside'), muffled: from === 'cabin' ? 1 : 0 });
      const steps = wave.map((value, i) => value - (wave[i - 1] ?? 0));
      return loudness(steps) / loudness(wave);
    };
    expect(bright('cabin')).toBeLessThan(0.6 * bright('outside'));
  });

  it('never gets louder than the speakers can play', () => {
    const sim = inDrive({ faults: ['misfire', 'exhaust-leak', 'wheel-bearing', 'pads-worn'] });
    sim.controls.bumpy = true;
    drive(sim, 1, 12);
    for (const from of ['outside', 'hood', 'cabin', 'under'] as const) {
      const wave = record(listen(sim, from));
      for (const value of wave) if (!(Math.abs(value) <= 1)) throw new Error(`${from}: ${value}`);
      expect(loudness(wave), from).toBeGreaterThan(0.05);
      expect(loudness(wave), from).toBeLessThan(0.45);
    }
  });

  it('changes without a crack when the values jump', () => {
    const synth = createSynth(RATE);
    synth.set(only('fans'));
    synth.render(new Float32Array(RATE));
    synth.set(only('fans', {}, 0));
    const wave = new Float32Array(RATE / 2);
    synth.render(wave);
    expect(loudness(wave.subarray(0, 60))).toBeGreaterThan(0);
    expect(loudness(wave.subarray(RATE / 4))).toBeLessThan(1e-4);
  });

  it('is quick enough to play live', () => {
    const sim = inDrive({ faults: ['exhaust-leak', 'wheel-bearing'] });
    drive(sim, 0.6, 8);
    const start = performance.now();
    record(listen(sim, 'outside'), 4);
    // Five seconds of sound. Real computers are busy with the 3D picture too.
    expect(performance.now() - start).toBeLessThan(1500);
  });
});
