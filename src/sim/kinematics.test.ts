import { describe, expect, it } from 'vitest';
import {
  BELT_LENGTH,
  beltLength,
  camAngle,
  crankPin,
  cylinderPhase,
  firingCylinder,
  FIRING_ORDER,
  FINAL_TEETH,
  mivecShift,
  pistonDrop,
  planetary,
  pulleyRadii,
  statorRpm,
  strokeName,
  VALVE_LIFT,
  valveLift,
} from './kinematics';
import { CVT } from './params';

describe('pistons and camshafts', () => {
  it('move the piston exactly one 86 mm stroke', () => {
    expect(pistonDrop(0)).toBeCloseTo(0, 6);
    expect(pistonDrop(180)).toBeCloseTo(0.086, 6);
    expect(pistonDrop(360)).toBeCloseTo(0, 6);
  });

  it('drop the piston past half way at 90 degrees, because the rod leans', () => {
    expect(pistonDrop(90)).toBeGreaterThan(0.043);
  });

  it('turn the camshafts at half crankshaft speed', () => {
    expect(camAngle(720)).toBe(360);
  });

  it('fire each cylinder once in two turns, in the order 1-3-4-2', () => {
    expect([0, 180, 360, 540].map((angle) => firingCylinder(angle + 10))).toEqual([1, 3, 4, 2]);
    expect(FIRING_ORDER).toEqual([1, 3, 4, 2]);
  });

  it('keep the four cylinders on four different strokes', () => {
    const strokes = [1, 2, 3, 4].map((n) => strokeName(cylinderPhase(n, 30)));
    expect(new Set(strokes)).toEqual(new Set(['power', 'exhaust', 'intake', 'compression']));
    expect(strokes[0]).toBe('power');
  });
});

describe('CVT pulleys', () => {
  it.each([2.631, 2, 1, 0.6, 0.378])('keep the belt length the same at ratio %f', (ratio) => {
    const { primary, secondary } = pulleyRadii(ratio);
    expect(secondary / primary).toBeCloseTo(ratio, 5);
    expect(beltLength(primary, secondary)).toBeCloseTo(BELT_LENGTH, 6);
  });
});

describe('valves', () => {
  it('stay shut while the mixture is squeezed and burned', () => {
    for (const phase of [10, 60, 100, 620, 680, 715]) {
      expect(valveLift('intake', phase)).toBe(0);
      expect(valveLift('exhaust', phase)).toBe(0);
    }
  });

  it('open on their own stroke', () => {
    expect(valveLift('exhaust', 250)).toBeCloseTo(VALVE_LIFT, 6);
    expect(valveLift('intake', 470)).toBeCloseTo(VALVE_LIFT, 6);
  });

  it('are both slightly open for a moment between exhaust and intake', () => {
    expect(valveLift('exhaust', 360)).toBeGreaterThan(0);
    expect(valveLift('intake', 360)).toBeGreaterThan(0);
  });

  it('open earlier on the intake side when MIVEC advances it', () => {
    expect(valveLift('intake', 345)).toBe(0);
    expect(valveLift('intake', 345, 20)).toBeGreaterThan(0);
  });
});

describe('MIVEC', () => {
  it('rests at idle and works at medium load', () => {
    expect(mivecShift(700, 0.2).intake).toBe(0);
    expect(mivecShift(2500, 0.6).intake).toBeGreaterThan(10);
  });
});

describe('crank pins', () => {
  it('move cylinders 1 and 4 together, opposite to 2 and 3', () => {
    expect(crankPin(1, 0).y).toBeCloseTo(0.043, 6);
    expect(crankPin(4, 70)).toEqual(crankPin(1, 70));
    expect(crankPin(2, 0).y).toBeCloseTo(-0.043, 6);
    expect(crankPin(3, 70)).toEqual(crankPin(2, 70));
  });

  it('agree with where the piston is', () => {
    expect(crankPin(3, 180).y).toBeCloseTo(0.043, 6);
    expect(cylinderPhase(3, 180)).toBe(0);
  });
});

describe('forward and reverse gears', () => {
  it('turn as one block when the forward clutch joins sun and carrier', () => {
    expect(planetary(1000, 1000)).toEqual({ ring: 1000, inner: 1000, outer: 1000 });
  });

  it('hold the ring still in reverse', () => {
    const reverse = -CVT.lowRatio / CVT.reverseRatio;
    expect(Math.abs(planetary(1000, 1000 * reverse).ring)).toBeLessThan(5);
  });

  it('spin the two gears of a pair against each other', () => {
    const { inner, outer } = planetary(1000, 0);
    expect(inner).toBeCloseTo(-outer, 6);
    expect(inner).toBeLessThan(0);
  });
});

describe('final drive', () => {
  it('has the tooth counts that give the final ratio', () => {
    const { output, idlerIn, idlerOut, ring } = FINAL_TEETH;
    expect((idlerIn / output) * (ring / idlerOut)).toBeCloseTo(CVT.finalDrive, 2);
  });
});

describe('stator', () => {
  it('stands still while the converter multiplies torque, and turns along near the end', () => {
    expect(statorRpm(800, 0)).toBe(0);
    expect(statorRpm(2000, 1000)).toBe(0);
    expect(statorRpm(2000, 2000)).toBe(2000);
  });
});
