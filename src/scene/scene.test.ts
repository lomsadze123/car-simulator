import { describe, expect, it } from 'vitest';
import { explodeOffset } from '../data/modes';
import { PARTS } from '../data/parts';
import { SPECS } from '../data/specs';
import { boundsOf, framePart } from './bounds';
import { PART_SPACE } from './space';

const HALF_WIDTH = SPECS.width.value / 2000;
const HEIGHT = SPECS.height.value / 1000;

describe('part space', () => {
  it.each(Object.entries(PART_SPACE))('%s sits inside the car', (_, blocks) => {
    const { min, max } = boundsOf(blocks);
    expect(min[0]).toBeGreaterThan(-2.1);
    expect(max[0]).toBeLessThan(2.2);
    expect(min[1]).toBeGreaterThanOrEqual(-0.001);
    expect(max[1]).toBeLessThan(HEIGHT);
    expect(Math.max(-min[2], max[2])).toBeLessThanOrEqual(HALF_WIDTH);
  });

  it('puts the engine on the right and the CVT on the left', () => {
    expect(boundsOf(PART_SPACE['engine-block'] ?? []).min[2]).toBeGreaterThan(-0.02);
    expect(boundsOf(PART_SPACE['cvt-case'] ?? []).max[2]).toBeLessThan(0);
  });
});

describe('framePart', () => {
  it('looks at the fans from in front of the open hood', () => {
    // The hood stands open from the windshield up to about x = 1.6.
    expect(framePart('cooling-fan', 'solid').camera[0]).toBeGreaterThan(1.75);
  });

  it('gives a finite camera for every part', () => {
    for (const { id } of PARTS) {
      const { camera, target } = framePart(id);
      for (const value of [...camera, ...target]) expect(Number.isFinite(value), id).toBe(true);
    }
  });

  it('follows a part to its place in the exploded view', () => {
    const apart = framePart('camshafts', 'explode').target[1] - framePart('camshafts').target[1];
    expect(apart).toBeCloseTo(explodeOffset('camshafts')[1], 6);
  });

  it('looks up at parts that are best seen from underneath', () => {
    const { camera, target } = framePart('oil-pan');
    expect(camera[1]).toBeLessThan(target[1]);
  });

  it.each(['catalyst', 'exhaust-manifold', 'o2-upstream'] as const)(
    'looks at %s from behind, where the engine is not in the way',
    (id) => {
      const { camera, target } = framePart(id);
      expect(camera[0]).toBeLessThan(target[0]);
      expect(camera[1]).toBeGreaterThan(target[1]);
    },
  );

  it('looks at the pulleys from their open side', () => {
    const fromTheLeft = framePart('cvt-pulleys', 'xray');
    expect(fromTheLeft.camera[2]).toBeLessThan(fromTheLeft.target[2] - 0.3);
    expect(fromTheLeft.camera[1]).toBeGreaterThan(fromTheLeft.target[1]);
  });

  it('looks at the CVT hoses from the front left and below, like the recall says', () => {
    const { camera, target } = framePart('cvt-hoses', 'xray');
    expect(camera[0]).toBeGreaterThan(target[0]);
    expect(camera[1]).toBeLessThan(target[1]);
    expect(camera[2]).toBeLessThan(target[2]);
    // The solid wheel would be in the way there.
    const solid = framePart('cvt-hoses', 'solid').camera;
    const [wheel] = PART_SPACE['front-brakes']!;
    expect(solid[2]).toBeGreaterThan(wheel!.min[2] + 0.2);
    expect(solid[1]).toBeLessThan(target[1] - 0.5);
  });

  it.each(['front-brakes', 'rear-brakes'] as const)('goes close to one wheel for %s', (id) => {
    const { camera, target } = framePart(id, 'xray');
    // The driver's side, where the recall fault is shown.
    expect(target[2]).toBeLessThan(-0.6);
    expect(Math.hypot(...camera.map((v, i) => v - target[i]!))).toBeLessThan(1.2);
    // From the inner side: that is where the piston and the parking lever are.
    expect(camera[2]).toBeGreaterThan(target[2] + 0.1);
  });

  it('shows the wheels from the front left, where the wheel faults are drawn', () => {
    const { camera, target } = framePart('wheels');
    expect(camera[0]).toBeGreaterThan(target[0] + 1);
    expect(camera[2]).toBeLessThan(target[2] - 1);
  });

  it('looks straight at the cut face of the torque converter', () => {
    const { camera, target } = framePart('torque-converter', 'cut');
    expect(camera[0] - target[0]).toBeGreaterThan(5 * Math.abs(camera[2] - target[2]));
  });

  it.each([
    'engine-block',
    'timing-cover',
    'drive-belt',
    'water-pump',
    'alternator',
    'cooling-fan',
  ] as const)('looks at %s over the bumper, through the open hood', (id) => {
    const { camera, target } = framePart(id, 'solid');
    const [ahead, up] = [camera[0] - target[0], camera[1] - target[1]];
    expect(up).toBeGreaterThan(2 * ahead);
    expect(camera[1]).toBeGreaterThan(1.1);
    // The other modes hide the bumper, so they keep the usual side.
    expect(framePart(id, 'xray').camera[1]).toBeLessThan(camera[1]);
  });

  it('looks at the tailgate from behind', () => {
    const { camera, target } = framePart('tailgate');
    expect(camera[0]).toBeLessThan(target[0]);
  });

  it('reads the instruments from the driver seat, not from the back', () => {
    const { camera, target } = framePart('instrument-cluster');
    expect(camera[2]).toBeCloseTo(target[2], 1);
    expect(target[0] - camera[0]).toBeLessThan(0.9);
  });

  it('looks at the cross member from below, where the rust is', () => {
    const { camera, target } = framePart('cross-member', 'xray');
    expect(camera[1]).toBeLessThan(target[1] - 0.4);
  });

  it.each([
    'steering-rack',
    'front-suspension',
    'rear-suspension',
    'stabilizer-bars',
    'wheel-hubs',
    'front-brakes',
    'rear-brakes',
  ] as const)('looks at %s from above, where the lower frame is not in the way', (id) => {
    const { camera, target } = framePart(id, 'xray');
    expect(camera[1]).toBeGreaterThan(target[1]);
  });
});
