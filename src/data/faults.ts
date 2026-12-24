import type { Demo } from '../sim/demo';
import { FAULT_IDS, type FaultId, type Faults } from '../sim/faults';
import type { FlowId } from '../sim/flows';
import type { Code } from '../sim/state';
import type { PartId } from './parts';

export interface Fault {
  name: string;
  /** The part that is broken. */
  part: PartId;
  /** What is physically wrong. */
  what: string;
  /** What the driver sees, hears or feels. */
  notice: string;
  /** Code this simulation stores. */
  code?: Code;
  demo: Demo & {
    /** Flows that show the fault best. */
    flows: readonly FlowId[];
    /** Where to look, and when. */
    watch: string;
  };
}

const DRIVING = { warm: true, ambient: 20, selector: 'D', brake: 0 } as const;
const STEADY = { ...DRIVING, throttle: 0.22 } as const;

export const FAULTS: Record<FaultId, Fault> = {
  'catalyst-worn': {
    name: 'Worn catalyst',
    part: 'catalyst',
    what: 'The coating inside can no longer store oxygen, so harmful gas passes through.',
    notice: 'Usually only the check engine light. The car drives normally.',
    code: 'P0421',
    demo: {
      ...STEADY,
      flows: ['exhaust'],
      watch: 'The rear O2 sensor starts to copy the front one. The code comes within a minute.',
    },
  },
  'exhaust-leak': {
    name: 'Exhaust leak',
    part: 'exhaust-pipe',
    what: 'A gap near the rear O2 sensor lets outside air into the pipe.',
    notice: 'Ticking or puffing under the car, loudest when cold, and a check engine light.',
    code: 'P0421',
    demo: {
      ...STEADY,
      flows: ['exhaust'],
      watch:
        'The catalyst is healthy, but the extra air makes the rear sensor swing. Same code as a worn catalyst.',
    },
  },
  'rear-o2-bad': {
    name: 'Bad rear O2 sensor',
    part: 'o2-downstream',
    what: 'The sensor behind the catalyst reports swings that are not there.',
    notice: 'Only the check engine light. The car drives normally.',
    code: 'P0421',
    demo: {
      ...STEADY,
      flows: ['exhaust'],
      watch: 'The gas leaves clean, but the sensor says it does not. Same code as a worn catalyst.',
    },
  },
  misfire: {
    name: 'Misfire in cylinder 2',
    part: 'ignition-coils',
    what: 'The coil gives no spark, so the fuel in cylinder 2 does not burn.',
    notice:
      'Shaking, less power, and a check engine light. A flashing light means: stop as soon as it is safe.',
    code: 'P0302',
    demo: {
      ...STEADY,
      flows: ['fuel', 'exhaust'],
      watch: 'Every fourth push is missing. Unburned fuel heats the catalyst and can destroy it.',
    },
  },
  'cvt-pressure-slow': {
    name: 'Slow CVT pressure control',
    part: 'valve-body',
    what: 'Pressure on the pulleys follows the computer too late and swings around its goal.',
    notice: 'Shudder and small jumps at low speed while pulling away.',
    code: 'P0776',
    demo: {
      ...DRIVING,
      throttle: 0.35,
      flows: ['power'],
      watch:
        'Pressure drops for a moment, the belt slips, then grabs again. You feel it as a jerk.',
    },
  },
  'belt-worn': {
    name: 'Slipping CVT belt',
    part: 'cvt-pulleys',
    what: 'Belt and pulleys are worn smooth and cannot hold full engine torque.',
    notice: 'Engine speed jumps up but the car does not go faster. Worst at full throttle.',
    code: 'P0776',
    demo: {
      ...DRIVING,
      throttle: 1,
      flows: ['power'],
      watch: 'The first pulley turns faster than the belt. Power is lost as heat between them.',
    },
  },
  'mount-worn': {
    name: 'Worn engine mount',
    part: 'engine-mounts',
    what: 'The rubber is cracked or soft and passes engine shaking into the body.',
    notice: 'Vibration in the seat and steering wheel when standing in D. Often gone in N.',
    demo: {
      ...DRIVING,
      throttle: 0,
      brake: 0.5,
      flows: ['power'],
      watch:
        'The engine rocks more than before, drawn larger than real. Select N and compare the shaking.',
    },
  },
  'thermostat-open': {
    name: 'Thermostat stuck open',
    part: 'thermostat',
    what: 'The valve does not close fully, so coolant visits the radiator even when it is cold.',
    notice: 'Slow warm-up, weak cabin heat, and more fuel used.',
    demo: {
      warm: false,
      ambient: 0,
      selector: 'D',
      brake: 0,
      throttle: 0.2,
      lead: 900,
      flows: ['coolant'],
      watch: 'After 15 minutes of driving, the engine is still not warm.',
    },
  },
  'thermostat-closed': {
    name: 'Thermostat stuck closed',
    part: 'thermostat',
    what: 'The valve does not open, so hot coolant cannot reach the radiator.',
    notice: 'The temperature climbs quickly. Stop and switch off, or the engine can be ruined.',
    demo: {
      ...DRIVING,
      throttle: 0.3,
      lead: 20,
      flows: ['coolant'],
      watch: 'Coolant only circles inside the engine. It overheats within about a minute.',
    },
  },
  'battery-weak': {
    name: 'Weak battery',
    part: 'battery',
    what: 'An old battery cannot give the starter enough current, above all in the cold.',
    notice: 'Slow cranking, dim lights, clicking, or no start on a cold morning.',
    demo: {
      warm: false,
      ambient: -20,
      selector: 'P',
      brake: 0,
      throttle: 0,
      starting: true,
      flows: [],
      watch: 'Voltage drops deeply and the starter is too weak. Start again to repeat it.',
    },
  },
};

const BY_PART = new Map<PartId, FaultId[]>();
for (const id of FAULT_IDS) {
  const { part } = FAULTS[id];
  BY_PART.set(part, [...(BY_PART.get(part) ?? []), id]);
}

const NONE: readonly FaultId[] = [];
export const faultsOfPart = (part: PartId): readonly FaultId[] => BY_PART.get(part) ?? NONE;

/** True while any fault of this part is switched on. */
export const isBroken = (part: PartId, faults: Faults): boolean =>
  faultsOfPart(part).some((id) => faults[id] > 0);
