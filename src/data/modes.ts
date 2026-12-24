import { getPart, type PartId } from './parts';
import type { SystemId } from './systems';
import type { Vec3 } from './views';

export type Mode = 'solid' | 'xray' | 'explode' | 'cut';

/** The cutaway removes everything in front of this line, which runs through the cylinders. */
export const CUT_X = 1.52;

/** Shown whole in the cutaway: the moving parts it is meant to reveal. */
const KEPT_WHOLE: readonly PartId[] = [
  'pistons',
  'crankshaft',
  'camshafts',
  'valves',
  'timing-chain',
  'ignition-coils',
  'planetary',
  'cvt-pulleys',
  'differential',
  'drive-shafts',
  'battery',
];

/** Also cut, but on purpose: the cutaway is the only way to look inside. */
const CUT_OPEN: readonly PartId[] = ['torque-converter'];

/** Whole in the cutaway, but still behind other parts there. */
const COVERED_IN_CUT: readonly PartId[] = ['planetary', 'differential'];

export function isCutAway(id: PartId): boolean {
  const { system } = getPart(id);
  return system !== 'chassis' && system !== 'cabin' && !KEPT_WHOLE.includes(id);
}

const AROUND_THE_ENGINE: readonly SystemId[] = ['body', 'chassis', 'cabin'];

/** Behind the dashboard. They stay with the cabin, whatever happens to the engine. */
const BEHIND_DASH: readonly PartId[] = ['climate-box', 'blower', 'cabin-filter', 'cabin-fuses'];

/** In the exploded view, everything that is not machinery steps back. */
export const isFaint = (id: PartId, mode: Mode) =>
  mode === 'explode' &&
  (AROUND_THE_ENGINE.includes(getPart(id).system) || BEHIND_DASH.includes(id));

/** Bolted low between body and engine, or behind the grille: out of sight even with the hood open. */
const BEHIND_BODY: readonly PartId[] = ['engine-mounts', 'radiator'];

const ROTATING: Vec3 = [0.42, -0.06, 0];

/** How far each part moves out in the exploded view, m. The block stays where it is. */
const EXPLODE: Partial<Record<PartId, Vec3>> = {
  crankshaft: ROTATING,
  pistons: ROTATING,
  'cylinder-head': [0, 0.2, 0],
  valves: [0, 0.34, 0],
  camshafts: [0, 0.46, 0],
  'ignition-coils': [0, 0.74, 0],
  'oil-pan': [0, -0.2, 0],
  'timing-chain': [0, 0, 0.14],
  'timing-cover': [0, 0, 0.3],
  'drive-belt': [0, 0, 0.46],
  'engine-mounts': [0, 0.3, 0.12],

  alternator: [0.12, 0, 0.62],
  'water-pump': [0, 0.12, 0.38],
  thermostat: [-0.04, 0.2, -0.06],
  radiator: [0.95, 0, 0],
  'cooling-fan': [0.75, 0, 0],
  starter: [0.22, -0.12, -0.14],
  battery: [-0.1, 0.42, -0.3],

  'intake-manifold': [0.24, 0.28, 0],
  'fuel-injectors': [0.12, 0.4, 0],
  'throttle-body': [0.24, 0.28, -0.12],
  'air-cleaner': [0.12, 0.4, -0.3],

  'exhaust-manifold': [-0.24, 0.1, 0],
  catalyst: [-0.36, 0, 0],
  'o2-upstream': [-0.5, 0.12, 0],
  'o2-downstream': [-0.52, 0, 0],

  // In line with the crankshaft, in the order the power flows.
  'torque-converter': [ROTATING[0], ROTATING[1], -0.1],
  planetary: [ROTATING[0], ROTATING[1], -0.24],
  'cvt-pulleys': [ROTATING[0], ROTATING[1], -0.36],
  'valve-body': [ROTATING[0], -0.2, -0.36],
  differential: [0.1, -0.02, -0.36],
  'cvt-case': [-0.05, 0.12, -0.2],
  'ac-compressor': [0.3, -0.06, 0.62],
  condenser: [1.2, 0, 0],
  'ac-lines': [0.1, 0.1, 0.72],
  'main-cables': [0.1, 0.5, -0.3],
  'engine-fuses': [0, 0.62, -0.1],
  'engine-computer': [0, 0.42, -0.6],

  'cvt-hoses': [0.2, 0.2, -0.1],
  'range-switch': [-0.1, 0.3, -0.5],
};

const STAY: Vec3 = [0, 0, 0];
export const explodeOffset = (id: PartId): Vec3 => EXPLODE[id] ?? STAY;

/**
 * Picking a part from the list must make it visible. Keep the current mode if it already shows
 * the part. Otherwise use X-ray for covered parts and solid for the rest.
 */
export function modeForPart(id: PartId, current: Mode): Mode {
  const { layer, view } = getPart(id);
  if (layer === 'shell') return 'solid';
  if (current === 'explode' && !isFaint(id, 'explode')) return 'explode';
  if (CUT_OPEN.includes(id)) return 'cut';
  if (BEHIND_DASH.includes(id) || BEHIND_BODY.includes(id)) return 'xray';
  if (view === 'cabin') return current === 'xray' ? 'xray' : 'solid';
  if (current === 'cut' && !isCutAway(id) && !COVERED_IN_CUT.includes(id)) return 'cut';
  if (layer === 'inside') return 'xray';
  return current === 'xray' ? 'xray' : 'solid';
}

/** Parts that stand between the camera and another part of the same system. */
const IN_THE_WAY: Partial<Record<PartId, readonly PartId[]>> = {
  planetary: ['torque-converter'],
};

const BRAKES: readonly PartId[] = ['front-brakes', 'rear-brakes'];
/**
 * Around the wheels, so much sits close together that showing the whole system would hide the
 * part. These stay clear next to it, and nothing else.
 */
const COMPANY: Partial<Record<PartId, readonly PartId[]>> = {
  'front-brakes': BRAKES,
  'rear-brakes': BRAKES,
  'brake-lines': BRAKES,
  'wheel-hubs': [],
  'front-suspension': ['wheel-hubs', 'cross-member'],
  'rear-suspension': ['wheel-hubs'],
  'stabilizer-bars': ['wheel-hubs', 'front-suspension', 'rear-suspension'],
  'cross-member': ['front-suspension'],
  'steering-rack': ['wheel-hubs', 'steering-column'],
  'steering-column': ['steering-rack'],
  'main-cables': ['battery', 'starter', 'alternator', 'engine-fuses'],
  'fuel-pump': [],
};

/** Parts of different systems that are one mechanism. */
const JOINED: readonly (readonly PartId[])[] = [
  ['rear-brakes', 'parking-brake'],
  ['steering-column', 'steering-wheel'],
];

/**
 * Moving parts of one system explain each other, so they stay clear while one of them is
 * selected. Everything else steps back.
 */
export function staysClear(id: PartId, selected: PartId): boolean {
  const part = getPart(id);
  const other = getPart(selected);
  const together =
    part.layer === 'inside' && other.layer === 'inside' && part.system === other.system;
  const company = COMPANY[selected];
  const joined = JOINED.some((pair) => pair.includes(id) && pair.includes(selected));
  if (joined || id === selected) return true;
  if (company) return company.includes(id);
  return together && !IN_THE_WAY[selected]?.includes(id);
}
