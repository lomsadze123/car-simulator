import { clamp } from './math';
import { HEAT, RPM_TO_RAD } from './params';
import type { Live } from './readings';

export const FLOW_IDS = ['air', 'fuel', 'exhaust', 'coolant', 'oil', 'power'] as const;
export type FlowId = (typeof FLOW_IDS)[number];

const FULL_AIR = 120;
const FULL_RPM = 6500;
const FULL_POWER = 115_000;
/** Below this, power is only the noise of a balanced idle. */
const NO_POWER = 600;

/** Idle uses about 3% of what full throttle uses. The root keeps both visible. */
const visible = (share: number) => Math.sqrt(clamp(share, 0, 1));

/**
 * How strongly everything flows, 0 to 1. Power is negative when the wheels turn the engine.
 * These are made for the eye: twice the number is about four times the real flow.
 */
export function flowRates(live: Live) {
  const { faults } = live;
  const air = visible(live.airFlow / FULL_AIR);
  const burning = live.running && !live.fuelCut;
  const pump = live.rpm > 0 ? visible(live.rpm / FULL_RPM) : 0;
  const watts = live.torque * live.rpm * RPM_TO_RAD;
  const engine =
    Math.abs(watts) < NO_POWER ? 0 : Math.sign(watts) * visible(Math.abs(watts) / FULL_POWER);
  const connected = live.clutch > 0.5 && Math.abs(live.speed) > 1;
  const lost = live.slipping ? clamp(live.slip / Math.max(live.primaryRpm, 1), 0.1, 0.9) : 0;
  const lit = clamp((live.catalyst - 200) / (HEAT.catalystLit - 200), 0, 1);

  return {
    air,
    fuel: burning ? air : 0,
    exhaust: air,
    /** Share of the harmful gas the catalyst cleans. */
    cleaned: lit * (1 - 0.97 * faults['catalyst-worn']),
    /** All coolant, the share that stays at the engine, and the share that visits the radiator. */
    pump,
    bypass: pump * (1 - 0.85 * live.thermostat),
    radiator: pump * live.thermostat,
    oil: pump,
    cvtFluid: live.running ? pump : 0,
    /** Outside air that a leak sucks into the exhaust pipe. */
    leak: air * faults['exhaust-leak'],
    /** Power that becomes heat where the belt slips. */
    lost: live.slipping ? Math.max(0.3, Math.abs(engine) * 0.7) : 0,
    engine,
    wheels: connected ? engine * (1 - lost) : 0,
    slipping: live.slipping,
  };
}

export type FlowRates = ReturnType<typeof flowRates>;

const NOTES: Record<FlowId, (live: Live, rates: FlowRates) => string> = {
  air: (live, { air }) => {
    if (air === 0) return 'No air moves. The engine is not turning.';
    if (!live.running)
      return 'The starter turns the engine, and the pistons pull in the first air.';
    if (live.fuelCut) return 'The throttle is shut. A little air is pulled through and not burned.';
    if (live.throttle === 0) return 'Only a little air slips past the almost closed throttle.';
    return `The throttle is open. The pistons pull in ${live.airFlow.toFixed(0)} grams of air per second.`;
  },
  fuel: (live) => {
    if (live.fuelCut) return 'Injectors are off. The moving car keeps the engine turning for free.';
    if (!live.running) return 'No fuel is sprayed. It waits in the rail until the engine runs.';
    if (live.faults.misfire > 0) return 'Cylinder 2 gets fuel but does not burn it.';
    if (live.coolant < 25) return 'Cold engine: the injectors spray extra fuel.';
    return 'Each injector sprays once per cycle, about 1 gram of fuel for 14.7 grams of air.';
  },
  exhaust: (live, { exhaust, cleaned }) => {
    if (exhaust === 0) return 'No exhaust gas. The engine is not turning.';
    if (live.faults['exhaust-leak'] > 0)
      return 'Outside air is sucked in before the rear O2 sensor and upsets its reading.';
    if (live.faults['catalyst-worn'] > 0)
      return 'The worn catalyst lets harmful gas through almost unchanged.';
    if (live.faults.misfire > 0)
      return 'Unburned fuel from cylinder 2 burns in the catalyst and overheats it.';
    if (cleaned < 0.5) return 'The catalyst is still too cold to clean the gas.';
    return 'Harmful gas goes into the hot catalyst and leaves much cleaner.';
  },
  coolant: (live) => {
    if (live.faults['thermostat-closed'] > 0 && live.coolant > HEAT.thermostatOpens)
      return 'The thermostat is stuck closed. Hot coolant cannot reach the radiator.';
    if (live.faults['thermostat-open'] > 0)
      return 'The thermostat is stuck open. Coolant always visits the radiator, so the engine stays cool.';
    if (live.rpm === 0) return 'The pump is not turning, so the coolant stands still.';
    if (live.thermostat < 0.05)
      return 'The thermostat is closed. Coolant takes the short way and warms up quickly.';
    return `The thermostat is ${Math.round(live.thermostat * 100)}% open. Hot coolant goes to the radiator and comes back cooler.`;
  },
  oil: (live) => {
    if (live.rpm === 0) return 'No oil pressure. Oil rests in the pan at the bottom.';
    if (live.oil < 40) return 'Oil is cold and thick. It needs more effort to pump.';
    return 'The pump pushes oil up to the bearings and cams. It drips back into the pan.';
  },
  power: (live, { engine, wheels, slipping }) => {
    if (slipping)
      return 'The CVT belt slips on its pulley. Part of the power turns into heat there.';
    if (engine < 0 && wheels < 0) return 'Engine braking: the wheels turn the engine.';
    if (engine < 0) return 'The engine is slowing down by itself.';
    if (engine === 0) return 'No power to pass on. An idling engine only keeps itself turning.';
    if (wheels > 0)
      return 'Power goes from the engine through converter and belt to the front wheels.';
    if (live.clutch > 0.5)
      return 'The car stands still. The converter slips and turns the power into heat.';
    return 'The clutch in the CVT is open. No power reaches the wheels.';
  },
};

/** What this flow is doing now, in one sentence. */
export const flowNote = (id: FlowId, live: Live): string => NOTES[id](live, flowRates(live));
