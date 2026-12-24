import type { Phase, Warning } from '../sim/readings';

/** What the driver reads about each state of the car. */
export const PHASES: Record<Phase, { name: string; text: string }> = {
  off: {
    name: 'Engine off',
    text: 'Nothing turns. The battery only feeds the clock, alarm and locks.',
  },
  ignition: {
    name: 'Ignition on',
    text: 'The computers wake up and the fuel pump builds pressure. Oil and battery lights are normal now.',
  },
  cranking: {
    name: 'Starting',
    text: 'The starter motor turns the engine while the battery voltage drops. Fuel and spark begin.',
  },
  stalled: {
    name: 'Engine stalled',
    text: 'Engine speed fell too low to keep turning. Select P or N, then start again.',
  },
  'cold-idle': {
    name: 'Cold idle',
    text: 'The engine idles fast and burns extra fuel to warm itself and the catalytic converter.',
  },
  'warm-idle': {
    name: 'Warm idle',
    text: 'Engine speed is as low as it can run smoothly. In D, the torque converter slips against the brake.',
  },
  accelerating: {
    name: 'Accelerating',
    text: 'The CVT lets the engine speed up first, then keeps it there while the car catches up.',
  },
  cruising: {
    name: 'Cruising',
    text: 'The CVT picks a tall ratio to keep the engine slow. The torque converter is locked to save fuel.',
  },
  coasting: {
    name: 'Coasting',
    text: 'The wheels turn the engine. Above idle speed, the injectors switch off and no fuel is used.',
  },
  braking: {
    name: 'Braking',
    text: 'The brakes turn speed into heat. The CVT moves back to its low ratio, ready to pull away.',
  },
};

export const WARNINGS: Record<Warning, string> = {
  'check-engine': 'Check engine',
  overheating: 'Overheating',
  oil: 'Oil pressure',
  battery: 'Battery',
};
