import { describe, expect, it } from 'vitest';
import { FAULT_SOUNDS, type FaultSound } from '../data/faultSounds';
import { FAULTS } from '../data/faults';
import { getPart } from '../data/parts';
import { runDemo } from '../sim/demo';
import type { FaultId } from '../sim/faults';
import { createSim, type Sim } from '../sim/state';
import { step } from '../sim/step';
import { drive, inDrive, running } from '../sim/testing';
import { listen } from './heard';
import { VOICES, type Voice } from './voices';

describe('listen', () => {
  it('hears nothing at a parked car', () => {
    for (const from of ['outside', 'hood', 'cabin', 'under'] as const) {
      const { levels } = listen(createSim(), from);
      for (const voice of VOICES) expect(levels[voice], voice).toBe(0);
    }
  });

  it('hears a running engine everywhere, and the exhaust best from below', () => {
    const sim = running();
    const from = (place: 'outside' | 'hood' | 'cabin' | 'under') =>
      listen(sim, place).levels.exhaust;
    expect(from('cabin')).toBeGreaterThan(0);
    expect(from('under')).toBeGreaterThan(from('outside'));
    expect(from('outside')).toBeGreaterThan(from('cabin'));
  });

  it('muffles the outside world only in the cabin', () => {
    expect(listen(running(), 'cabin').muffled).toBe(1);
    expect(listen(running(), 'hood').muffled).toBe(0);
  });

  it('gets louder with the accelerator, and quiet when the fuel is cut', () => {
    const sim = inDrive();
    const idle = listen(sim, 'outside').levels.exhaust;
    drive(sim, 0.8, 6);
    const pulling = listen(sim, 'outside');
    expect(pulling.levels.exhaust).toBeGreaterThan(2 * idle);
    expect(pulling.levels.tires).toBeGreaterThan(0);
    drive(sim, 0, 1.5);
    expect(sim.engine.fuelCut).toBe(true);
    expect(listen(sim, 'outside').push).toBe(0);
  });

  it('hears the fuel pump for a moment before the engine is started', () => {
    const sim = createSim();
    sim.controls.ignition = true;
    for (let i = 0; i < 100; i++) step(sim);
    expect(listen(sim, 'under').levels.pump).toBeGreaterThan(0);
    for (let i = 0; i < 600; i++) step(sim);
    expect(listen(sim, 'under').levels.pump).toBe(0);
  });

  it('can bring one noise forward and turn everything else down', () => {
    const sim = running({ faults: ['exhaust-leak'] });
    const all = listen(sim, 'under');
    const only = listen(sim, 'under', 'leak');
    expect(only.levels.leak).toBeGreaterThan(1.5 * all.levels.leak);
    expect(only.levels.exhaust).toBeLessThan(0.1 * all.levels.exhaust);
  });

  it('gives numbers that can be played, in every demo', () => {
    for (const id of Object.keys(FAULTS) as FaultId[]) {
      const sim = createSim();
      runDemo(sim, FAULTS[id].demo, id);
      const { levels, muffled, ...rest } = listen(sim, 'outside');
      for (const [name, value] of Object.entries({ ...levels, ...rest, muffled }))
        expect(Number.isFinite(Number(value)), `${id}: ${name}`).toBe(true);
      for (const voice of VOICES) expect(levels[voice], `${id}: ${voice}`).toBeLessThanOrEqual(1.5);
    }
  });
});

describe('the sound of a fault', () => {
  /** The first seconds of the demo, heard from where the camera goes. */
  const play = (id: FaultId, voice: Voice, broken: boolean) => {
    const sim: Sim = createSim();
    runDemo(sim, FAULTS[id].demo, broken ? id : null);
    const from = getPart(FAULTS[id].part).view;
    let [loudest, clicks, misses] = [0, 0, 0];
    let closed = sim.climate.clutch;
    for (let i = 0; i < 15 * 200; i++) {
      step(sim);
      if (i % 4 !== 0) continue;
      const heard = listen(sim, from);
      loudest = Math.max(loudest, heard.levels[voice]);
      misses = Math.max(misses, heard.misses);
      if (heard.clutch !== closed) clicks += 1;
      closed = heard.clutch;
    }
    return { loudest, others: clicks + misses };
  };

  it.each(Object.entries(FAULT_SOUNDS) as [FaultId, FaultSound][])(
    'of %s can be told from a healthy car, at the place the demo shows',
    (id, { voice, change }) => {
      const [good, bad] = [play(id, voice, false), play(id, voice, true)];
      if (change === 'less') expect(bad.loudest).toBeLessThan(0.6 * good.loudest);
      else expect(bad.loudest).toBeGreaterThan(0.1);
      if (change === 'more') expect(bad.loudest).toBeGreaterThan(1.5 * good.loudest);
      if (change === 'other') {
        expect(good.others).toBe(0);
        expect(bad.others).toBeGreaterThan(0);
      }
    },
  );

  it('of a leaking exhaust fades when the metal gets hot', () => {
    const at = (catalyst: number) => {
      const sim = running({ faults: ['exhaust-leak'] });
      sim.heat.catalyst = catalyst;
      return listen(sim, 'under').levels.leak;
    };
    expect(at(500)).toBeLessThan(0.6 * at(20));
    expect(at(500)).toBeGreaterThan(0);
  });
});
