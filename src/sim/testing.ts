import { setSelector, startEngine } from './controls';
import type { FaultId } from './faults';
import { createSim, type Sim } from './state';
import { advance, step } from './step';

/** Test helpers: put the car in a known situation. */

export function running({ ambient = 20, warm = true, faults = [] as FaultId[] } = {}): Sim {
  const sim = createSim({ ambient, warm });
  for (const id of faults) sim.faults[id] = 1;
  startEngine(sim);
  advance(sim, 4);
  return sim;
}

export function inDrive(options?: Parameters<typeof running>[0]): Sim {
  const sim = running(options);
  sim.controls.brake = 0.5;
  setSelector(sim, 'D');
  advance(sim, 2);
  return sim;
}

export function drive(sim: Sim, throttle: number, seconds: number): void {
  sim.controls.brake = 0;
  sim.controls.throttle = throttle;
  advance(sim, seconds);
}

/** Largest value of something while time passes. */
export function peak(sim: Sim, seconds: number, read: (sim: Sim) => number): number {
  let max = -Infinity;
  for (let i = 0; i < seconds * 200; i++) {
    step(sim);
    max = Math.max(max, read(sim));
  }
  return max;
}
