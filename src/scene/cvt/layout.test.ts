import { describe, expect, it } from 'vitest';
import { CVT } from '../../sim/params';
import { PULLEY_DISTANCE, pulleyRadii } from '../../sim/kinematics';
import {
  BELT_TOP,
  BELT_WIDTH,
  DIFF,
  grooveWidth,
  IDLER,
  meshAngle,
  PRIMARY,
  pulleyPose,
  SECONDARY,
  SHAFT_RADIUS,
  SHEAVE_RADIUS,
  STAGE,
} from './layout';

const RATIOS = [CVT.lowRatio, 2, 1.5, 1, 0.7, 0.5, CVT.highRatio];
const distance = (a: { x: number; y: number }, b: { x: number; y: number }) =>
  Math.hypot(a.x - b.x, a.y - b.y);

describe('pulleys', () => {
  it('stand as far apart as the simulation says, without touching', () => {
    expect(distance(PRIMARY, SECONDARY)).toBeCloseTo(PULLEY_DISTANCE, 6);
    expect(2 * SHEAVE_RADIUS).toBeLessThan(PULLEY_DISTANCE);
  });

  it.each(RATIOS)('hold the belt between both faces at ratio %s', (ratio) => {
    const pose = pulleyPose(ratio);
    const radii = pulleyRadii(ratio);
    for (const side of ['primary', 'secondary'] as const) {
      expect(pose[side].radius).toBeCloseTo(radii[side], 9);
      expect(grooveWidth(pose[side], radii[side])).toBeCloseTo(BELT_WIDTH, 9);
      expect(grooveWidth(pose[side], SHAFT_RADIUS), 'faces must not touch').toBeGreaterThan(0);
      expect(radii[side] + BELT_TOP, 'belt stays on the pulley').toBeLessThan(SHEAVE_RADIUS);
      expect(radii[side], 'belt stays off the shaft').toBeGreaterThan(SHAFT_RADIUS);
    }
  });

  it.each(RATIOS)('keep the belt almost straight at ratio %s', (ratio) => {
    const { primary, secondary } = pulleyPose(ratio);
    expect(Math.abs(primary.beltZ - secondary.beltZ)).toBeLessThan(0.002);
  });

  it('close the engine side and open the wheel side as the car speeds up', () => {
    const low = pulleyPose(CVT.lowRatio);
    const high = pulleyPose(CVT.highRatio);
    expect(grooveWidth(high.primary, 0.05)).toBeLessThan(grooveWidth(low.primary, 0.05));
    expect(grooveWidth(high.secondary, 0.05)).toBeGreaterThan(grooveWidth(low.secondary, 0.05));
  });
});

describe('final drive gears', () => {
  it('touch their partners', () => {
    expect(distance(SECONDARY, IDLER)).toBeCloseTo(STAGE.output + STAGE.idlerIn, 6);
    expect(distance(IDLER, DIFF)).toBeCloseTo(STAGE.idlerOut + STAGE.ring, 6);
  });
});

describe('meshAngle', () => {
  /** 0 when a tooth points in this direction, 0.5 when a gap does. */
  const toothAt = (direction: number, angle: number, teeth: number) => {
    const t = ((direction - angle) * teeth) / (2 * Math.PI);
    return Math.abs(t - Math.round(t));
  };

  it('puts a tooth of one gear in a gap of the other', () => {
    for (const direction of [0, 0.7, 2.5, -1.9]) {
      const a = 0.31;
      const b = meshAngle({ teeth: 25, angle: a }, 54, direction);
      const offsetA = toothAt(direction, a, 25);
      const offsetB = toothAt(direction + Math.PI, b, 54);
      expect(offsetA + offsetB).toBeCloseTo(0.5, 6);
    }
  });
});
