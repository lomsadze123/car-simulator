import { describe, expect, it } from 'vitest';
import { SPECS } from '../../data/specs';
import { cylinderPhase, mivecShift, pistonDrop, valveLift } from '../../sim/kinematics';
import {
  CAM_SPROCKET,
  CRANK,
  CRANK_SPROCKET,
  cylinderZ,
  DECK_Y,
  pistonCrownY,
  valveSeat,
  VALVE_TILT,
} from './layout';

describe('cylinders', () => {
  it('leave metal between neighbouring bores', () => {
    const gap = Math.abs(cylinderZ(1) - cylinderZ(2)) - SPECS.bore.value / 1000;
    expect(gap).toBeGreaterThan(0.005);
  });

  it('count from the timing chain end', () => {
    expect(cylinderZ(1)).toBeGreaterThan(cylinderZ(4));
  });

  it('bring the piston to the top of the block, not beyond', () => {
    expect(pistonCrownY(1, 0)).toBeCloseTo(DECK_Y, 6);
    expect(pistonCrownY(1, 180)).toBeCloseTo(DECK_Y - pistonDrop(180), 6);
    expect(pistonCrownY(1, 180)).toBeGreaterThan(CRANK.y + 0.06);
  });
});

describe('valves and pistons', () => {
  it('never touch, whatever MIVEC does', () => {
    for (const shift of [mivecShift(700, 0.2), mivecShift(2500, 0.6), mivecShift(6000, 1)]) {
      for (let angle = 0; angle < 720; angle += 2) {
        for (const kind of ['intake', 'exhaust'] as const) {
          const size = SPECS[kind === 'intake' ? 'intakeValve' : 'exhaustValve'].value / 2000;
          const lift = valveLift(kind, cylinderPhase(2, angle), shift[kind]);
          const lowest =
            valveSeat(kind).y - lift * Math.cos(VALVE_TILT) - size * Math.sin(VALVE_TILT);
          expect(lowest, `${kind} at ${angle}`).toBeGreaterThan(pistonCrownY(2, angle));
        }
      }
    }
  });
});

describe('timing chain', () => {
  it('turns the camshafts at half speed, because their sprockets are twice as big', () => {
    expect(CAM_SPROCKET / CRANK_SPROCKET).toBe(2);
  });
});
