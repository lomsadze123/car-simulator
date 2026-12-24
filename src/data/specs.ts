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
  frontDisc: {
    label: 'Front disc',
    value: '294 mm, with air gaps inside',
    confidence: 'approximate',
    source: 'brakeListings',
  },
  rearDisc: {
    label: 'Rear disc',
    value: '302 mm, solid, 10 mm thick new, 9 mm at least',
    confidence: 'approximate',
    source: 'brakeListings',
  },
  brakeFluid: {
    label: 'Brake fluid',
    value: 'DOT 4',
    confidence: 'bulletin',
    source: 'caliperBulletin',
  },
  brakeFluidBoils: {
    label: 'DOT 4 boils at',
    value: '230 °C or more when new, 155 °C or more with water in it',
    confidence: 'published',
    source: 'fluidStandard',
  },
  refrigerant: {
    label: 'Refrigerant',
    value: 'R-134a. The label under the hood says how much',
    confidence: 'approximate',
    source: 'estimate',
  },
  compressor: {
    label: 'Compressor',
    value: 'MSC90CAS, 110 mm pulley with 6 grooves, 90 ml of PAG 100 oil',
    confidence: 'approximate',
    source: 'compressorListing',
  },
  fuelPressure: {
    label: 'Fuel pressure',
    value: 'about 3.2 bar here',
    confidence: 'approximate',
    source: 'estimate',
  },
  fusePump: {
    label: 'Fuel pump',
    value: 'fuse 23, 15 A',
    confidence: 'published',
    source: 'fuseTable',
  },
  fuseCompressor: {
    label: 'A/C compressor',
    value: 'fuse 7, 10 A',
    confidence: 'published',
    source: 'fuseTable',
  },
  fuseFans: {
    label: 'Radiator fan and condenser fan',
    value: 'fuse 29, 40 A, and fuse 28, 30 A',
    confidence: 'published',
    source: 'fuseTable',
  },
  fuseLowBeam: {
    label: 'Low beam, halogen',
    value: 'fuse 18 left and fuse 19 right, 10 A',
    confidence: 'published',
    source: 'fuseTable',
  },
  fuseBlower: {
    label: 'Cabin fan',
    value: 'fuse 1, 30 A',
    confidence: 'published',
    source: 'fuseTable',
  },
  fuseLamps: {
    label: 'Cabin lamps',
    value: 'fuse 9, 15 A',
    confidence: 'published',
    source: 'fuseTable',
  },
  fuseSocket: {
    label: 'Power socket',
    value: 'fuse 19, 15 A',
    confidence: 'published',
    source: 'fuseTable',
  },
  steeringAngle: {
    label: 'Front wheels turn',
    value: 'inner wheel 38°50′, outer wheel 32°20′ at full lock',
    confidence: 'bulletin',
    source: 'steeringBulletin',
  },
  steeringForce: {
    label: 'Force to turn it, parked',
    value: '27 N or less, engine on',
    confidence: 'bulletin',
    source: 'steeringBulletin',
  },
  steeringPlay: {
    label: 'Free play at the rim',
    value: '16.5 mm or less with the engine on, 30 mm with it off',
    confidence: 'bulletin',
    source: 'steeringBulletin',
  },
  turningCircle: {
    label: 'Turning circle',
    value: '34.8 ft (10.6 m)',
    confidence: 'published',
    source: 'edmunds',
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
