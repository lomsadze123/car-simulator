import type { Vec3 } from '../../data/views';
import type { FlowId, FlowRates } from '../../sim/flows';
import { cylinderPhase, VALVE_LIFT, valveLift, type ValveKind } from '../../sim/kinematics';
import { ABS, type BrakeLine, LEAKING_LINE, LINES, MASTER_LINES } from '../brakes/layout';
import { EXHAUST_LINE, FRONT_AXLE, HALF_TRACK, WHEEL_RADIUS } from '../chassis/layout';
import { BLOWER, BOX, COMPRESSOR, CONDENSER, DUCTS, PIPES, VALVE } from '../climate/layout';
import { COOLER, HOSES } from '../cvt/hoses';
import { DIFF, IDLER, PRIMARY, SECONDARY, Z } from '../cvt/layout';
import {
  CABIN_BOX,
  CABLES,
  COMPUTER,
  ENGINE_BOX,
  LOW_BEAM,
  PUMP as FUEL_PUMP,
} from '../electric/layout';
import { camAxis, CRANK, CYLINDERS, cylinderZ, valveSeat } from '../engine/layout';
import { AIR_HOSE, HEADERS, LOWER_HOSE, RUNNERS, UPPER_HOSE } from '../engine/pipes';

/** What the markers of a lane look like. The renderer turns this into a colour. */
export type LaneLook =
  | 'plain'
  | 'burned'
  | 'cleaned'
  | 'outside-air'
  | 'lost'
  | 'coolant-engine'
  | 'coolant-out'
  | 'coolant-radiator'
  | 'coolant-back'
  | 'high-pressure'
  | 'low-pressure'
  | 'air-outside'
  | 'air-cooled'
  | 'air-vent';

type NumberKey = {
  [K in keyof FlowRates]: FlowRates[K] extends number ? K : never;
}[keyof FlowRates];

export interface Pulse {
  cylinder: number;
  window: ValveKind | 'spray';
}

/** One way that something takes through the car. */
export interface Lane {
  id: string;
  flow: FlowId;
  points: readonly Vec3[];
  rate: NumberKey;
  look: LaneLook;
  /** Lanes that end where this one starts. */
  after?: readonly string[];
  /** Moves in pulses, together with a valve or an injector. */
  pulse?: Pulse;
  /** Gone when nothing flows. Liquids stay where they are. */
  vanishes?: boolean;
  /** How full its pipe is. Without this it is always full. */
  filled?: NumberKey;
  /** The car model has no pipe here, so the lane draws a thin one. */
  channel?: boolean;
  /** Its end moves with a wheel: a hose bends near the wheel, a drive shaft along all of it. */
  follows?: 'hose' | 'shaft';
}

const back = (points: readonly Vec3[]) => [...points].reverse();
const AIR_BOX: Vec3 = [1.74, 0.82, -0.43];
const THROTTLE: Vec3 = [1.8, 0.7, -0.02];
const inlet = valveSeat('intake');
const outlet = valveSeat('exhaust');

const AIR: Lane[] = [
  {
    id: 'air-in',
    flow: 'air',
    rate: 'air',
    look: 'plain',
    vanishes: true,
    points: [[2.16, 0.8, -0.43], [1.95, 0.82, -0.43], AIR_BOX, ...back(AIR_HOSE), THROTTLE],
  },
  ...CYLINDERS.map((n, i): Lane => {
    const z = cylinderZ(n);
    return {
      id: `air-${n}`,
      flow: 'air',
      rate: 'air',
      look: 'plain',
      vanishes: true,
      after: ['air-in'],
      pulse: { cylinder: n, window: 'intake' },
      points: [
        THROTTLE,
        [1.805, 0.697, z * 0.6],
        ...back(RUNNERS[i] ?? []),
        [inlet.x + 0.02, inlet.y + 0.02, z],
        [inlet.x, inlet.y - 0.02, z],
      ],
    };
  }),
];

const RAIL_START: Vec3 = [1.652, 0.78, 0.03];
const FUEL: Lane[] = [
  {
    id: 'fuel-line',
    flow: 'fuel',
    rate: 'fuel',
    look: 'plain',
    channel: true,
    points: [
      [-0.45, 0.45, 0.2],
      [-0.3, 0.47, 0.24],
      [-0.16, 0.3, 0.3],
      [0.3, 0.25, 0.34],
      [0.9, 0.25, 0.3],
      [1.06, 0.36, 0.12],
      [1.13, 0.55, 0.0],
      [1.24, 0.73, -0.04],
      [1.42, 0.79, -0.045],
      [1.58, 0.79, -0.03],
      RAIL_START,
    ],
  },
  ...CYLINDERS.map((n): Lane => {
    const z = cylinderZ(n);
    return {
      id: `fuel-spray-${n}`,
      flow: 'fuel',
      rate: 'fuel',
      look: 'plain',
      vanishes: true,
      after: ['fuel-line'],
      pulse: { cylinder: n, window: 'spray' },
      points: [
        RAIL_START,
        [1.652, 0.78, z * 0.7 + 0.01],
        [1.65, 0.775, z],
        [1.634, 0.743, z],
        [1.605, 0.69, z],
        [inlet.x, inlet.y - 0.01, z],
      ],
    };
  }),
];

const CATALYST_TOP: Vec3 = [1.208, 0.555, 0.2];
const CATALYST_BOTTOM: Vec3 = [1.204, 0.4, 0.2];
const EXHAUST: Lane[] = [
  ...CYLINDERS.map((n, i): Lane => {
    const z = cylinderZ(n);
    return {
      id: `exhaust-${n}`,
      flow: 'exhaust',
      rate: 'exhaust',
      look: 'burned',
      vanishes: true,
      pulse: { cylinder: n, window: 'exhaust' },
      points: [
        [outlet.x, outlet.y - 0.02, z],
        [outlet.x - 0.02, outlet.y + 0.02, z],
        ...(HEADERS[i] ?? []),
        CATALYST_TOP,
      ],
    };
  }),
  {
    id: 'exhaust-catalyst',
    flow: 'exhaust',
    rate: 'exhaust',
    look: 'burned',
    vanishes: true,
    after: CYLINDERS.map((n) => `exhaust-${n}`),
    points: [CATALYST_TOP, [1.205, 0.48, 0.2], CATALYST_BOTTOM],
  },
  {
    id: 'exhaust-pipe',
    flow: 'exhaust',
    rate: 'exhaust',
    look: 'cleaned',
    vanishes: true,
    after: ['exhaust-catalyst'],
    points: [
      CATALYST_BOTTOM,
      ...EXHAUST_LINE,
      [-1.75, 0.355, 0.36],
      [-1.8, 0.3, 0.52],
      [-1.93, 0.234, 0.56],
      [-2.03, 0.232, 0.56],
      [-2.35, 0.25, 0.56],
    ],
  },
  {
    id: 'exhaust-leak',
    flow: 'exhaust',
    rate: 'leak',
    look: 'outside-air',
    vanishes: true,
    points: [
      [1.04, 0.47, 0.33],
      [1.12, 0.43, 0.26],
      [1.2, 0.395, 0.205],
    ],
  },
];

const THERMOSTAT: Vec3 = [1.622, 0.655, -0.03];
const PUMP: Vec3 = [1.62, 0.615, 0.45];
const RADIATOR = { x: 2.02, left: -0.33, right: 0.33 };
const COOLANT: Lane[] = [
  {
    id: 'coolant-engine',
    flow: 'coolant',
    rate: 'pump',
    look: 'coolant-engine',
    channel: true,
    points: [
      PUMP,
      [1.585, 0.57, 0.39],
      [1.583, 0.55, 0.25],
      [1.583, 0.55, 0.08],
      [1.56, 0.6, 0.035],
      [1.47, 0.665, 0.06],
      [1.465, 0.672, 0.35],
      [1.52, 0.68, 0.385],
      [1.57, 0.672, 0.35],
      [1.585, 0.667, 0.08],
      THERMOSTAT,
    ],
  },
  {
    id: 'coolant-bypass',
    flow: 'coolant',
    rate: 'bypass',
    look: 'coolant-engine',
    channel: true,
    after: ['coolant-engine'],
    points: [THERMOSTAT, [1.66, 0.61, 0.0], [1.665, 0.59, 0.2], [1.66, 0.595, 0.38], PUMP],
  },
  {
    id: 'coolant-out',
    flow: 'coolant',
    rate: 'radiator',
    look: 'coolant-out',
    after: ['coolant-engine'],
    points: [THERMOSTAT, ...UPPER_HOSE, [RADIATOR.x, 0.71, RADIATOR.left]],
  },
  ...[0.7, 0.6, 0.5, 0.41].map((y, i): Lane => ({
    id: `coolant-radiator-${i}`,
    flow: 'coolant',
    rate: 'radiator',
    look: 'coolant-radiator',
    points: [
      [RADIATOR.x, 0.71, RADIATOR.left],
      [RADIATOR.x, y, RADIATOR.left + 0.02],
      [RADIATOR.x, y, 0],
      [RADIATOR.x, y, RADIATOR.right - 0.02],
      [RADIATOR.x, 0.4, RADIATOR.right],
    ],
    after: ['coolant-out'],
  })),
  {
    id: 'coolant-back',
    flow: 'coolant',
    rate: 'radiator',
    look: 'coolant-back',
    after: [0, 1, 2, 3].map((i) => `coolant-radiator-${i}`),
    points: [[RADIATOR.x, 0.4, RADIATOR.right], ...back(LOWER_HOSE), PUMP],
  },
];

const GALLERY = { x: 1.447, y: 0.47 };
const OIL_PUMP: Vec3 = [1.5, 0.37, 0.4];
const cams = { intake: camAxis('intake'), exhaust: camAxis('exhaust') };
const oil = (id: string, points: readonly Vec3[], after?: readonly string[]): Lane => ({
  id,
  flow: 'oil',
  rate: 'oil',
  look: 'plain',
  channel: true,
  points,
  ...(after && { after }),
});
const HEAD_FEED: Vec3 = [1.45, 0.72, 0.4];
const hosePoints = (id: string) => HOSES.find((hose) => hose.id === id)?.points ?? [];
const OIL: Lane[] = [
  oil('oil-pickup', [[1.52, 0.312, 0.2], [1.515, 0.316, 0.33], OIL_PUMP]),
  oil(
    'oil-gallery',
    [OIL_PUMP, [1.46, 0.42, 0.4], [GALLERY.x, GALLERY.y, 0.37], [GALLERY.x, GALLERY.y, 0.02]],
    ['oil-pickup'],
  ),
  ...[0.5, 1.5, 2.5, 3.5, 4.5].map((n) => {
    const z = cylinderZ(n);
    return oil(`oil-bearing-${n}`, [
      [GALLERY.x, GALLERY.y, z],
      [CRANK.x - 0.03, CRANK.y + 0.02, z],
      [CRANK.x + 0.03, CRANK.y - 0.02, z],
      [CRANK.x + 0.045, 0.325, z],
    ]);
  }),
  oil('oil-up', [OIL_PUMP, [1.452, 0.44, 0.402], [1.45, 0.6, 0.402], HEAD_FEED], ['oil-pickup']),
  ...(['intake', 'exhaust'] as const).map((kind) =>
    oil(
      `oil-cam-${kind}`,
      [
        HEAD_FEED,
        [cams[kind].x, cams[kind].y, 0.38],
        [cams[kind].x, cams[kind].y, 0.2],
        [cams[kind].x, cams[kind].y, 0.03],
      ],
      ['oil-up'],
    ),
  ),
  ...[1.5, 3.5].map((n) =>
    oil(`oil-drain-${n}`, [
      [1.59, 0.7, cylinderZ(n)],
      [1.595, 0.6, cylinderZ(n)],
      [1.59, 0.45, cylinderZ(n)],
      [1.57, 0.325, cylinderZ(n)],
    ]),
  ),
  {
    ...oil('oil-cvt-primary', [
      [1.475, 0.31, Z.pulleys],
      [1.5, 0.35, Z.pulleys - 0.08],
      [PRIMARY.x, PRIMARY.y, Z.pulleys - 0.07],
      [PRIMARY.x, PRIMARY.y, Z.pulleys],
    ]),
    rate: 'cvtFluid',
  },
  {
    ...oil('oil-cvt-secondary', [
      [1.475, 0.31, Z.pulleys],
      [1.42, 0.4, Z.pulleys - 0.09],
      [SECONDARY.x, SECONDARY.y, Z.pulleys - 0.07],
      [SECONDARY.x, SECONDARY.y, Z.pulleys],
    ]),
    rate: 'cvtFluid',
  },
  {
    ...oil('oil-cvt-cooler', [
      ...back(hosePoints('fluid-out')),
      COOLER.at,
      ...hosePoints('fluid-back'),
    ]),
    rate: 'cvtFluid',
  },
];

const power = (
  id: string,
  rate: 'engine' | 'wheels',
  points: readonly Vec3[],
  after?: readonly string[],
): Lane => ({
  id,
  flow: 'power',
  rate,
  look: 'plain',
  vanishes: true,
  points,
  ...(after && { after }),
});
const PRIMARY_MIDDLE: Vec3 = [PRIMARY.x, PRIMARY.y, Z.pulleys];
const DIFF_MIDDLE: Vec3 = [DIFF.x, DIFF.y, Z.differential];
const POWER: Lane[] = [
  power('power-crank', 'engine', [
    [CRANK.x, CRANK.y, 0.39],
    [CRANK.x, CRANK.y, 0.1],
    [CRANK.x, CRANK.y, Z.converter],
    [CRANK.x, CRANK.y, Z.planetary],
    PRIMARY_MIDDLE,
  ]),
  power(
    'power-belt',
    'wheels',
    [
      PRIMARY_MIDDLE,
      [SECONDARY.x, SECONDARY.y, Z.pulleys],
      [SECONDARY.x, SECONDARY.y, Z.firstGears],
      [IDLER.x, IDLER.y, Z.firstGears],
      [IDLER.x, IDLER.y, Z.secondGears],
      [DIFF.x, DIFF.y, Z.secondGears],
      DIFF_MIDDLE,
    ],
    ['power-crank'],
  ),
  ...([-1, 1] as const).map((side): Lane => ({
    ...power(
      side < 0 ? 'power-left' : 'power-right',
      'wheels',
      [
        DIFF_MIDDLE,
        [FRONT_AXLE, 0.352, Z.differential + side * 0.2],
        [FRONT_AXLE, WHEEL_RADIUS, side * (HALF_TRACK - 0.05)],
      ],
      ['power-belt'],
    ),
    follows: 'shaft',
  })),
  {
    id: 'power-lost',
    flow: 'power',
    rate: 'lost',
    look: 'lost',
    vanishes: true,
    after: ['power-crank'],
    points: [
      PRIMARY_MIDDLE,
      [PRIMARY.x + 0.02, PRIMARY.y + 0.1, Z.pulleys - 0.02],
      [PRIMARY.x + 0.01, PRIMARY.y + 0.2, Z.pulleys],
      [PRIMARY.x + 0.03, PRIMARY.y + 0.32, Z.pulleys - 0.02],
    ],
  },
];

const brakeLane = (id: string, points: readonly Vec3[]): Lane => ({
  id: `brake-${id}`,
  flow: 'brake',
  rate: 'brake',
  look: 'plain',
  points,
  follows: 'hose',
});
/** Each half feeds one front wheel and the rear wheel across from it. */
const HALVES: readonly (readonly BrakeLine['id'][])[] = [
  [LEAKING_LINE, 'rear-right'],
  ['front-right', 'rear-left'],
];
const BRAKE: Lane[] = HALVES.flatMap((wheels, i) => {
  const master = `master-${i + 1}`;
  const lanes = [
    brakeLane(master, [...(MASTER_LINES[i] ?? []), ABS.at]),
    ...LINES.filter(({ id }) => wheels.includes(id)).map(({ id, points }) => ({
      ...brakeLane(id, [ABS.at, ...points]),
      after: [`brake-${master}`],
    })),
  ];
  return wheels.includes(LEAKING_LINE)
    ? lanes.map((lane): Lane => ({ ...lane, filled: 'leakingHalf' }))
    : lanes;
});

const refrigerant = (
  id: string,
  look: LaneLook,
  points: readonly Vec3[],
  after?: string,
): Lane => ({
  id: `refrigerant-${id}`,
  flow: 'refrigerant',
  rate: 'refrigerant',
  look,
  points,
  ...(after && { after: [`refrigerant-${after}`] }),
});
const [COOL_X, COOL_Y] = CONDENSER.at;
const REFRIGERANT: Lane[] = [
  refrigerant('hot', 'high-pressure', PIPES.hot.points, 'compressor'),
  // Down through the condenser, from one side to the other.
  refrigerant(
    'condenser',
    'high-pressure',
    [
      [COOL_X, COOL_Y + 0.145, 0.33],
      [COOL_X, COOL_Y + 0.14, -0.27],
      [COOL_X, COOL_Y + 0.06, -0.28],
      [COOL_X, COOL_Y + 0.05, 0.27],
      [COOL_X, COOL_Y - 0.03, 0.28],
      [COOL_X, COOL_Y - 0.04, -0.29],
      [COOL_X, COOL_Y - 0.11, -0.29],
      [COOL_X, COOL_Y - 0.12, 0.33],
    ],
    'hot',
  ),
  refrigerant('liquid', 'high-pressure', PIPES.liquid.points, 'condenser'),
  refrigerant(
    'coil',
    'low-pressure',
    [
      PIPES.liquid.points.at(-1) ?? VALVE,
      [0.96, 0.78, 0.14],
      [0.91, 0.77, BOX.coil[2]],
      [0.76, 0.76, BOX.coil[2]],
      [0.75, 0.69, BOX.coil[2]],
      [0.9, 0.68, BOX.coil[2]],
      [0.9, 0.6, BOX.coil[2]],
      [0.76, 0.59, BOX.coil[2]],
      [0.86, 0.565, BOX.coil[2]],
      [0.97, 0.66, 0.15],
      PIPES.cold.points[0] ?? VALVE,
    ],
    'liquid',
  ),
  refrigerant('cold', 'low-pressure', PIPES.cold.points, 'coil'),
  refrigerant(
    'compressor',
    'high-pressure',
    [
      PIPES.cold.points.at(-1) ?? VALVE,
      [COMPRESSOR.at[0] - 0.03, COMPRESSOR.at[1] + 0.02, COMPRESSOR.scrollZ],
      [COMPRESSOR.at[0], COMPRESSOR.at[1] - 0.025, COMPRESSOR.scrollZ],
      [COMPRESSOR.at[0] + 0.02, COMPRESSOR.at[1] + 0.01, COMPRESSOR.scrollZ],
      PIPES.hot.points[0] ?? VALVE,
    ],
    'cold',
  ),
];

const cabinAir = (
  id: string,
  rate: 'cabinAir' | 'heated' | 'past',
  look: LaneLook,
  points: readonly Vec3[],
  after?: readonly string[],
): Lane => ({
  id: `cabin-air-${id}`,
  flow: 'cabin-air',
  rate,
  look,
  vanishes: true,
  points,
  ...(after && { after: after.map((name) => `cabin-air-${name}`) }),
});
const BEHIND_COIL: Vec3 = [0.82, 0.68, 0.07];
const BOX_TOP: Vec3 = [0.82, 0.81, 0];
const CABIN_AIR: Lane[] = [
  cabinAir('in', 'cabinAir', 'air-outside', [
    [1.12, 0.98, 0.42],
    [0.98, 0.93, 0.42],
    [0.87, 0.85, 0.42],
    BLOWER.at,
    [0.84, 0.68, 0.33],
    [0.835, 0.68, 0.24],
  ]),
  ...[-0.06, 0.06].map((dy, i) =>
    cabinAir(
      `coil-${i}`,
      'cabinAir',
      'air-cooled',
      [[0.835, 0.68, 0.24], [0.83, 0.68 + dy, 0.19], [0.82, 0.68 + dy, 0.12], BEHIND_COIL],
      ['in'],
    ),
  ),
  cabinAir(
    'past',
    'past',
    'air-cooled',
    [BEHIND_COIL, [0.82, 0.74, 0.04], BOX_TOP],
    ['coil-0', 'coil-1'],
  ),
  cabinAir(
    'heater',
    'heated',
    'air-vent',
    [
      BEHIND_COIL,
      [0.82, 0.62, 0.01],
      [0.82, 0.615, -0.055],
      [0.82, 0.66, -0.105],
      [0.82, 0.77, -0.09],
      BOX_TOP,
    ],
    ['coil-0', 'coil-1'],
  ),
  ...DUCTS.map((points, i) => {
    const [x, y, z] = points.at(-1) ?? BOX_TOP;
    return cabinAir(
      `vent-${i}`,
      'cabinAir',
      'air-vent',
      [BOX_TOP, ...points, [x - 0.12, y + 0.01, z], [x - 0.3, y - 0.01, z * 0.95]],
      ['past', 'heater'],
    );
  }),
];

const current = (
  id: string,
  rate: Lane['rate'],
  points: readonly Vec3[],
  after?: string,
  channel = true,
): Lane => ({
  id: `current-${id}`,
  flow: 'current',
  rate,
  look: 'plain',
  vanishes: true,
  points,
  ...(channel && { channel: true }),
  ...(after && { after: [`current-${after}`] }),
});
const FUSE_TOP: Vec3 = [ENGINE_BOX.at[0], ENGINE_BOX.at[1] + 0.03, ENGINE_BOX.at[2]];
const FUSE_SIDE: Vec3 = CABLES.starter.points[0] ?? FUSE_TOP;
const CURRENT: Lane[] = [
  current('battery', 'battery', [...CABLES.battery.points, FUSE_TOP], undefined, false),
  current(
    'made',
    'made',
    [...back(CABLES.alternator.points), ...back(CABLES.starter.points).slice(1), FUSE_TOP],
    undefined,
    false,
  ),
  current(
    'starter',
    'starter',
    [FUSE_TOP, FUSE_SIDE, ...CABLES.starter.points.slice(1)],
    'battery',
    false,
  ),
  current('ground', 'battery', back(CABLES.groundEngine.points), undefined, false),
  current('computer', 'computer', [
    FUSE_TOP,
    [1.5, 0.95, -0.24],
    [1.6, 0.94, -0.3],
    [1.62, 0.88, -0.5],
    [1.56, 0.81, -0.565],
    COMPUTER.at,
  ]),
  current('fans', 'fans', [
    FUSE_TOP,
    [1.6, 0.93, -0.16],
    [1.8, 0.86, -0.2],
    [1.93, 0.77, -0.17],
    [1.965, 0.58, -0.172],
  ]),
  ...([-1, 1] as const).map((side) =>
    current(side < 0 ? 'lamp-left' : 'lamp-right', side < 0 ? 'leftLamp' : 'lamps', [
      FUSE_TOP,
      [1.62, 0.95, -0.12],
      [1.88, 0.88, side * 0.25],
      [1.92, 0.82, side * 0.5],
      [LOW_BEAM[0], LOW_BEAM[1], side * LOW_BEAM[2]],
    ]),
  ),
  current('cabin', 'computer', [
    FUSE_TOP,
    [1.36, 0.93, -0.2],
    [1.12, 0.9, -0.55],
    [0.95, 0.82, -0.66],
    [0.86, 0.72, -0.67],
    CABIN_BOX.at,
  ]),
  current(
    'blower',
    'blower',
    [
      CABIN_BOX.at,
      [0.9, 0.62, -0.5],
      [0.93, 0.6, -0.2],
      [0.94, 0.52, 0.1],
      [0.9, 0.56, 0.35],
      [BLOWER.at[0], BLOWER.at[1] - 0.08, BLOWER.at[2]],
    ],
    'cabin',
  ),
  current('fuel-pump', 'fuelPump', [
    FUSE_TOP,
    [1.34, 0.9, -0.24],
    [1.08, 0.72, -0.62],
    [0.8, 0.42, -0.72],
    [0.0, 0.4, -0.72],
    [-0.3, 0.45, -0.5],
    [-0.42, 0.53, 0.0],
    [FUEL_PUMP.x, FUEL_PUMP.top + 0.02, FUEL_PUMP.z],
  ]),
];

export const LANES: readonly Lane[] = [
  ...AIR,
  ...FUEL,
  ...EXHAUST,
  ...COOLANT,
  ...OIL,
  ...POWER,
  ...BRAKE,
  ...REFRIGERANT,
  ...CABIN_AIR,
  ...CURRENT,
];

/** A valve is open for a third of the cycle, on a smooth curve: one sixth of full lift on average. */
const AVERAGE_LIFT = VALVE_LIFT / 6;

/**
 * Speed of a pulsing lane compared with its average. In slow motion it stops while the valve is
 * shut. Port injectors spray just before the intake valve opens, while the exhaust valve is open.
 */
export function gate(pulse: Pulse, crankDegrees: number, slow: number): number {
  if (slow === 1) return 1;
  const kind = pulse.window === 'intake' ? 'intake' : 'exhaust';
  return valveLift(kind, cylinderPhase(pulse.cylinder, crankDegrees)) / AVERAGE_LIFT;
}
