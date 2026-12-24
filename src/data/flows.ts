import type { FlowId } from '../sim/flows';
import type { PartId } from './parts';

export interface Flow {
  id: FlowId;
  name: string;
  color: string;
  /** Parts it runs through. Drawn see-through. */
  carriers: readonly PartId[];
  /** Parts that act on it. They stay clear. */
  actors: readonly PartId[];
}

/** Light and dark colours on purpose: the workshop behind them is middle grey. */
export const FLOWS: readonly Flow[] = [
  {
    id: 'air',
    name: 'Air',
    color: '#f2faff',
    carriers: ['air-cleaner', 'throttle-body', 'intake-manifold', 'cylinder-head'],
    actors: ['valves', 'pistons'],
  },
  {
    id: 'fuel',
    name: 'Fuel',
    color: '#c8f060',
    carriers: ['fuel-tank', 'intake-manifold', 'cylinder-head'],
    actors: ['fuel-pump', 'fuel-injectors', 'valves'],
  },
  {
    id: 'exhaust',
    name: 'Exhaust',
    color: '#2a221d',
    carriers: ['exhaust-manifold', 'catalyst', 'exhaust-pipe', 'cylinder-head'],
    actors: ['valves', 'o2-upstream', 'o2-downstream'],
  },
  {
    id: 'coolant',
    name: 'Coolant',
    color: '#0a55c0',
    carriers: ['radiator', 'engine-block', 'cylinder-head', 'cvt-hoses'],
    actors: ['water-pump', 'thermostat', 'cooling-fan'],
  },
  {
    id: 'oil',
    name: 'Oil',
    color: '#8c4a00',
    carriers: ['engine-block', 'cylinder-head', 'oil-pan', 'cvt-case', 'cvt-pulleys', 'cvt-hoses'],
    actors: ['crankshaft', 'camshafts', 'valve-body'],
  },
  {
    id: 'power',
    name: 'Power',
    color: '#b0128a',
    carriers: ['engine-block', 'cvt-case', 'wheels'],
    actors: [
      'pistons',
      'crankshaft',
      'torque-converter',
      'planetary',
      'cvt-pulleys',
      'differential',
      'drive-shafts',
    ],
  },
  {
    id: 'brake',
    name: 'Brake fluid',
    color: '#00c9ae',
    carriers: ['brake-booster'],
    actors: ['brake-lines', 'front-brakes', 'rear-brakes', 'pedals'],
  },
  {
    id: 'refrigerant',
    name: 'Refrigerant',
    color: '#8f6bff',
    carriers: ['condenser', 'ac-lines'],
    // The box is drawn cut open, so it need not be see-through.
    actors: ['ac-compressor', 'climate-box'],
  },
  {
    id: 'cabin-air',
    name: 'Cabin air',
    color: '#9fd8ff',
    carriers: ['cabin-filter'],
    actors: ['blower', 'climate-box'],
  },
  {
    id: 'current',
    name: 'Electricity',
    color: '#ff9ad5',
    carriers: ['main-cables', 'engine-fuses', 'cabin-fuses'],
    actors: ['battery', 'alternator', 'starter', 'fuel-pump', 'engine-computer', 'lights'],
  },
];

/** Gas that the catalyst has cleaned. */
export const CLEANED = '#d9d3c8';
/** Hot coolant. Cold coolant has the colour of the flow. */
export const HOT_COOLANT = '#ff6b3d';
/** Refrigerant under high pressure, and behind the expansion valve. */
export const HIGH_PRESSURE = '#4a1fb8';
export const LOW_PRESSURE = '#d3c4ff';

export type FlowRole = 'actor' | 'carrier' | 'other';

const ROLES = new Map(
  FLOWS.map(({ id, carriers, actors }) => [
    id,
    new Map<PartId, FlowRole>([
      ...carriers.map((part) => [part, 'carrier'] as const),
      ...actors.map((part) => [part, 'actor'] as const),
    ]),
  ]),
);

/** What a part has to do with the flows that are shown. */
export function flowRole(part: PartId, flows: readonly FlowId[]): FlowRole {
  const roles = flows.map((flow) => ROLES.get(flow)?.get(part));
  if (roles.includes('actor')) return 'actor';
  return roles.includes('carrier') ? 'carrier' : 'other';
}
