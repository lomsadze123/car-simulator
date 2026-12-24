import { setSelector, startEngine } from './controls';
import type { FaultId } from './faults';
import { createSim, type Selector, type Sim } from './state';
import { advance } from './step';

/** A driving situation in which a fault is easy to notice. */
export interface Demo {
  warm: boolean;
  ambient: number;
  selector: Selector;
  throttle: number;
  brake: number;
  /** Seconds of this driving that already happened, for faults that need time. */
  lead?: number;
  /** Begin while the starter is turning. */
  starting?: boolean;
}

/** Replaces the current drive with the situation of a demo. Broken parts stay broken. */
export function runDemo(sim: Sim, demo: Demo, broken: FaultId | null): void {
  const { faults } = sim;
  Object.assign(sim, createSim(demo));
  sim.faults = { ...faults, ...(broken && { [broken]: 1 }) };
  startEngine(sim);
  if (demo.starting) return;

  advance(sim, 4);
  if (demo.selector !== 'P') {
    sim.controls.brake = 0.5;
    setSelector(sim, demo.selector);
    advance(sim, 2);
  }
  sim.controls.brake = demo.brake;
  sim.controls.throttle = demo.throttle;
  advance(sim, demo.lead ?? 0);
}

/** Makes one part as new and clears the stored codes, like a workshop does with a scan tool. */
export function repair(sim: Sim, id: FaultId): void {
  sim.faults[id] = 0;
  sim.codes = [];
  sim.cvt.slipTime = 0;
  sim.monitor = { ...createSim().monitor, misfiresAtStart: sim.engine.misfires };
}
