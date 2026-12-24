import { approach, clamp } from './math';
import { DT, FUEL } from './params';
import type { Sim } from './state';

/**
 * The pump in the tank keeps the fuel rail under pressure. An injector is only a valve: it opens
 * for a counted time, so with too little pressure, too little fuel comes out.
 */
export function stepFuel(sim: Sim): void {
  const { fuel, engine, controls, exhaust, faults } = sim;
  fuel.waited = controls.ignition ? fuel.waited + DT : 0;
  const asked = engine.running || engine.cranking || fuel.waited < FUEL.primes;
  fuel.pump = controls.ignition && asked && faults['pump-fuse'] === 0;

  const burning = engine.running && !engine.fuelCut;
  fuel.flow = burning ? engine.airFlow / 14.7 : 0;
  if (fuel.pump) {
    const demand = clamp(fuel.flow / FUEL.fullFlow, 0, 1);
    const weak = faults['fuel-pump-weak'] * (FUEL.weakAlways + FUEL.weakFlow * demand);
    fuel.pressure = approach(fuel.pressure, FUEL.pressure * (1 - weak), 0.25, DT);
  } else {
    // A valve holds the pressure while the car stands. A running engine uses it up.
    fuel.pressure = approach(fuel.pressure, 0, burning ? 1.5 : 600, DT);
  }

  // The computer keeps the injectors open longer, but only up to a limit.
  const short = 1 - Math.sqrt(clamp(fuel.pressure / FUEL.pressure, 0, 1));
  const corrects = exhaust.closedLoop ? FUEL.corrects : FUEL.corrects / 2;
  fuel.missing = burning ? clamp(short - corrects, 0, 1) : 0;
}

/** Share of the push that is left. A lean mixture burns badly, and a very lean one not at all. */
export const pushLeft = (missing: number) => clamp(1 - 2.2 * missing, 0, 1);
