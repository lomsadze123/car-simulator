import type { Stroke } from '../sim/kinematics';

/** Same names and colours in the 3D cylinders and in the panel. */
export const STROKES: Record<Stroke, { name: string; text: string; color: string }> = {
  intake: { name: 'Intake', text: 'pulls air and fuel in', color: '#3f9fd0' },
  compression: { name: 'Compression', text: 'squeezes the mixture', color: '#7a6bc2' },
  power: { name: 'Power', text: 'burning gas pushes down', color: '#ee6a1f' },
  exhaust: { name: 'Exhaust', text: 'pushes burned gas out', color: '#8b8580' },
};

/** A power stroke in which nothing burns. */
export const NO_POWER = { name: 'Power', text: 'but nothing burns', color: STROKES.intake.color };
