import type { PartId } from './parts';
import type { SourceId } from './sources';

export interface ServiceItem {
  id: string;
  name: string;
  /** Where it is on the car. Missing if the model does not show it. */
  part?: PartId;
  /** Why it matters. */
  why: string;
  /** Something to know before the work is done. */
  note?: string;
  source: SourceId;
  /** Work without an interval, like a repair. It is only written down. */
  once?: true;
}

const define = <const T extends readonly ServiceItem[]>(items: T) => items;

/**
 * Regular work. There are no intervals here on purpose: no Mitsubishi schedule for this car was
 * found, and websites disagree. The owner copies them from the maintenance booklet.
 */
export const SERVICE_ITEMS = define([
  {
    id: 'engine-oil',
    name: 'Engine oil and filter',
    part: 'oil-pan',
    why: 'Old oil gets thick and dirty. The bearings, the timing chain and the valve timing all depend on it.',
    note: 'Check the level between changes, on flat ground with the engine off for a few minutes.',
    source: 'practice',
  },
  {
    id: 'cvt-fluid',
    name: 'CVT fluid',
    part: 'cvt-case',
    why: 'The fluid presses the pulleys together and cools the belt. Worn fluid can cause slip and shudder.',
    note: 'Use only CVTF-J4 (MZ320185). The CVT holds 7.3 quarts (6.9 L) when filled from empty. The CVT computer counts how old the fluid is, and the workshop must reset that counter with the dealer tool.',
    source: 'modelBulletin',
  },
  {
    id: 'coolant',
    name: 'Engine coolant',
    part: 'radiator',
    why: 'It carries heat away and stops rust inside the engine. That protection wears out.',
    note: 'Never open the cap while the engine is hot.',
    source: 'practice',
  },
  {
    id: 'spark-plugs',
    name: 'Spark plugs',
    part: 'ignition-coils',
    why: 'Worn plugs cause misfires, and misfires ruin the catalyst.',
    source: 'practice',
  },
  {
    id: 'air-filter',
    name: 'Engine air filter',
    part: 'air-cleaner',
    why: 'A blocked filter lets the engine breathe less and costs power.',
    source: 'practice',
  },
  {
    id: 'cabin-filter',
    name: 'Cabin air filter',
    part: 'cabin-filter',
    why: 'It cleans the air for the cabin. A blocked one gives weak air flow and foggy windows.',
    source: 'practice',
  },
  {
    id: 'drive-belt',
    name: 'Drive belt check',
    part: 'drive-belt',
    why: 'It turns the alternator, the water pump and the A/C compressor. If it breaks, the engine overheats soon.',
    source: 'practice',
  },
  {
    id: 'brake-check',
    name: 'Brake pads and discs check',
    part: 'front-brakes',
    why: 'Worn pads damage the discs and make the way to stop longer.',
    source: 'practice',
  },
  {
    id: 'brake-fluid',
    name: 'Brake fluid',
    part: 'brake-booster',
    why: 'It takes up water from the air over the years. Then it can boil during hard braking.',
    note: 'Mitsubishi uses DOT 4 here. Never fill in anything else.',
    source: 'practice',
  },
  {
    id: 'tires',
    name: 'Tire rotation',
    part: 'wheels',
    why: 'Front tires wear faster on a front-wheel drive car. Swapping them makes all four last longer.',
    source: 'practice',
  },
  {
    id: 'battery',
    name: 'Battery test',
    part: 'battery',
    why: 'A weak battery fails on the first cold morning, and low voltage can store false codes.',
    source: 'practice',
  },
  {
    id: 'repair',
    name: 'Repair or other work',
    why: 'New parts, recalls, software updates. This helps the next workshop.',
    source: 'practice',
    once: true,
  },
]);

export type ServiceId = (typeof SERVICE_ITEMS)[number]['id'];
export const SERVICE_IDS: readonly ServiceId[] = SERVICE_ITEMS.map(({ id }) => id);

export function getServiceItem(id: ServiceId): ServiceItem {
  const found = SERVICE_ITEMS.find((item) => item.id === id);
  if (!found) throw new Error(`Unknown service item: ${id}`);
  return found;
}
