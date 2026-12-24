import { soakClimate } from './climate';
import { soakBattery } from './electric';
import type { Selector, Sim } from './state';
import { speedKmh } from './step';

/** Why the car said no, in words for the driver. Null means it was done. */
export type Refusal = string | null;

const moving = (sim: Sim) => Math.abs(speedKmh(sim)) > 5;

export function setIgnition(sim: Sim, on: boolean): Refusal {
  const { controls, engine } = sim;
  if (!on && moving(sim)) return 'Stop the car before you switch it off.';
  controls.ignition = on;
  if (!on) {
    engine.running = false;
    engine.cranking = false;
  }
  engine.stalled = false;
  return null;
}

export function startEngine(sim: Sim): Refusal {
  const { controls, engine } = sim;
  if (engine.running || engine.cranking) return null;
  if (controls.selector !== 'P' && controls.selector !== 'N') return 'Select P or N to start.';
  controls.ignition = true;
  engine.stalled = false;
  engine.cranking = true;
  engine.crankTime = 0;
  return null;
}

export function setSelector(sim: Sim, to: Selector): Refusal {
  const { controls } = sim;
  const from = controls.selector;
  if (to === from) return null;
  if (from === 'P' && controls.brake < 0.1) return 'Press the brake to leave P.';
  const wrongWay = speedKmh(sim) < 0 ? to === 'D' : to === 'R';
  if (moving(sim) && (to === 'P' || wrongWay)) return `Stop the car before you select ${to}.`;
  controls.selector = to;
  return null;
}

/** A standing car takes on the outside temperature. A warm engine only cools slowly. */
export function setAmbient(sim: Sim, ambient: number): void {
  const { heat, controls, engine } = sim;
  const cold = Math.abs(heat.coolant - controls.ambient) < 0.5 && engine.rpm === 0;
  controls.ambient = ambient;
  if (cold) soak(sim);
}

/** Skips the hours a car needs to cool down completely. */
export function coolDown(sim: Sim): Refusal {
  if (sim.engine.running || sim.engine.cranking) return 'Switch the engine off first.';
  soak(sim);
  soakBattery(sim);
  return null;
}

function soak(sim: Sim): void {
  const { heat, brakes, controls } = sim;
  soakClimate(sim);
  heat.coolant = heat.oil = heat.catalyst = controls.ambient;
  brakes.front = brakes.rearLeft = brakes.rearRight = brakes.fluidTemp = controls.ambient;
  heat.thermostat = 0;
  heat.fan = false;
}
