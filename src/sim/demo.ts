import { heatBrakes } from './brakes';
import { setSelector, startEngine } from './controls';
import type { FaultId } from './faults';
import { createSim, type Selector, type Sim } from './state';
import { advance, speedKmh, step } from './step';

/** A driving situation in which a fault is easy to notice. */
export interface Demo {
  warm: boolean;
  ambient: number;
  selector: Selector;
  throttle: number;
  brake: number;
  parkingBrake?: boolean;
  /** Road ahead, %. */
  slope?: number;
  /** Steering wheel, -1 full left to 1 full right. */
  steer?: number;
  bumpy?: boolean;
  /** Speed at which the demo begins, km/h. The pedals above are used from there on. */
  from?: number;
  /** Disc temperature after a long way down a mountain, °C. */
  hotBrakes?: number;
  /** Seconds of this driving that already happened, for faults that need time. */
  lead?: number;
  /** Begin while the starter is turning. */
  starting?: boolean;
}

/** Pulls away and stops accelerating at this speed. */
function reach(sim: Sim, kmh: number): void {
  sim.controls.brake = 0;
  sim.controls.throttle = 0.6;
  for (let i = 0; i < 60 * 200 && speedKmh(sim) < kmh; i++) step(sim);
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
  if (demo.from) reach(sim, demo.from);
  if (demo.hotBrakes) heatBrakes(sim, demo.hotBrakes);
  sim.controls.slope = demo.slope ?? 0;
  sim.controls.parkingBrake = demo.parkingBrake ?? false;
  // Getting here needed the brake, but the leak begins now.
  sim.brakes.fluid = 1;
  if (sim.controls.parkingBrake) advance(sim, 0.5);
  sim.controls.brake = demo.brake;
  sim.controls.throttle = demo.throttle;
  sim.controls.steer = demo.steer ?? 0;
  sim.controls.bumpy = demo.bumpy ?? false;
  advance(sim, demo.lead ?? 0);
}

/** Makes one part as new and clears the stored codes, like a workshop does with a scan tool. */
export function repair(sim: Sim, id: FaultId): void {
  sim.faults[id] = 0;
  sim.codes = [];
  sim.cvt.slipTime = 0;
  sim.cvt.lockSlipTime = 0;
  // The workshop also puts back what the fault used up.
  if (id === 'cvt-fluid-low') sim.cvt.fluid = 1;
  if (id === 'alternator-weak') sim.engine.battery = 1;
  if (id === 'brake-leak') sim.brakes.fluid = 1;
  sim.monitor = { ...createSim().monitor, misfiresAtStart: sim.engine.misfires };
}
