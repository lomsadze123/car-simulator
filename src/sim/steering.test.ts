import { describe, expect, it } from 'vitest';
import { STEERING, VEHICLE } from './params';
import { snapshot } from './readings';
import type { Sim } from './state';
import { turningCircle, wheelAngles } from './steering';
import { advance, speedKmh } from './step';
import { drive, inDrive, peak, running } from './testing';

const degrees = (radians: number) => (radians * 180) / Math.PI;

function turned(sim: Sim, steer: number, seconds = 3): Sim {
  sim.controls.steer = steer;
  advance(sim, seconds);
  return sim;
}
/** Holds a speed with the accelerator while time passes. */
function hold(sim: Sim, kmh: number, seconds: number): Sim {
  sim.controls.brake = 0;
  for (let i = 0; i < seconds * 20; i++) {
    sim.controls.throttle = Math.min(1, Math.max(0, 0.25 + (kmh - speedKmh(sim)) * 0.08));
    advance(sim, 0.05);
  }
  return sim;
}

describe('front wheels', () => {
  it('reach the angles of the service manual at full lock', () => {
    const right = wheelAngles(1);
    expect(degrees(right.right)).toBeCloseTo(38.83, 0);
    expect(degrees(right.left)).toBeCloseTo(32.33, 0);
    const left = wheelAngles(-1);
    expect(left.left).toBeCloseTo(-right.right, 9);
    expect(left.right).toBeCloseTo(-right.left, 9);
  });

  it('point straight ahead in the middle, and the inner one always turns more', () => {
    expect(wheelAngles(0)).toEqual({ left: 0, right: 0 });
    for (const rack of [0.1, 0.4, 0.8]) {
      expect(wheelAngles(rack).right).toBeGreaterThan(wheelAngles(rack).left);
    }
  });

  it('need time to follow the hands', () => {
    const sim = running();
    turned(sim, 1, 0.2);
    expect(sim.steering.hand).toBeGreaterThan(0.02);
    expect(sim.steering.hand).toBeLessThan(0.5);
    advance(sim, 3);
    expect(sim.steering.hand).toBe(1);
  });

  it('drive the smallest circle that the maker gives, within half a metre', () => {
    expect(Math.abs(turningCircle(1)! - 10.6)).toBeLessThan(0.5);
    expect(turningCircle(0)).toBeNull();
  });
});

describe('turning', () => {
  it('needs speed, and goes to the side you steer to', () => {
    const standing = turned(running(), 0.5);
    expect(standing.steering.yaw).toBeCloseTo(0, 6);
    const right = hold(turned(inDrive(), 0.2), 30, 12);
    expect(right.steering.yaw).toBeGreaterThan(0.05);
    const left = hold(turned(inDrive(), -0.2), 30, 12);
    expect(left.steering.yaw).toBeCloseTo(-right.steering.yaw, 2);
  });

  it('is limited by the grip of the tires', () => {
    const sim = hold(inDrive(), 90, 25);
    turned(sim, 1, 2);
    expect(sim.steering.sliding).toBe(true);
    expect(Math.abs(sim.steering.lateral)).toBeLessThan(STEERING.sideGrip * 9.81 + 0.1);
  });

  it('does not slide in a normal bend', () => {
    const sim = hold(turned(inDrive(), 0.08), 50, 15);
    expect(sim.steering.sliding).toBe(false);
  });
});

describe('power steering', () => {
  it('stays within the force that the service manual allows, standing still', () => {
    const sim = running();
    expect(peak(turned(sim, 0.9, 0), 3, (s) => s.steering.effort)).toBeLessThanOrEqual(27);
  });

  it('is heavy without the motor, most of all while standing', () => {
    const dead = turned(running({ faults: ['eps-dead'] }), 0.9);
    expect(dead.steering.effort).toBeGreaterThan(100);
    expect(snapshot(dead).warnings).toContain('steering');
    const moving = turned(hold(inDrive({ faults: ['eps-dead'] }), 40, 10), 0.1);
    expect(moving.steering.effort).toBeLessThan(dead.steering.effort / 2);
  });

  it('does not help while the engine is off', () => {
    const sim = running();
    sim.controls.ignition = false;
    sim.engine.running = false;
    expect(turned(sim, 0.9).steering.effort).toBeGreaterThan(100);
    expect(snapshot(sim).warnings).not.toContain('steering');
  });

  it('helps less at speed, so that the car feels calm', () => {
    const parked = turned(running(), 0.3).steering.assist;
    const fast = hold(inDrive(), 90, 25).steering.assist;
    expect(fast).toBeLessThan(parked - 0.2);
  });
});

describe('worn parts', () => {
  it('a loose tie rod end leaves the steering wheel without effect at first', () => {
    const loose = turned(running({ faults: ['tie-rod-worn'] }), 0.03, 1);
    expect(loose.steering.rack).toBeCloseTo(0, 6);
    expect(turned(running(), 0.03, 1).steering.rack).toBeCloseTo(0.03, 6);
  });

  it('a loose tie rod end lets the car wander on a straight road', () => {
    const wander = (faults: Parameters<typeof inDrive>[0]) => {
      const sim = hold(inDrive(faults), 50, 12);
      return peak(sim, 6, (s) => Math.abs(s.steering.yaw));
    };
    expect(wander({ faults: ['tie-rod-worn'] })).toBeGreaterThan(0.01);
    expect(wander({})).toBeLessThan(1e-6);
  });

  it('low pressure in the left front tire pulls the car to the left and shows a light', () => {
    const sim = hold(inDrive({ faults: ['tire-low'] }), 50, 12);
    expect(sim.steering.yaw).toBeLessThan(-0.005);
    expect(snapshot(sim).warnings).toContain('tire');
  });

  it('a rusted cross member lets the car pull only while braking', () => {
    const sim = hold(inDrive({ faults: ['cross-member-rust'] }), 60, 14);
    expect(Math.abs(sim.steering.yaw)).toBeLessThan(0.001);
    sim.controls.throttle = 0;
    sim.controls.brake = 0.4;
    advance(sim, 1);
    expect(Math.abs(sim.steering.yaw)).toBeGreaterThan(0.02);
    expect(snapshot(sim).warnings).toEqual([]);
  });

  it('an unbalanced wheel shakes the steering wheel most near 100 km/h', () => {
    const shake = (kmh: number) => {
      const sim = hold(inDrive({ faults: ['wheel-unbalanced'] }), kmh, 35);
      return sim.steering.shake;
    };
    const [slow, middle, fast] = [shake(50), shake(100), shake(140)];
    expect(middle).toBeGreaterThan(0.5);
    expect(middle).toBeGreaterThan(4 * slow);
    expect(middle).toBeGreaterThan(1.5 * fast);
    expect(hold(inDrive(), 100, 35).steering.shake).toBeLessThan(0.05);
  });

  it('a worn wheel bearing hums with speed, louder while its side is loaded', () => {
    const sim = hold(inDrive({ faults: ['wheel-bearing'] }), 80, 20);
    const straight = sim.steering.hum;
    expect(straight).toBeGreaterThan(0.3);
    turned(sim, 0.06, 2);
    expect(sim.steering.hum).toBeGreaterThan(straight * 1.2);
    expect(running({ faults: ['wheel-bearing'] }).steering.hum).toBe(0);
  });

  it('a worn axle joint shakes the car while it pulls, not while it rolls', () => {
    const shake = (faults: Parameters<typeof inDrive>[0]) => {
      const sim = inDrive(faults);
      drive(sim, 0.5, 1.5);
      return peak(sim, 1, (s) => s.vehicle.vibration);
    };
    expect(shake({ faults: ['cv-joint-worn'] })).toBeGreaterThan(2 * shake({}));
    const rolling = inDrive({ faults: ['cv-joint-worn'] });
    drive(rolling, 0.5, 4);
    rolling.controls.throttle = 0;
    advance(rolling, 2);
    expect(rolling.vehicle.jointShake).toBeLessThan(0.02);
  });

  it('a worn axle joint clicks only with the wheels turned far', () => {
    const sim = inDrive({ faults: ['cv-joint-worn'] });
    drive(sim, 0.3, 1);
    expect(sim.vehicle.clicking).toBe(false);
    turned(sim, 1, 1.5);
    expect(sim.vehicle.clicking).toBe(true);
  });
});

it('uses the published wheelbase', () => {
  expect(VEHICLE.wheelbase).toBeCloseTo(2.67, 6);
});
