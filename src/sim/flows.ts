import { clamp } from './math';
import { BRAKES, CLIMATE, HEAT, RPM_TO_RAD } from './params';
import type { Live } from './readings';

export const FLOW_IDS = [
  'air',
  'fuel',
  'exhaust',
  'coolant',
  'oil',
  'power',
  'brake',
  'refrigerant',
  'cabin-air',
  'current',
] as const;
export type FlowId = (typeof FLOW_IDS)[number];

const FULL_AIR = 120;
const FULL_RPM = 6500;
const FULL_WATTS = 1800;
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
  const turning = live.rpm > 0 ? visible(live.rpm / FULL_RPM) : 0;
  const pump = turning * (1 - 0.8 * faults['coolant-low']);
  const watts = live.torque * live.rpm * RPM_TO_RAD;
  const engine =
    Math.abs(watts) < NO_POWER ? 0 : Math.sign(watts) * visible(Math.abs(watts) / FULL_POWER);
  const connected = live.clutch > 0.5 && live.supply > 0 && Math.abs(live.speed) > 1;
  const lost = live.slipping ? clamp(live.slip / Math.max(live.primaryRpm, 1), 0.1, 0.9) : 0;
  const { climate, electric } = live;
  const fromBattery =
    Math.abs(electric.used - electric.made) < 5 ? 0 : electric.used - electric.made;
  // Rust lets less through. A battery without strength has less to give.
  const cranking = live.cranking
    ? (1 - 0.6 * faults['ground-bad']) * (1 - 0.6 * faults['starter-worn']) * visible(live.battery)
    : 0;
  const lamps = live.ignition && live.lights ? 0.45 : 0;
  const lit = clamp((live.catalyst - 200) / (HEAT.catalystLit - 200), 0, 1);

  return {
    air,
    fuel: burning ? air * (1 - live.fuel.missing) : 0,
    exhaust: air,
    /** Share of the harmful gas the catalyst cleans. */
    cleaned: lit * (1 - 0.97 * faults['catalyst-worn']),
    /** All coolant, the share that stays at the engine, and the share that visits the radiator. */
    pump,
    bypass: pump * (1 - 0.85 * live.thermostat),
    radiator: pump * live.thermostat,
    oil: turning * (1 - 0.7 * faults['oil-low']),
    cvtFluid: live.running ? turning * live.supply : 0,
    /** Outside air that a leak sucks into the exhaust pipe. */
    leak: air * faults['exhaust-leak'],
    /** Power that becomes heat where the belt slips. */
    lost: live.slipping ? Math.max(0.3, Math.abs(engine) * 0.7) : 0,
    engine,
    wheels: connected ? engine * (1 - lost) : 0,
    slipping: live.slipping,
    /** Push in the brake lines. The fluid itself hardly moves. */
    brake: visible(live.brakes.pressure / BRAKES.fullPressure),
    refrigerant: climate.clutch ? visible(0.25 + climate.cooling / 5000) : 0,
    cabinAir: climate.air,
    /** Share of that air which goes through the heater. */
    heated: climate.air * climate.door,
    past: climate.air * (1 - climate.door),

    /** Electricity. The one of the battery is negative while it is being filled. */
    made: visible(electric.made / FULL_WATTS),
    battery: live.cranking
      ? cranking
      : Math.sign(fromBattery) * visible(Math.abs(fromBattery) / FULL_WATTS),
    starter: cranking,
    used: visible(electric.used / FULL_WATTS),
    fuelPump: live.fuel.pump ? 0.4 : 0,
    computer: live.ignition ? 0.35 : 0,
    fans: live.fan || climate.fan ? 0.55 : 0,
    lamps,
    leftLamp: lamps * (1 - faults['headlight-out']),
    blower: climate.air > 0 ? 0.6 * live.blower : 0,

    /** How full the lines are in the half of the brakes that can leak. */
    leakingHalf: clamp(live.brakes.fluid / 0.25, 0, 1),
  };
}

export type FlowRates = ReturnType<typeof flowRates>;

const NOTES: Record<FlowId, (live: Live, rates: FlowRates) => string> = {
  air: (live, { air }) => {
    if (air === 0) return 'No air moves. The engine is not turning.';
    if (!live.running)
      return 'The starter turns the engine, and the pistons pull in the first air.';
    if (live.faults['intake-leak'] > 0)
      return 'Extra air gets in through a leak behind the throttle. The computer does not know about it.';
    if (live.fuelCut) return 'The throttle is shut. A little air is pulled through and not burned.';
    if (live.throttle === 0) return 'Only a little air slips past the almost closed throttle.';
    return `The throttle is open. The pistons pull in ${live.airFlow.toFixed(0)} grams of air per second.`;
  },
  fuel: (live) => {
    if (live.fuelCut && Math.abs(live.speed) < 2)
      return 'Injectors are off, because the engine turns faster than it should.';
    if (live.fuelCut) return 'Injectors are off. The moving car keeps the engine turning for free.';
    if (!live.running) return 'No fuel is sprayed. It waits in the rail until the engine runs.';
    if (live.unmetered > 0.2)
      return 'Too little fuel for the real amount of air, because part of the air was not measured.';
    if (live.faults.misfire > 0) return 'Cylinder 2 gets fuel but does not burn it.';
    if (live.fuel.missing > 0.02)
      return `Only ${live.fuel.pressure.toFixed(1)} bar of pressure is left. Each injector sprays too little.`;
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
    if (live.faults['coolant-low'] > 0)
      return 'So little coolant is left that the pump moves mostly air. The heat stays in the engine.';
    if (live.faults['fan-dead'] > 0 && live.coolant > HEAT.fanOn)
      return Math.abs(live.speed) > 30
        ? 'The fan is dead, but the moving air cools the radiator.'
        : 'The fan should run now, but it is dead. Hot coolant comes back from the radiator still hot.';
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
    if (live.faults['oil-low'] > 0)
      return 'The pump sucks air, because the pan is almost empty. Bearings and cams run dry.';
    if (live.fluid === 0) return 'The CVT is empty. All its fluid ran out of the loose hose.';
    if (live.fluid < 1)
      return `CVT fluid runs out of a loose hose. ${Math.round(live.fluid * 100)}% is left.`;
    if (live.oil < 40) return 'Oil is cold and thick. It needs more effort to pump.';
    return 'The pump pushes oil up to the bearings and cams. It drips back into the pan.';
  },
  power: (live, { engine, wheels, slipping }) => {
    if (live.supply === 0 && live.running)
      return 'Without fluid there is no pressure. Nothing grips, so no power reaches the wheels.';
    if (live.heldBack)
      return 'The selector signal was lost for a moment, so the computer holds the engine back.';
    if (slipping)
      return 'The CVT belt slips on its pulley. Part of the power turns into heat there.';
    if (live.lockSlipping)
      return 'The lock-up clutch in the converter slips and grabs. That shakes the car.';
    if (engine < 0 && wheels < 0) return 'Engine braking: the wheels turn the engine.';
    if (engine < 0) return 'The engine is slowing down by itself.';
    if (engine === 0) return 'No power to pass on. An idling engine only keeps itself turning.';
    if (wheels > 0)
      return 'Power goes from the engine through converter and belt to the front wheels.';
    if (live.clutch > 0.5)
      return 'The car stands still. The converter slips and turns the power into heat.';
    return 'The clutch in the CVT is open. No power reaches the wheels.';
  },
  brake: ({ brakes, brake, faults }) => {
    const bar = `${Math.round(brakes.pressure)} bar`;
    if (brake === 0)
      return brakes.fluid < 1
        ? 'No pressure now. Fluid is missing, because a hose leaks.'
        : 'No pressure. The fluid rests until you press the brake.';
    if (brakes.vapour > 0.1)
      return `The fluid boils. Your foot squeezes gas bubbles, and only ${bar} reach the wheels.`;
    if (brakes.fluid < 0.25)
      return `One half of the system is empty after the leak. The other half still makes ${bar}.`;
    if (faults['brake-leak'] > 0)
      return 'Fluid runs out of a leaking hose with every press. Soon one half will be empty.';
    if (faults['booster-leak'] > 0)
      return `The booster does not help. Your foot alone makes only ${bar}.`;
    if (brakes.abs)
      return 'The tires cannot hold more. ABS lets pressure go many times per second, so the wheels keep turning.';
    return `Your foot and the booster make ${bar}. The markers show the push: the fluid itself moves only a little.`;
  },
  refrigerant: ({ climate, faults, ac, running, ambient }) => {
    if (!ac) return 'The A/C is off. The pressure is the same everywhere, and nothing moves.';
    if (!running) return 'The compressor needs a running engine.';
    if (climate.air === 0)
      return 'The compressor waits, because no air passes the cold coil. Switch the cabin fan on.';
    if (ambient <= CLIMATE.coldest) return 'It is too cold outside, so the compressor stays off.';
    if (faults['ac-clutch'] > 0)
      return 'The clutch does not close. The belt turns the pulley, but not the compressor.';
    if (faults['ac-low'] > 0)
      return climate.clutch
        ? 'Too little refrigerant: the compressor sucks the thick pipe almost empty.'
        : 'Too little refrigerant. The pressure fell too low, so the compressor was switched off again.';
    if (climate.high > CLIMATE.warns)
      return `The condenser cannot get rid of the heat. The pressure is already ${Math.round(climate.high)} bar.`;
    if (!climate.clutch)
      return climate.evaporator < CLIMATE.resumes + 1
        ? 'The coil is cold enough. The compressor pauses, so that no ice grows on it.'
        : 'The compressor was switched off to protect it. It comes back when the pressure is normal.';
    return `Dark is hot, with ${Math.round(climate.high)} bar. Light is cold, with ${climate.low.toFixed(1)} bar. The refrigerant takes heat out of the cabin and leaves it in front of the radiator.`;
  },
  'cabin-air': ({ climate, faults, blower, ignition }) => {
    if (faults['blower-dead'] > 0) return 'No air moves. The cabin fan is dead.';
    if (blower === 0 || !ignition) return 'The cabin fan is off.';
    const vent = `${Math.round(climate.vent)} °C`;
    if (faults['cabin-filter'] > 0)
      return `Little air gets through the blocked filter. It comes out with ${vent}.`;
    if (faults['mix-door'] > 0)
      return `The mixing door is stuck. All air goes through the heater and comes out with ${vent}.`;
    const way =
      climate.door < 0.1
        ? 'past the heater'
        : climate.door > 0.9
          ? 'through the heater'
          : 'partly through the heater';
    return `Air goes through the filter and the coil, then ${way}. It comes out with ${vent}.`;
  },
  current: (live, { battery, made }) => {
    const { faults, electric } = live;
    if (!live.ignition) return 'Almost nothing flows. Only clock, alarm and locks are awake.';
    if (live.cranking) {
      if (faults['ground-bad'] > 0)
        return `The battery is full, but ${electric.lost.toFixed(1)} V are lost in a rusty ground cable. Too little is left for the starter.`;
      if (faults['pump-fuse'] > 0)
        return 'The starter gets its current, but the fuse of the fuel pump is blown. No fuel comes.';
      return 'A big rush from the battery to the starter, more than everything else together.';
    }
    const watts = `${Math.round(electric.used / 10) * 10} W`;
    if (made === 0)
      return live.running
        ? `The alternator makes nothing. The battery alone gives ${watts}, and ${Math.round(live.battery * 100)}% is left.`
        : `The battery gives ${watts}. Without the engine, nothing fills it again.`;
    if (faults['ground-bad'] > 0)
      return `${electric.lost.toFixed(1)} V are lost in a rusty ground cable. The more you switch on, the dimmer the lights get.`;
    if (battery > 0) return `The car uses ${watts}. That is more than the alternator makes now.`;
    return `The alternator makes everything the car uses, ${watts}, and fills the battery.`;
  },
};

/** What this flow is doing now, in one sentence. */
export const flowNote = (id: FlowId, live: Live): string => NOTES[id](live, flowRates(live));
