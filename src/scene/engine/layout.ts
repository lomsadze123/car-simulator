import { SPECS } from '../../data/specs';
import {
  CRANK_RADIUS,
  crankPin,
  cylinderPhase,
  pistonDrop,
  ROD_LENGTH,
} from '../../sim/kinematics';
import type { Circle } from './loop';

/**
 * Where everything in the engine sits, in car coordinates (metres). Bore and stroke are
 * published. The other sizes are estimates that make the parts fit together.
 */
export const CYLINDERS = [1, 2, 3, 4] as const;
export const BORE_RADIUS = SPECS.bore.value / 2000;
export const CRANK = { x: 1.52, y: 0.42 } as const;

const BORE_SPACING = 0.096;
const MIDDLE_Z = 0.21;
/** Cylinder 1 is next to the timing chain, on the car's right. */
export const cylinderZ = (cylinder: number) => MIDDLE_Z + (2.5 - cylinder) * BORE_SPACING;

/** Block: from the flywheel end to the chain end. */
export const BLOCK_Z = { from: 0.005, to: 0.415 } as const;

/** Distance from the wrist pin up to the piston crown. */
export const CROWN_HEIGHT = 0.03;
export const DECK_Y = CRANK.y + CRANK_RADIUS + ROD_LENGTH + CROWN_HEIGHT;

export const pistonCrownY = (cylinder: number, crankDegrees: number) =>
  DECK_Y - pistonDrop(cylinderPhase(cylinder, crankDegrees));

/** Position of one connecting rod: crank pin, wrist pin and lean. */
export function rodPose(cylinder: number, crankDegrees: number) {
  const pin = crankPin(cylinder, crankDegrees);
  const wristY = pistonCrownY(cylinder, crankDegrees) - CROWN_HEIGHT;
  return { x: CRANK.x + pin.x, y: CRANK.y + pin.y, lean: Math.asin(pin.x / ROD_LENGTH), wristY };
}

/** Valves lean away from each other. Intake is at the front of the car. */
export const VALVE_TILT = (17 * Math.PI) / 180;
export const VALVE_LENGTH = 0.098;
export const CAM_BASE = 0.016;
export const VALVE_Z = 0.0188;

const side = (kind: 'intake' | 'exhaust') => (kind === 'intake' ? 1 : -1);

export const valveSeat = (kind: 'intake' | 'exhaust') => ({
  x: CRANK.x + side(kind) * 0.0195,
  y: DECK_Y + 0.012,
});

/** The camshaft sits exactly above its valves, touching them when shut. */
export const camAxis = (kind: 'intake' | 'exhaust') => {
  const seat = valveSeat(kind);
  const reach = VALVE_LENGTH + CAM_BASE;
  return {
    x: seat.x + side(kind) * Math.sin(VALVE_TILT) * reach,
    y: seat.y + Math.cos(VALVE_TILT) * reach,
  };
};

export const HEAD_TOP_Y = DECK_Y + 0.09;

export const CRANK_SPROCKET = 0.024;
export const CAM_SPROCKET = 0.048;
export const CHAIN_Z = 0.434;
export const CHAIN_WHEELS: readonly Circle[] = [
  { ...CRANK, r: CRANK_SPROCKET },
  { ...camAxis('intake'), r: CAM_SPROCKET },
  { ...camAxis('exhaust'), r: CAM_SPROCKET },
];

export const BELT_Z = 0.505;
export const BELT_WHEELS = {
  crank: { ...CRANK, r: 0.07 },
  compressor: { x: 1.72, y: 0.4, r: 0.055 },
  alternator: { x: 1.755, y: 0.565, r: 0.03 },
  pump: { x: 1.62, y: 0.615, r: 0.055 },
} as const satisfies Record<string, Circle>;
