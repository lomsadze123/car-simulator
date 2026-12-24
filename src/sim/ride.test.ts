import { describe, expect, it } from 'vitest';
import { RIDE } from './params';
import { bodyHeight, bumpsAround, roadHeight, WHEELS } from './ride';
import type { Sim } from './state';
import { advance, step } from './step';
import { drive, inDrive, peak, running } from './testing';

const flat = (sim: Sim) => {
  const { heave, pitch, roll } = sim.ride;
  return Math.max(Math.abs(heave), Math.abs(pitch), Math.abs(roll));
};
const travel = (sim: Sim, i: number) => sim.ride.travel[i] ?? NaN;

/** Drives over the first bump and measures how long the front keeps moving. */
function settling(sim: Sim): number {
  sim.controls.selector = 'N';
  sim.ride.distance = 0;
  sim.vehicle.wheel = 25 / 3.6 / 0.345;
  sim.controls.bumpy = true;
  sim.controls.brake = 0;
  let last = 0;
  // Until the next bump
  for (let time = 0; time < 6 && sim.ride.distance < 26; time += 1 / 200) {
    step(sim);
    if (Math.abs(sim.ride.heave) > 0.004) last = time;
  }
  return last;
}

describe('springs and shock absorbers', () => {
  it('keep the parked car level and still', () => {
    const sim = running();
    advance(sim, 5);
    expect(flat(sim)).toBeLessThan(1e-3);
  });

  it('let the nose dive while braking and rise while pulling away', () => {
    const sim = inDrive();
    expect(peak(sim, 0.1, (s) => s.ride.pitch)).toBeLessThan(0.002);
    sim.controls.brake = 0;
    sim.controls.throttle = 0.8;
    expect(peak(sim, 2, (s) => s.ride.pitch)).toBeGreaterThan(0.004);
    drive(sim, 0.6, 5);
    sim.controls.throttle = 0;
    sim.controls.brake = 0.6;
    expect(peak(sim, 1.5, (s) => -s.ride.pitch)).toBeGreaterThan(0.01);
  });

  it('let the car lean to the outside of a bend', () => {
    const sim = inDrive();
    drive(sim, 0.4, 6);
    sim.controls.steer = 0.15;
    advance(sim, 3);
    expect(sim.steering.lateral).toBeGreaterThan(1);
    expect(sim.ride.roll).toBeLessThan(-0.005);
    // Springs on the outside are pressed together
    expect(travel(sim, 0)).toBeGreaterThan(travel(sim, 1));
  });

  it('calm down soon after a bump, and keep bouncing with worn shock absorbers', () => {
    const good = settling(running());
    const worn = settling(running({ faults: ['shocks-worn'] }));
    expect(good).toBeLessThan(2.2);
    expect(worn).toBeGreaterThan(good + 0.7);
  });

  it('stay calm in numbers, whatever happens', () => {
    const sim = inDrive({ faults: ['shocks-worn', 'stabilizer-link', 'tire-low'] });
    sim.controls.bumpy = true;
    drive(sim, 1, 30);
    for (const steer of [-1, 1]) {
      sim.controls.steer = steer;
      const most = peak(sim, 3, (s) => Math.max(flat(s), ...s.ride.travel.map(Math.abs)));
      expect(most).toBeLessThan(0.3);
    }
  });
});

describe('road', () => {
  it('has bumps on both sides, then only left, then only right', () => {
    const highest = (side: 1 | -1, from: number) => {
      let max = 0;
      for (let s = from; s < from + 22; s += 0.05) max = Math.max(max, roadHeight(s, side));
      return max;
    };
    expect([highest(-1, 0), highest(1, 0)].every((h) => h > 0.03)).toBe(true);
    expect([highest(-1, 22) > 0.03, highest(1, 22)]).toEqual([true, 0]);
    expect([highest(-1, 44), highest(1, 44) > 0.03]).toEqual([0, true]);
  });

  it('is flat unless you ask for bumps', () => {
    const sim = inDrive();
    drive(sim, 0.4, 8);
    advance(sim, 4);
    expect(peak(sim, 6, (s) => Math.abs(travel(s, 0) - travel(s, 1)))).toBeLessThan(1e-3);
  });

  it('reaches the seat', () => {
    const shake = (bumpy: boolean) => {
      const sim = inDrive();
      sim.controls.bumpy = bumpy;
      drive(sim, 0.22, 8);
      return peak(sim, 8, (s) => s.vehicle.vibration);
    };
    expect(shake(true)).toBeGreaterThan(3 * shake(false));
  });
});

describe('stabilizer bar', () => {
  const lean = (sim: Sim) => {
    drive(sim, 0.4, 6);
    sim.controls.steer = 0.15;
    advance(sim, 3);
    return -sim.ride.roll / sim.steering.lateral;
  };

  it('holds the car more level in a bend than without it', () => {
    expect(lean(inDrive({ faults: ['stabilizer-link'] }))).toBeGreaterThan(1.15 * lean(inDrive()));
  });

  it('with a worn link rattles over bumps on one side, and is silent on a flat road', () => {
    const rattle = (bumpy: boolean, faults: Parameters<typeof inDrive>[0]) => {
      const sim = inDrive(faults);
      sim.controls.bumpy = bumpy;
      drive(sim, 0.22, 10);
      return peak(sim, 9, (s) => s.ride.rattle);
    };
    expect(rattle(true, { faults: ['stabilizer-link'] })).toBeGreaterThan(0.3);
    expect(rattle(false, { faults: ['stabilizer-link'] })).toBeLessThan(0.05);
    expect(rattle(true, {})).toBe(0);
  });
});

it('gives the height of the body above every wheel', () => {
  const pose = { heave: 0.01, pitch: 0.02, roll: 0.03 };
  const [fl, fr, rl] = WHEELS.map(({ x, z }) => bodyHeight(pose, x, z));
  // Nose up, leaning to the right
  expect(fl!).toBeGreaterThan(rl!);
  expect(fl!).toBeGreaterThan(fr!);
});

describe('bumpsAround', () => {
  it('lists the bumps where the wheels meet them', () => {
    const seen = new Set<string>();
    for (let at = 0; at < 70; at += 0.5) {
      for (const { ahead, left, right } of bumpsAround(at, 12)) {
        expect(Math.abs(ahead)).toBeLessThanOrEqual(12);
        const top = RIDE.bump.high;
        expect(roadHeight(at + ahead, -1)).toBeCloseTo(left ? top : 0, 6);
        expect(roadHeight(at + ahead, 1)).toBeCloseTo(right ? top : 0, 6);
        seen.add(`${left} ${right}`);
      }
    }
    expect(seen).toEqual(new Set(['true true', 'true false', 'false true']));
  });
});
