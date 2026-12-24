import type { ViewId } from '../data/parts';
import { batteryStrength } from '../sim/electric';
import { clamp } from '../sim/math';
import { CLIMATE, VEHICLE } from '../sim/params';
import type { Sim } from '../sim/state';
import { VOICES, type Voice } from './voices';

/** What reaches the ear, and the speeds that give each noise its pitch. */
export interface Heard {
  /** Loudness of each voice, 0 to about 1. */
  levels: Record<Voice, number>;
  rpm: number;
  /** How hard the cylinders push, 0 to 1. */
  push: number;
  /** Share of the push that is missing in the cylinder that does not fire. */
  misses: number;
  /** Turns per second of the front wheels, and of the engine-side pulley in the CVT. */
  wheel: number;
  shaft: number;
  /** A tired fuel pump whines higher, 0 to 1. */
  strain: number;
  /** Speed of the cabin fan, 0 to 1. */
  blower: number;
  /** The A/C compressor is coupled. */
  clutch: boolean;
  /** Current goes to the starter. */
  connected: boolean;
  /** Clicks per second of a starter switch that cannot hold. */
  chatter: number;
  /** 1 behind closed doors and windows. */
  muffled: number;
}

/**
 * How well each voice is heard from each view. Estimates: what matters is that a noise is loudest
 * where you would go to look for it.
 */
const PLACES: Record<Voice, Record<ViewId, number>> = {
  exhaust: { outside: 0.6, hood: 0.4, cabin: 0.35, under: 0.8 },
  valves: { outside: 0.25, hood: 0.7, cabin: 0.15, under: 0.35 },
  dry: { outside: 0.5, hood: 0.9, cabin: 0.4, under: 0.9 },
  starter: { outside: 0.6, hood: 0.9, cabin: 0.6, under: 0.8 },
  relay: { outside: 0.3, hood: 0.9, cabin: 0.5, under: 0.6 },
  pump: { outside: 0.06, hood: 0.03, cabin: 0.12, under: 0.8 },
  fans: { outside: 0.3, hood: 0.6, cabin: 0.15, under: 0.4 },
  vents: { outside: 0.02, hood: 0.02, cabin: 0.5, under: 0.02 },
  blower: { outside: 0.01, hood: 0.02, cabin: 0.3, under: 0.02 },
  compressor: { outside: 0.25, hood: 0.8, cabin: 0.3, under: 0.6 },
  cvt: { outside: 0.12, hood: 0.3, cabin: 0.2, under: 0.4 },
  slip: { outside: 0.4, hood: 0.8, cabin: 0.7, under: 0.9 },
  tires: { outside: 0.6, hood: 0.35, cabin: 0.45, under: 0.7 },
  bump: { outside: 0.5, hood: 0.4, cabin: 0.7, under: 0.7 },
  wind: { outside: 0.35, hood: 0.35, cabin: 0.35, under: 0.3 },
  bearing: { outside: 0.4, hood: 0.4, cabin: 0.7, under: 0.8 },
  pads: { outside: 0.8, hood: 0.4, cabin: 0.5, under: 0.9 },
  abs: { outside: 0.3, hood: 0.6, cabin: 0.7, under: 0.5 },
  joint: { outside: 0.8, hood: 0.5, cabin: 0.6, under: 0.9 },
  knock: { outside: 0.5, hood: 0.5, cabin: 0.8, under: 0.9 },
  leak: { outside: 0.5, hood: 0.3, cabin: 0.3, under: 0.9 },
  hiss: { outside: 0.2, hood: 0.8, cabin: 0.4, under: 0.2 },
  boom: { outside: 0.05, hood: 0.5, cabin: 0.6, under: 0.4 },
};

/** While you search for one noise, it comes forward and little is left of the others. */
const BROUGHT_FORWARD = 2;
const TURNED_DOWN = 0.05;

/** From nothing to full, with `half` as a typical value. */
const upTo = (value: number, half: number) => 1 - Math.exp(-Math.max(0, value) / half);

function loudness(sim: Sim): Record<Voice, number> {
  const { engine, controls, faults, climate, brakes, cvt, vehicle, ride, steering } = sim;
  const { rpm } = engine;
  const speed = Math.abs(vehicle.wheel) * VEHICLE.wheelRadius;
  const turning = clamp(rpm / 500, 0, 1);
  const fast = clamp(rpm / 6000, 0, 1);
  const burning = engine.running && !engine.fuelCut ? engine.charge : 0;
  const closedSlip = cvt.lockup === 1 ? Math.abs(rpm - cvt.turbineRpm) - 15 : 0;
  const motor = controls.ignition && faults['blower-dead'] < 1 ? controls.blower : 0;
  return {
    exhaust: turning * (0.24 + burning * (0.06 + 0.32 * fast)),
    valves: turning * (0.12 + 0.5 * fast + 0.3 * engine.charge * fast),
    // At idle, the oil lamp comes on below this too.
    dry: engine.running ? turning * clamp(1 - engine.oilPressure / 0.5, 0, 1) : 0,
    starter: engine.cranking ? clamp(rpm / 200, 0, 1) : 0,
    relay: engine.cranking ? 0.8 : 0,
    pump: sim.fuel.pump ? 0.35 * (1 + 1.3 * faults['fuel-pump-weak']) : 0,
    fans: 0.45 * ((sim.heat.fan ? 1 : 0) + (climate.fan ? 0.8 : 0)),
    vents: climate.air ** 1.5,
    // With a blocked filter, the wheel turns in thin air and speeds up.
    blower: motor * (0.6 + 0.4 * faults['cabin-filter']),
    compressor: climate.clutch && rpm > 1 ? 0.5 : 0,
    cvt: upTo(Math.abs(cvt.primaryRpm), 2500) * (0.4 + 0.6 * engine.charge),
    slip: Math.max(upTo(Math.abs(cvt.slip) - 15, 120), upTo(closedSlip, 35)),
    tires: upTo(speed, 30),
    bump: clamp(Math.max(...ride.wheelRates.map(Math.abs)) - 0.15, 0, 1),
    wind: clamp((speed / 45) ** 2, 0, 1),
    bearing: clamp(steering.hum, 0, 1.2),
    pads: brakes.grinding,
    abs: brakes.abs ? 0.8 : 0,
    joint: vehicle.clicking ? 1 : 0,
    knock: ride.rattle,
    // Hot metal grows and closes most of the gap.
    leak:
      faults['exhaust-leak'] *
      turning *
      (0.35 + 0.65 * burning) *
      (1 - 0.6 * clamp((sim.heat.catalyst - 60) / 400, 0, 1)),
    hiss: engine.running
      ? Math.max(engine.unmetered * (1 - 0.5 * engine.charge), 0.6 * faults['booster-leak'])
      : 0,
    boom: vehicle.vibration < 0.01 ? 0 : upTo(vehicle.vibration, 0.7),
  };
}

/** What you hear from one place. With `only`, that noise stands out. */
export function listen(sim: Sim, from: ViewId, only: Voice | null = null): Heard {
  const { engine, faults, vehicle, cvt, climate, controls } = sim;
  const levels = loudness(sim);
  const share = (voice: Voice) => {
    if (!only) return 1;
    return voice === only ? BROUGHT_FORWARD : TURNED_DOWN;
  };
  for (const voice of VOICES) levels[voice] *= PLACES[voice][from] * share(voice);
  const weak = batteryStrength(sim) < 0.6;
  return {
    levels,
    rpm: engine.rpm,
    push: engine.running && !engine.fuelCut ? engine.charge : 0,
    misses: faults.misfire,
    wheel: Math.abs(vehicle.wheel) / (2 * Math.PI),
    shaft: Math.abs(cvt.primaryRpm) / 60,
    strain: faults['fuel-pump-weak'],
    blower: controls.blower * (1 + CLIMATE.filterBlocks * 0.3 * faults['cabin-filter']),
    clutch: climate.clutch,
    connected: engine.cranking,
    // The switch closes, the voltage breaks down, the switch opens, and so on.
    chatter: engine.cranking && weak && engine.rpm < 40 ? 8 : 0,
    muffled: from === 'cabin' ? 1 : 0,
  };
}
