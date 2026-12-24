import type { Vec3 } from '../../data/views';
import type { FlowId, FlowRates } from '../../sim/flows';
import { cylinderPhase, VALVE_LIFT, valveLift, type ValveKind } from '../../sim/kinematics';
import { ABS, type BrakeLine, LEAKING_LINE, LINES, MASTER_LINES } from '../brakes/layout';
import { EXHAUST_LINE, FRONT_AXLE, HALF_TRACK, WHEEL_RADIUS } from '../chassis/layout';
import { COOLER, HOSES } from '../cvt/hoses';
import { DIFF, IDLER, PRIMARY, SECONDARY, Z } from '../cvt/layout';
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
  | 'coolant-back';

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

export const LANES: readonly Lane[] = [
  ...AIR,
  ...FUEL,
  ...EXHAUST,
  ...COOLANT,
  ...OIL,
  ...POWER,
  ...BRAKE,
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
