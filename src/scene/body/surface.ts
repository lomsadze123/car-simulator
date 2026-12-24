import type { Vec3 } from '../../data/views';
import { FRONT_AXLE, REAR_AXLE, WHEEL_RADIUS } from '../chassis/layout';

/**
 * The outside of the car as three smooth surfaces, right half, in car coordinates (metres):
 * - `lower`: a ring around the car from the sills to the bottom of the windows
 * - `upper`: a ring from there to the edge of the roof
 * - `cap` and `roof`: the hood side and the roof, as a height above every point (x, z)
 * Length, width, height and wheelbase are published. The curves follow photos of this model.
 */

type Knots = readonly (readonly [at: number, value: number])[];

/** Smooth line through some points. It never overshoots between them. */
export function curve(knots: Knots): (at: number) => number {
  const n = knots.length;
  const x = knots.map(([at]) => at);
  const y = knots.map(([, value]) => value);
  const get = (list: number[], i: number) => list[i] as number;
  const slope = Array.from(
    { length: n - 1 },
    (_, i) => (get(y, i + 1) - get(y, i)) / (get(x, i + 1) - get(x, i)),
  );
  const tangent = Array.from({ length: n }, (_, i) => {
    if (i === 0) return get(slope, 0);
    if (i === n - 1) return get(slope, n - 2);
    const [a, b] = [get(slope, i - 1), get(slope, i)];
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  });
  return (at) => {
    if (at <= get(x, 0)) return get(y, 0);
    if (at >= get(x, n - 1)) return get(y, n - 1);
    let i = 0;
    while (at > get(x, i + 1)) i++;
    const h = get(x, i + 1) - get(x, i);
    const t = (at - get(x, i)) / h;
    const [t2, t3] = [t * t, t * t * t];
    return (
      get(y, i) * (2 * t3 - 3 * t2 + 1) +
      get(tangent, i) * h * (t3 - 2 * t2 + t) +
      get(y, i + 1) * (3 * t2 - 2 * t3) +
      get(tangent, i + 1) * h * (t3 - t2)
    );
  };
}

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const HALF_PI = Math.PI / 2;

/**
 * Rounded corner seen from above. `turn` 0 is the side of the car, 1 is the centre line, and
 * beyond 1 it continues on the other side. A higher `sharp` gives a tighter corner.
 */
function corner(turn: number, reach: number, width: number, sharp: number) {
  const [sin, cos] = [Math.sin(turn * HALF_PI), Math.cos(turn * HALF_PI)];
  const r = (Math.abs(sin) ** sharp + Math.abs(cos) ** sharp) ** (-1 / sharp);
  return { along: reach * r * sin, across: width * r * cos, sin, cos };
}

// --- Lower ring ---------------------------------------------------------------------------

const NOSE = curve([
  [0.2, 2.03],
  [0.28, 2.12],
  [0.4, 2.2],
  [0.5, 2.235],
  [0.62, 2.226],
  [0.76, 2.205],
  [0.87, 2.16],
  [0.96, 2.07],
]);
const TAIL = curve([
  [0.2, -1.93],
  [0.3, -2.0],
  [0.42, -2.05],
  [0.54, -2.06],
  [0.65, -2.045],
  [0.72, -2.015],
  [0.85, -1.997],
  [1, -1.968],
  [1.1, -1.935],
]);
/** Height of the sharp line along the side. It climbs towards the back. */
const CREASE = curve([
  [-2, 0.93],
  [-1.2, 0.905],
  [0, 0.85],
  [1, 0.79],
  [1.6, 0.76],
]);

/** Height of that line at some `s`. Around the corners it stays level. */
export const creaseY = (s: number) => CREASE(Math.min(FRONT_CORNER, Math.max(REAR_CORNER, s)));

/** Between these the side runs straight, and `s` is simply x. Beyond them it turns the corner. */
const FRONT_CORNER = 1.55;
const REAR_CORNER = -1.42;
const CORNER_SPAN = 0.95;
export const LOWER_S = { tail: REAR_CORNER - CORNER_SPAN, nose: FRONT_CORNER + CORNER_SPAN };

function sideWidth(x: number, y: number): number {
  const above = y - CREASE(x);
  let z = 0.868;
  // Leaning in above the line and hollow right below it: that makes the line look sharp.
  if (above > 0) z -= 0.15 * above + 0.2 * above ** 2;
  else z -= 0.022 * Math.sin(Math.PI * Math.min(1, -above / 0.44) ** 0.7);
  return z - 1.2 * Math.max(0, 0.3 - y) ** 2;
}

/** The metal swells a little around each wheel. */
function flare(x: number, y: number): number {
  const axle = x > 0 ? FRONT_AXLE : REAR_AXLE;
  const r = Math.hypot(x - axle, y - WHEEL_RADIUS);
  return 0.017 * Math.exp(-(((r - 0.4) / 0.06) ** 2));
}

/** Point on the lower ring. `s` runs from the middle of the tail to the middle of the nose. */
export function lower(s: number, y: number): Vec3 {
  const front = s > FRONT_CORNER;
  if (!front && s >= REAR_CORNER) return [s, y, sideWidth(s, y) + flare(s, y)];
  const start = front ? FRONT_CORNER : REAR_CORNER;
  const turn = Math.abs(s - start) / CORNER_SPAN;
  const reach = Math.abs((front ? NOSE(y) : TAIL(y)) - start);
  const { along, across, cos } = corner(turn, reach, sideWidth(start, y), front ? 2.4 : 2.7);
  const x = start + (front ? along : -along);
  return [x, y, across + flare(x, y) * cos];
}

/** Finds the `s` where some measure of the ring reaches a value, by halving the range. */
function search(from: number, to: number, isPast: (s: number) => boolean): number {
  let [low, high] = [from, to];
  for (let i = 0; i < 40; i++) {
    const middle = (low + high) / 2;
    if (isPast(middle)) high = middle;
    else low = middle;
  }
  return (low + high) / 2;
}

/** `s` of a point given by its x. */
export function sAtX(x: number, y: number): number {
  if (x >= REAR_CORNER && x <= FRONT_CORNER) return x;
  return x > 0
    ? search(FRONT_CORNER, LOWER_S.nose, (s) => lower(s, y)[0] > x)
    : search(LOWER_S.tail, REAR_CORNER, (s) => lower(s, y)[0] > x);
}

/** `s` on the front or the back of the car, given by the distance z from the centre line. */
export function sAtZ(end: 'front' | 'back', z: number, y: number): number {
  const side = Math.abs(z);
  if (end === 'front') {
    const s = search(FRONT_CORNER, LOWER_S.nose, (t) => lower(t, y)[2] < side);
    return z < 0 ? 2 * LOWER_S.nose - s : s;
  }
  const s = search(LOWER_S.tail, REAR_CORNER, (t) => lower(t, y)[2] > side);
  return z < 0 ? 2 * LOWER_S.tail - s : s;
}

export const ARCH_RADIUS = 0.388;

/** Height of the wheel opening above some x. Zero where there is none. */
export function archY(x: number, radius = ARCH_RADIUS): number {
  const away = x - (x > 0 ? FRONT_AXLE : REAR_AXLE);
  return Math.abs(away) >= radius ? 0 : WHEEL_RADIUS + Math.sqrt(radius ** 2 - away ** 2);
}

const TOP = curve([
  [-2, 1.078],
  [-1.5, 1.078],
  [-1, 1.066],
  [0, 1.035],
  [0.9, 1.008],
  [1.25, 1.0],
  [1.6, 0.973],
  [1.9, 0.93],
  [2.08, 0.888],
  [2.16, 0.87],
]);

/** Upper edge of the lower ring: bottom of the windows, then the top of the fender. */
export function topEdge(s: number): Vec3 {
  let y = 0.95;
  for (let i = 0; i < 12; i++) y = TOP(lower(s, y)[0]);
  return lower(s, y);
}

// --- Upper ring ---------------------------------------------------------------------------

interface Outline {
  front: number;
  frontReach: number;
  back: number;
  backReach: number;
  width: number;
  sharp: number;
}
const BASE: Outline = {
  front: 0.8,
  frontReach: 0.47,
  back: -1.62,
  backReach: 0.31,
  width: 0.832,
  sharp: 2.7,
};
const ROOF_EDGE: Outline = {
  front: 0.24,
  frontReach: 0.18,
  back: -1.5,
  backReach: 0.22,
  width: 0.63,
  sharp: 3.2,
};

function around(outline: Outline, q: number) {
  if (q >= 0 && q <= 1) {
    return { x: lerp(outline.front, outline.back, q), z: outline.width, sin: 0, cos: 1 };
  }
  const front = q < 0;
  const reach = front ? outline.frontReach : outline.backReach;
  const { along, across, sin, cos } = corner(
    front ? -q : q - 1,
    reach,
    outline.width,
    outline.sharp,
  );
  return {
    x: front ? outline.front + along : outline.back - along,
    z: across,
    sin: front ? sin : -sin,
    cos,
  };
}

const ROOF_SIDE = curve([
  [-1.72, 1.497],
  [-1.3, 1.532],
  [-0.6, 1.562],
  [0, 1.56],
  [0.3, 1.541],
  [0.42, 1.53],
]);

/** From here on the bottom of the windows follows the ring below it around the rear corner. */
const FOLLOW_Q = (BASE.front - REAR_CORNER) / (BASE.front - BASE.back);
/** `s` of the panel right below the windows, for the rear corner. */
export const baseS = (q: number) => REAR_CORNER - (CORNER_SPAN * (q - FOLLOW_Q)) / (2 - FOLLOW_Q);
/** The other way round. */
export const qAtS = (s: number) => FOLLOW_Q + ((REAR_CORNER - s) / CORNER_SPAN) * (2 - FOLLOW_Q);
const INSET = BASE.width / topEdge(REAR_CORNER)[2];

/** Where the windows start. In front it climbs to the bottom of the windshield. */
export function windowBase(q: number): Vec3 {
  if (q > FOLLOW_Q) {
    const [x, y, z] = topEdge(baseS(q));
    return [x + 0.006 * Math.min(1, 4 * (q - FOLLOW_Q)), y, z * INSET];
  }
  const { x, z, sin } = around(BASE, q);
  const y = q < 0 ? TOP(BASE.front) + 0.045 * sin ** 2 : TOP(x);
  return [x, y, z];
}

export function roofEdge(q: number): Vec3 {
  const { x, z } = around(ROOF_EDGE, q);
  return [x, ROOF_SIDE(x), z];
}

/**
 * Point on the upper ring. `q` runs from the middle of the windshield (-1) along the side (0 to 1)
 * to the middle of the rear window (2). `v` runs from the bottom of the windows to the roof.
 */
export function upper(q: number, v: number): Vec3 {
  const low = windowBase(q);
  const high = roofEdge(q);
  const { sin, cos } = around(BASE, q);
  const bulge = 0.018 * Math.sin(Math.PI * Math.min(1, Math.max(0, v)));
  return [
    lerp(low[0], high[0], v) + bulge * sin,
    lerp(low[1], high[1], v),
    lerp(low[2], high[2], v) + bulge * cos,
  ];
}

// --- Hood side and roof -------------------------------------------------------------------

/** Width and height of an edge at some x, looked up from points along it. */
function edgeAt(points: readonly Vec3[]) {
  const sorted = [...points].sort((a, b) => a[0] - b[0]);
  return (x: number) => {
    let i = sorted.findIndex((p) => p[0] >= x);
    if (i === -1) i = sorted.length - 1;
    const right = sorted[i] as Vec3;
    const left = sorted[Math.max(0, i - 1)] as Vec3;
    const span = right[0] - left[0];
    const t = span > 0 ? Math.min(1, Math.max(0, (x - left[0]) / span)) : 0;
    return { width: lerp(left[2], right[2], t), height: lerp(left[1], right[1], t) };
  };
}

const samples = (from: number, to: number, count: number) =>
  Array.from({ length: count + 1 }, (_, i) => lerp(from, to, i / count));

const fenderEdge = edgeAt(samples(0.6, LOWER_S.nose, 500).map(topEdge));
const HOOD_MIDDLE = curve([
  [0.9, 1.095],
  [1.27, 1.072],
  [1.6, 1.04],
  [1.9, 0.986],
  [2.06, 0.93],
  [2.16, 0.871],
]);

/** Height of the hood and the fender tops. */
export function cap(x: number, z: number): number {
  const { width, height } = fenderEdge(x);
  const side = Math.min(1, Math.abs(z) / Math.max(width, 1e-6));
  const middle = Math.max(height, HOOD_MIDDLE(x));
  // Two soft ridges run from the windshield to the ends of the grille.
  const ridge = lerp(0.6, 0.36, (x - 1.2) / 0.9);
  const fade = Math.min(1, Math.max(0, (2.1 - x) / 0.3)) * Math.max(0, 1 - side ** 8);
  const lift = 0.008 * fade * Math.exp(-(((Math.abs(z) - ridge) / 0.045) ** 2));
  return middle - (middle - height) * side ** 3 + lift;
}

const roofSide = edgeAt(samples(-1, 2, 600).map(roofEdge));
const ROOF_MIDDLE = curve([
  [-1.72, 1.497],
  [-1.3, 1.577],
  [-0.5, 1.6305],
  [0, 1.62],
  [0.3, 1.565],
  [0.42, 1.53],
]);

export function roof(x: number, z: number): number {
  const { width, height } = roofSide(x);
  const side = Math.min(1, Math.abs(z) / Math.max(width, 1e-6));
  const middle = Math.max(height, ROOF_MIDDLE(x));
  return middle - (middle - height) * side ** 2.6;
}
