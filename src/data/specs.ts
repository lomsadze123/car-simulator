import type { SourceId } from './sources';

/**
 * How far a value can be trusted:
 * - bulletin: printed in a Mitsubishi service document
 * - published: stated by the press kit or a spec site
 * - approximate: a reasonable value that still needs confirming for this car
 */
export type Confidence = 'bulletin' | 'published' | 'approximate';

export interface Spec {
  label: string;
  value: number | string;
  unit?: string;
  confidence: Confidence;
  source: SourceId;
}

export const SPECS = {
  power: {
    label: 'Power',
    value: '148 hp at 6,000 rpm',
    confidence: 'published',
    source: 'pressKit',
  },
  torque: {
    label: 'Torque',
    value: '145 lb-ft at 4,200 rpm',
    confidence: 'published',
    source: 'trueDelta',
  },
  displacement: {
    label: 'Displacement',
    value: 1998,
    unit: 'cc',
    confidence: 'published',
    source: 'engineSpecs',
  },
  bore: {
    label: 'Bore',
    value: 86,
    unit: 'mm',
    confidence: 'published',
    source: 'motorReviewer',
  },
  stroke: {
    label: 'Stroke',
    value: 86,
    unit: 'mm',
    confidence: 'published',
    source: 'motorReviewer',
  },
  intakeValve: {
    label: 'Intake valve',
    value: 35,
    unit: 'mm',
    confidence: 'published',
    source: 'engineSpecs',
  },
  exhaustValve: {
    label: 'Exhaust valve',
    value: 29,
    unit: 'mm',
    confidence: 'published',
    source: 'engineSpecs',
  },
  transmission: {
    label: 'Transmission',
    value: 'CVT-8 (F1CJC)',
    confidence: 'bulletin',
    source: 'shudderBulletin',
  },
  cvtFluid: {
    label: 'CVT fluid',
    value: 'CVTF-J4, 6.9 L with a new transmission',
    confidence: 'bulletin',
    source: 'shudderCampaign',
  },
  cvtRatios: {
    label: 'CVT ratios',
    value: '2.63 to 0.38, reverse 1.96',
    confidence: 'approximate',
    source: 'gearListings',
  },
  finalDrive: {
    label: 'Final drive',
    value: '6.386 to 1 (54/25 × 68/23 teeth)',
    confidence: 'approximate',
    source: 'gearListings',
  },
  wheelbase: {
    label: 'Wheelbase',
    value: 2670,
    unit: 'mm',
    confidence: 'published',
    source: 'iSeeCars',
  },
  length: {
    label: 'Length',
    value: 4295,
    unit: 'mm',
    confidence: 'published',
    source: 'iSeeCars',
  },
  width: {
    label: 'Width',
    value: 1770,
    unit: 'mm',
    confidence: 'published',
    source: 'iSeeCars',
  },
  height: {
    label: 'Height',
    value: 1631,
    unit: 'mm',
    confidence: 'published',
    source: 'iSeeCars',
  },
  track: {
    label: 'Track, front and rear',
    value: 1524,
    unit: 'mm',
    confidence: 'published',
    source: 'iSeeCars',
  },
} as const satisfies Record<string, Spec>;

export type SpecId = keyof typeof SPECS;

/** Shown when no part is selected. */
export const CAR_SUMMARY: readonly SpecId[] = [
  'power',
  'torque',
  'displacement',
  'transmission',
  'length',
  'width',
  'height',
  'wheelbase',
];

export function formatSpec(spec: Spec): string {
  const value = typeof spec.value === 'number' ? spec.value.toLocaleString('en-US') : spec.value;
  return spec.unit ? `${value} ${spec.unit}` : value;
}
