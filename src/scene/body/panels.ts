import type { Vec3 } from '../../data/views';
import { FRONT_AXLE, REAR_AXLE, WHEEL_RADIUS } from '../chassis/layout';
import { bar, lifted, lining, merge, sheet, spread, trim, type Surface } from './geometry';
import {
  ARCH_RADIUS,
  archY,
  baseS,
  cap,
  creaseY,
  curve,
  lerp,
  lower,
  LOWER_S,
  qAtS,
  roof,
  roofEdge,
  sAtX,
  sAtZ,
  topEdge,
  upper,
  windowBase,
} from './surface';

/**
 * Every panel of the body, cut from the surfaces in `surface.ts`. Side panels are made for the
 * right side of the car and mirrored. Panels that open stop a little short of their neighbours.
 */
const GAP = 0.0022;

/** Where the doors and the tailgate end. */
export const DOOR_FRONT = 0.9;
export const PILLAR = -0.065;
const DOOR_REAR = -1.075;
/** The rear door curves around the wheel. */
const DOOR_ARC = 0.475;
const GATE_S = sAtZ('back', 0.655, 0.8);
const GATE_Q = qAtS(GATE_S);
const GATE_BOTTOM = 0.66;

const { nose, tail } = LOWER_S;

/** Top of the black plastic around the bottom of the car. */
const skirtTop = curve([
  [tail, 0.37],
  [-1.95, 0.34],
  [-1.7, 0.31],
  [1.7, 0.31],
  [2.1, 0.32],
  [nose, 0.35],
]);
const topY = (s: number) => topEdge(s)[1];

/** Bottom of a painted panel: the black skirt, or the wheel opening where that is higher. */
function openingY(s: number, radius = ARCH_RADIUS): number {
  if (archY(lower(s, WHEEL_RADIUS)[0], radius) === 0) return skirtTop(s);
  let y = 0.6;
  // Around the corners x depends on the height, so step towards the answer.
  for (let i = 0; i < 30; i++) y = (y + archY(lower(s, y)[0], radius)) / 2;
  return Math.max(skirtTop(s), y);
}

/** Columns along the car, closer together where a wheel opening gets steep. */
function columns(from: number, to: number, step = 0.03): number[] {
  const all = spread(from, to, Math.max(2, Math.ceil(Math.abs(to - from) / step)));
  for (const axle of [FRONT_AXLE, REAR_AXLE]) {
    for (const radius of [ARCH_RADIUS, DOOR_ARC]) {
      for (let i = 0; i <= 30; i++) {
        const a = (i / 30) * Math.PI;
        const y = WHEEL_RADIUS + radius * Math.sin(a);
        all.push(sAtX(axle + radius * Math.cos(a), y));
      }
    }
  }
  const inside = all.filter((s) => s >= from && s <= to).sort((a, b) => a - b);
  return inside.filter((s, i) => i === 0 || s - (inside[i - 1] ?? 0) > 1e-4);
}

type Limit = (s: number) => number;
const ring =
  (low: Limit, high: Limit): Surface =>
  (s, t) =>
    lower(s, lerp(low(s), high(s), t));
const rows = spread(0, 1, 40);
/** Side panel with a row of points right on the sharp line, so that it stays sharp. */
const side =
  (low: Limit): Surface =>
  (s, t) => {
    const crease = creaseY(s);
    return lower(s, t < 0.5 ? lerp(low(s), crease, 2 * t) : lerp(crease, topY(s), 2 * t - 1));
  };

const window =
  (low: Limit, high: Limit): Surface =>
  (q, t) =>
    upper(q, lerp(low(q), high(q), t));
const fixed = (value: number) => () => value;

/** Front of the car as a surface over the distance from the centre line and the height. */
const front: Surface = (z, y) => lower(sAtZ('front', z, y), y);
const back: Surface = (z, y) => lower(sAtZ('back', z, y), y);

function fender() {
  const sides = sheet(side(openingY), columns(DOOR_FRONT + GAP, nose), rows);
  // Top of the fender, and the strip in front of the hood.
  const start = DOOR_FRONT + GAP;
  const turn = sAtX(HOOD.x1, 0.87);
  const top: Surface = (s, t) => {
    const edge = topEdge(s);
    const g = Math.max(0, (s - turn) / (nose - turn));
    const z = g > 0 ? HOOD.z1 * (1 - g) : hoodSide(edge[0]);
    const x = g > 0 ? hoodFront(z) : edge[0];
    const at: Vec3 = [
      lerp(x + (g > 0 ? GAP : 0), edge[0], t),
      0,
      lerp(z + GAP * (1 - g), edge[2], t),
    ];
    return [at[0], cap(at[0], at[2]), at[2]];
  };
  return merge([sides, sheet(top, spread(start, nose, 70), spread(0, 1, 8))]);
}

/** Outline of the hood, seen from above. */
const HOOD = { x0: 1.11, z0: 0.745, x1: 1.97, z1: 0.56 } as const;
const hoodSide = (x: number) => lerp(HOOD.z0, HOOD.z1, (x - HOOD.x0) / (HOOD.x1 - HOOD.x0));
const hoodFront = (z: number) => 2.125 - 0.155 * (Math.abs(z) / HOOD.z1) ** 2.4;
const hoodBack = (z: number) => 1.31 - 0.2 * (Math.abs(z) / HOOD.z0) ** 2;
const hoodTop: Surface = (c, t) => {
  const z = c * lerp(HOOD.z0, HOOD.z1, t);
  const x = lerp(hoodBack(z), hoodFront(z), t);
  return [x, cap(x, z), z];
};

/** Black strip between hood and windshield, where the wipers sit. */
const cowl: Surface = (q, t) => {
  const base = windowBase(q);
  const z = base[2] * (HOOD.z0 / (windowBase(-0.35)[2] || 1));
  const x = hoodBack(z) - GAP;
  const dip = 0.014 * Math.sin(Math.PI * t);
  return [lerp(base[0], x, t), lerp(base[1], cap(x, z) - 0.004, t) - dip, lerp(base[2], z, t)];
};

/** Closes the step between the windows and the panels below them. */
const shelf: Surface = (q, t) => {
  const base = windowBase(q);
  const edge = topEdge(q > 0.92 ? baseS(q) : sAtX(base[0], 1));
  return [base[0], lerp(base[1] + 0.001, edge[1], t), lerp(base[2], edge[2], t)];
};

/** Black tunnel above a wheel. */
function liner(axle: number) {
  const place: Surface = (a, t) => {
    const x = axle + (ARCH_RADIUS + 0.001) * Math.cos(a);
    const y = WHEEL_RADIUS + (ARCH_RADIUS + 0.001) * Math.sin(a);
    return [x, y, lerp(lower(sAtX(x, y), y)[2] - 0.004, 0.57, t)];
  };
  const wall: Surface = (a, t) => [
    axle + ARCH_RADIUS * Math.cos(a) * t,
    WHEEL_RADIUS + ARCH_RADIUS * Math.sin(a) * t,
    0.57,
  ];
  const tunnel = sheet(place, spread(0, Math.PI, 40), [0, 1]);
  return axle > 0 ? tunnel : merge([tunnel, sheet(wall, spread(0, Math.PI, 30), [0, 1])]);
}

const FRONT_GLASS = [0.032, 0.333] as const;
const REAR_GLASS = [0.387, 0.742] as const;
const GLASS_TOP = 0.89;
const quarterTop = curve([
  [0.795, 0.87],
  [0.87, 0.8],
  [0.91, 0.6],
  [0.94, 0.12],
]);

function doorPanel(from: number, to: number, low: Limit) {
  const surface = side(low);
  const as = columns(from, to);
  return { skin: sheet(surface, as, rows), lining: lining(surface, as, spread(0, 1, 10), 0.055) };
}

const between = (from: number, to: number, count = 16) => spread(from, to, count);

/** Rounded trapezoid of the grille: half width at each height. */
const GRILLE = { bottom: 0.385, top: 0.815 } as const;
const grilleHalf = curve([
  [GRILLE.bottom, 0.42],
  [0.41, 0.465],
  [0.46, 0.478],
  [0.76, 0.392],
  [0.797, 0.365],
  [GRILLE.top, 0.325],
]);
function grilleFrame(): Vec3[] {
  const outside = lifted(front, 0.006);
  const heights = [0.385, 0.396, 0.42, 0.46, 0.53, 0.6, 0.68, 0.75, 0.79, 0.809, 0.815];
  const right = heights.map((y) => outside(grilleHalf(y), y));
  const left = heights.map((y) => outside(-grilleHalf(y), y)).toReversed();
  const across = (y: number, from: number) =>
    [0.6, 0.2, -0.2, -0.6].map((k) => outside(k * from * grilleHalf(y), y));
  return [...right, ...across(GRILLE.top, 1), ...left, ...across(GRILLE.bottom, -1)];
}
const mesh = (bottom: number, top: number) =>
  sheet(
    (y, k) => lifted(front, 0.0025)(k * (grilleHalf(y) - 0.006), y),
    between(bottom, top, 8),
    between(-1, 1, 40),
  );
const slats = (bottom: number, top: number, count: number) =>
  merge(
    spread(bottom, top, count + 1)
      .slice(1, -1)
      .map((y) =>
        bar(
          between(-1, 1, 24).map((k) => lifted(front, 0.004)(k * (grilleHalf(y) - 0.014), y)),
          0.0035,
        ),
      ),
  );

const HEADLIGHT = { tip: 1.62, end: 2.17 } as const;
const headlightTop = curve([
  [1.62, 0.905],
  [1.8, 0.895],
  [2.0, 0.853],
  [2.17, 0.812],
]);
const headlightBottom = curve([
  [1.62, 0.89],
  [1.72, 0.822],
  [1.85, 0.77],
  [2.05, 0.736],
  [2.17, 0.75],
]);
const headlight =
  (low = 0, high = 1): Surface =>
  (s, t) =>
    lower(s, lerp(headlightBottom(s), headlightTop(s), lerp(low, high, t)));

const LAMP_IN = sAtZ('back', 0.39, 0.88);
const tailTop = curve([
  [LAMP_IN, 0.955],
  [GATE_S, 0.966],
  [-1.66, 0.99],
]);
const tailBottom = curve([
  [LAMP_IN, 0.835],
  [GATE_S, 0.82],
  [-1.76, 0.905],
  [-1.66, 0.975],
]);
const tailLamp =
  (low = 0, high = 1): Surface =>
  (s, t) =>
    lower(s, lerp(tailBottom(s), tailTop(s), lerp(low, high, t)));

/** Rectangle on the front or the back: z from a to b, y from c to d. */
const plate = (
  surface: Surface,
  lift: number,
  z: readonly [number, number],
  y: readonly [number, number],
) => sheet(lifted(surface, lift), between(...z, 20), between(...y, 6));

const spoiler: Surface = (q, t) => {
  const [x, y, z] = roofEdge(q);
  const reach =
    0.13 * Math.max(0, Math.sin(Math.min(1, Math.max(0, q - 1)) * (Math.PI / 2))) ** 0.7;
  return [x - reach * t, y + 0.004 - 0.03 * t * t, z * (1 - 0.02 * t)];
};
/** Underside of the spoiler, back to the rear window. */
const spoilerBase = () =>
  sheet(
    (q, t) => {
      const [x, y, z] = across(spoiler, 2)(q, 1 - t);
      return [x, y - 0.018 * Math.sin((Math.PI / 2) * Math.min(1, 3 * t)), z];
    },
    between(GATE_Q - 0.12, 4.12 - GATE_Q, 50),
    spread(0, 1, 6),
  );
/** Continues past the middle, so that one sheet spans the whole width. */
const across =
  (surface: Surface, middle: number): Surface =>
  (a, b) => {
    if (a <= middle) return surface(a, b);
    const [x, y, z] = surface(2 * middle - a, b);
    return [x, y, -z];
  };

export function buildBody() {
  const gateSurface: Surface = side(fixed(GATE_BOTTOM + GAP));
  const gateColumns = between(2 * tail - GATE_S + GAP, GATE_S - GAP, 60);
  const gateFrame = (low: number, high: number) => window(fixed(low), fixed(high));
  const roofSheet: Surface = (q, c) => {
    const [x, , z] = roofEdge(q);
    return [x, roof(x, z * c), z * c];
  };
  const rearDoorLow: Limit = (s) => Math.max(0.315, archY(s, DOOR_ARC));
  const hoodAs = between(-1, 1, 48);

  return {
    paint: merge([
      fender(),
      // Behind the rear door, around the wheel, and the corner of the bumper
      sheet(side(openingY), columns(GATE_S + GAP, DOOR_REAR - GAP), rows),
      sheet(
        ring(openingY, (s) => Math.max(openingY(s), archY(s, DOOR_ARC) - 2 * GAP)),
        columns(DOOR_REAR - GAP, REAR_AXLE + DOOR_ARC - 0.004, 0.01),
        spread(0, 1, 6),
      ),
      sheet(ring(skirtTop, fixed(GATE_BOTTOM - GAP)), between(tail, GATE_S + GAP, 30), rows),
      // Pillars and the frame above the doors
      sheet(window(fixed(0), fixed(1)), between(-0.3, 0.028), spread(0, 1, 16)),
      sheet(window(fixed(0.955), fixed(1)), between(0.028, GATE_Q - 0.003, 50), [0, 0.5, 1]),
      sheet(window(quarterTop, fixed(0.955)), between(0.778, 0.94, 24), spread(0, 1, 10)),
      sheet(window(fixed(0), fixed(0.955)), between(0.94, GATE_Q - 0.003, 30), spread(0, 1, 16)),
      sheet(shelf, between(-0.35, 0.028, 20), [0, 1]),
      sheet(shelf, between(0.778, GATE_Q - 0.003, 40), [0, 1]),
    ]),
    roof: sheet(roofSheet, between(-0.999, 1.999, 160), between(-1, 1, 40)),
    headliner: sheet(
      (q, c) => {
        const [x, y, z] = roofSheet(q, c);
        return [x, y - 0.028, z * 0.985];
      },
      between(-0.98, 1.98, 80),
      between(-1, 1, 20),
    ),
    skirt: merge([
      sheet(
        lifted(ring(fixed(0.215), skirtTop), 0.004),
        columns(sAtX(1.725, 0.3), nose),
        [0, 0.5, 1],
      ),
      sheet(
        lifted(ring(fixed(0.215), skirtTop), 0.014),
        between(-0.945, 0.945, 40),
        [0, 0.3, 0.7, 1],
      ),
      sheet(
        lifted(ring(fixed(0.265), skirtTop), 0.004),
        between(tail, sAtX(-1.725, 0.3), 40),
        [0, 0.5, 1],
      ),
    ]),
    // Closes the bottom between the sills and the floor
    sills: sheet(
      (x, t) => {
        const [, , z] = lifted(lower, 0.012)(x, 0.217);
        return [x, lerp(0.217, 0.375, t), lerp(z, 0.785, t)];
      },
      between(-0.945, 0.945, 12),
      spread(0, 1, 4),
    ),
    liners: merge([liner(FRONT_AXLE), liner(REAR_AXLE)]),
    cowl: sheet(cowl, between(-1.65, -0.35, 60), spread(0, 1, 6)),
    wipers: merge(
      [
        [-1.42, -0.86],
        [-0.98, -0.5],
      ].map(([a = 0, b = 0]) =>
        bar(
          spread(0, 1, 8).map((t) =>
            lifted(upperAcross, 0.012)(lerp(a, b, t), lerp(0.02, 0.07, t)),
          ),
          0.0055,
        ),
      ),
    ),
    seams: merge([
      trim(
        lower,
        between(1.6, 1.86, 10).map((s) => [s, lerp(0.65, 0.76, (s - 1.6) / 0.26)]),
        0.004,
      ),
      trim(
        lower,
        between(-1.9, -1.63, 10).map((s) => [s, lerp(0.7, 0.585, (s + 1.9) / 0.27)]),
        0.004,
      ),
    ]),
    fuelDoor: trim(
      lower,
      [
        [-1.23, 0.8],
        [-1.23, 0.93],
        [-1.37, 0.94],
        [-1.37, 0.81],
        [-1.23, 0.8],
      ],
      0.004,
    ),
    jambs: merge([
      sheet(lifted(ring(fixed(0.27), fixed(0.37)), -0.03), between(-0.9, DOOR_FRONT, 20), [0, 1]),
      sheet(
        (s, t) => lerp3(lifted(lower, -0.03)(s, 0.37), lifted(lower, -0.16)(s, 0.36), t),
        between(-0.9, DOOR_FRONT, 20),
        [0, 1],
      ),
      sheet(lifted(ring(fixed(0.38), topY), -0.062), between(-0.13, 0.0, 4), spread(0, 1, 8)),
    ]),
    // Dark strips behind the gaps between the windows
    pillars: merge(
      [0.335, 0.745].map((q) =>
        sheet(
          lifted(window(fixed(0), fixed(1)), -0.022),
          between(q, q + 0.055, 4),
          spread(0, 1, 8),
        ),
      ),
    ),
    beltline: belt(0.778, 0.938),

    hood: {
      skin: sheet(hoodTop, hoodAs, between(0, 1, 30)),
      lining: lining(hoodTop, hoodAs, between(0, 1, 16), 0.022),
    },

    frontDoor: {
      ...doorPanel(PILLAR + GAP, DOOR_FRONT - GAP, fixed(0.315)),
      sill: sheet(shelf, between(0.03, 0.357, 12), [0, 1]),
      belt: belt(0.03, 0.357),
      frame: sheet(window(fixed(GLASS_TOP), fixed(0.95)), between(0.032, 0.355), [0, 0.5, 1]),
      black: sheet(window(fixed(0), fixed(GLASS_TOP)), [FRONT_GLASS[1], 0.355], rows),
      glass: sheet(
        window(fixed(0.02), fixed(GLASS_TOP)),
        between(...FRONT_GLASS),
        spread(0, 1, 12),
      ),
      handle: handle(0.09),
      recess: recess(0.09),
    },
    rearDoor: {
      ...doorPanel(DOOR_REAR + GAP, PILLAR - GAP, rearDoorLow),
      sill: sheet(shelf, between(0.359, 0.776, 12), [0, 1]),
      belt: belt(0.359, 0.776),
      frame: sheet(window(fixed(GLASS_TOP), fixed(0.95)), between(0.359, 0.774), [0, 0.5, 1]),
      black: merge([
        sheet(window(fixed(0), fixed(GLASS_TOP)), [0.359, REAR_GLASS[0]], rows),
        sheet(window(fixed(0), fixed(GLASS_TOP)), [REAR_GLASS[1], 0.774], rows),
      ]),
      glass: sheet(window(fixed(0.02), fixed(GLASS_TOP)), between(...REAR_GLASS), spread(0, 1, 12)),
      handle: handle(-0.9),
      recess: recess(-0.9),
    },
    quarterBlack: sheet(window(fixed(0), quarterTop), between(0.778, 0.795, 2), rows),
    quarterGlass: sheet(
      window(fixed(0.02), quarterTop),
      between(0.795, 0.938, 20),
      spread(0, 1, 12),
    ),
    windshield: sheet(upperAcross, between(-1.7, -0.3, 60), spread(0, 1, 20)),

    gate: {
      badge: lifted(back, 0.004)(0, 0.965),
      skin: merge([
        sheet(gateSurface, gateColumns, rows),
        sheet(gateFrame(0, 0.08), between(GATE_Q + 0.003, 4 - GATE_Q - 0.003, 40), [0, 1]),
        sheet(gateFrame(0.86, 1), between(GATE_Q + 0.003, 4 - GATE_Q - 0.003, 40), [0, 1]),
        sheet(gateFrame(0, 1), between(GATE_Q + 0.003, GATE_Q + 0.08, 4), spread(0, 1, 12)),
        sheet(gateFrame(0, 1), between(3.92 - GATE_Q, 3.997 - GATE_Q, 4), spread(0, 1, 12)),
        sheet(across(spoiler, 2), between(GATE_Q - 0.12, 4.12 - GATE_Q, 70), spread(0, 1, 8)),
        sheet(across(shelf, 2), between(GATE_Q + 0.003, 4 - GATE_Q - 0.003, 50), [0, 1]),
      ]),
      lining: merge([lining(gateSurface, gateColumns, spread(0, 1, 8), 0.05), spoilerBase()]),
      glass: sheet(
        gateFrame(0.08, 0.86),
        between(GATE_Q + 0.08, 3.92 - GATE_Q, 40),
        spread(0, 1, 12),
      ),
      recess: plate(back, 0.0025, [-0.29, 0.29], [0.695, 0.872]),
      plate: plate(back, 0.007, [-0.152, 0.152], [0.708, 0.858]),
      strip: bar(
        between(-0.3, 0.3, 12).map((z) => lifted(back, 0.008)(z, 0.885)),
        0.007,
      ),
    },

    grille: {
      badge: lifted(front, 0.012)(0, 0.743),
      mesh: merge([mesh(0.68, 0.806), mesh(0.394, 0.525)]),
      slats: merge([slats(0.68, 0.808, 4), slats(0.394, 0.525, 4)]),
      frame: bar(grilleFrame(), 0.0075, true, 220),
    },
    intake: plate(front, 0.0065, [-0.42, 0.42], [0.27, 0.335]),
    fog: {
      recess: sheet(
        (s, t) => lifted(lower, 0.003)(s, lerp(0.425, 0.555 - 0.05 * ((s - 1.93) / 0.2), t)),
        between(1.93, 2.11, 10),
        spread(0, 1, 6),
      ),
      frame: bar(
        (
          [
            [2.11, 0.42],
            [2.0, 0.418],
            [1.935, 0.425],
            [1.925, 0.45],
            [1.922, 0.53],
            [1.93, 0.555],
            [2.0, 0.548],
            [2.09, 0.525],
          ] as const
        ).map(([s, y]) => lifted(lower, 0.007)(s, y)),
        0.0055,
      ),
      lamp: lifted(lower, 0.004)(2.045, 0.475),
    },
    headlight: {
      housing: sheet(
        lifted(headlight(), 0.0025),
        between(HEADLIGHT.tip, HEADLIGHT.end, 40),
        spread(0, 1, 6),
      ),
      strip: sheet(lifted(headlight(0.72, 0.95), 0.004), between(1.7, 2.15, 30), [0, 1]),
      turn: sheet(lifted(headlight(0.12, 0.7), 0.004), between(1.7, 1.79, 8), [0, 1]),
      glass: sheet(
        lifted(headlight(), 0.015),
        between(HEADLIGHT.tip, HEADLIGHT.end, 40),
        spread(0, 1, 6),
      ),
      lamps: ([1.87, 2.03] as const).map((s) =>
        lifted(lower, 0.001)(s, lerp(headlightBottom(s), headlightTop(s), 0.4)),
      ),
    },
    tailLamp: {
      quarter: sheet(lifted(tailLamp(), 0.012), between(GATE_S + GAP, -1.665, 24), spread(0, 1, 6)),
      gate: sheet(
        lifted(tailLamp(0.42, 1), 0.012),
        between(LAMP_IN, GATE_S - GAP, 14),
        spread(0, 1, 6),
      ),
      reverse: sheet(
        lifted(tailLamp(0, 0.4), 0.012),
        between(LAMP_IN, GATE_S - GAP, 14),
        spread(0, 1, 4),
      ),
      reflector: sheet(lifted(back, 0.003), between(0.56, 0.66, 6), [0.47, 0.505]),
      high: bar(
        between(1.8, 2.2, 10).map((q) => {
          const [x, y, z] = across(spoiler, 2)(q, 1);
          return [x - 0.003, y - 0.012, z] as const;
        }),
        0.006,
      ),
    },
  };
}

const upperAcross: Surface = (q, v) => {
  if (q >= -1) return upper(q, v);
  const [x, y, z] = upper(-2 - q, v);
  return [x, y, -z];
};

const lerp3 = (a: Vec3, b: Vec3, t: number): Vec3 => [
  lerp(a[0], b[0], t),
  lerp(a[1], b[1], t),
  lerp(a[2], b[2], t),
];

/** Chrome strip under the windows. */
const belt = (from: number, to: number) =>
  trim(
    upperAcross,
    between(from, to, 24).map((q) => [q, 0.01]),
    0.011,
    0.004,
  );

const HANDLE_Y = 0.905;
function handle(x: number) {
  const out = (dx: number, by: number) => lifted(lower, by)(x + dx, HANDLE_Y);
  return bar(
    [out(-0.095, 0.004), out(-0.08, 0.022), out(0, 0.028), out(0.08, 0.022), out(0.095, 0.004)],
    0.0125,
  );
}
/** Hollow behind the handle for your fingers. */
const recess = (x: number) =>
  sheet(
    (a, r) =>
      lifted(lower, 0.0012)(x + 0.055 * r * Math.cos(a), HANDLE_Y + 0.036 * r * Math.sin(a)),
    spread(0, 2 * Math.PI, 28),
    [0, 1],
  );
