import { describe, expect, it } from 'vitest';
import { setIgnition, setSelector } from './controls';
import { BRAKES } from './params';
import { phaseOf, snapshot, warningsOf } from './readings';
import { createSim, type Sim } from './state';
import { advance, speedKmh, step } from './step';
import { drive, inDrive, running } from './testing';

/** A healthy warm car at about this speed, foot off both pedals. */
function rolling(kmh: number, options?: Parameters<typeof running>[0]): Sim {
  const sim = inDrive(options);
  sim.controls.brake = 0;
  sim.controls.throttle = 0.6;
  for (let i = 0; i < 60 * 200 && speedKmh(sim) < kmh; i++) step(sim);
  sim.controls.throttle = 0;
  return sim;
}

/** Metres until the car stands. */
function stop(sim: Sim, brake: number): number {
  sim.controls.throttle = 0;
  sim.controls.brake = brake;
  let metres = 0;
  for (let i = 0; i < 60 * 200 && speedKmh(sim) > 0.5; i++) {
    step(sim);
    metres += speedKmh(sim) / 3.6 / 200;
  }
  return metres;
}

/** Out of gear, held by nothing but what the test sets. */
function inNeutral(slope: number): Sim {
  const sim = running();
  sim.controls.brake = 0.6;
  setSelector(sim, 'N');
  sim.controls.slope = slope;
  advance(sim, 1);
  return sim;
}

describe('stopping', () => {
  it('takes about 40 metres from 100 km/h with a full pedal, like a real car', () => {
    const metres = stop(rolling(100), 1);
    expect(metres).toBeGreaterThan(38);
    expect(metres).toBeLessThan(52);
  });

  it('gets shorter with more pedal, until the tires cannot hold more', () => {
    const [soft, firm] = [stop(rolling(60), 0.2), stop(rolling(60), 0.5)];
    expect(firm).toBeLessThan(soft * 0.6);
    const [limit, full] = [stop(rolling(60), 0.85), stop(rolling(60), 1)];
    expect(Math.abs(limit - full)).toBeLessThan(2);
  });

  it('lets ABS work only in a hard stop', () => {
    const sim = rolling(80);
    sim.controls.brake = 0.4;
    advance(sim, 0.5);
    expect(sim.brakes.abs).toBe(false);
    sim.controls.brake = 1;
    advance(sim, 0.5);
    expect(sim.brakes.abs).toBe(true);
    advance(sim, 8);
    expect(sim.brakes.abs).toBe(false);
  });
});

describe('brake heat', () => {
  it('comes from the speed that is lost, and more of it goes to the front', () => {
    const sim = rolling(100);
    const before = sim.brakes.front;
    stop(sim, 0.6);
    const front = sim.brakes.front - before;
    expect(front).toBeGreaterThan(40);
    expect(front).toBeLessThan(110);
    expect(sim.brakes.rearLeft - 20).toBeLessThan(front);
    expect(sim.brakes.rearLeft).toBeCloseTo(sim.brakes.rearRight, 5);
  });

  it('leaves again, sooner in moving air', () => {
    const cooled = (kmh: number) => {
      const sim = kmh > 0 ? rolling(kmh) : inDrive();
      sim.brakes.front = 300;
      if (kmh > 0) drive(sim, 0.2, 60);
      else advance(sim, 60);
      return 300 - sim.brakes.front;
    };
    expect(cooled(0)).toBeGreaterThan(5);
    expect(cooled(60)).toBeGreaterThan(2 * cooled(0));
  });

  it('makes very hot pads grip less', () => {
    const [cool, hot] = [rolling(60), rolling(60)];
    hot.brakes.front = 600;
    expect(stop(hot, 0.4)).toBeGreaterThan(1.2 * stop(cool, 0.4));
  });
});

describe('vacuum booster', () => {
  it('keeps enough help for two or three presses after the engine is off', () => {
    const sim = running();
    setIgnition(sim, false);
    advance(sim, 5);
    const pressures = Array.from({ length: 5 }, () => {
      sim.controls.brake = 0;
      advance(sim, 0.5);
      sim.controls.brake = 0.8;
      advance(sim, 0.5);
      return sim.brakes.pressure;
    });
    expect(pressures[1]).toBeGreaterThan(0.9 * pressures[0]!);
    expect(pressures[4]).toBeLessThan(0.5 * pressures[0]!);
  });

  it('fills up again while the engine runs', () => {
    const sim = running();
    sim.brakes.vacuum = 0;
    advance(sim, 4);
    expect(sim.brakes.vacuum).toBeGreaterThan(0.9);
  });
});

describe('parking brake and slopes', () => {
  it('a slope moves a car that nothing holds, up or down', () => {
    for (const [slope, way] of [
      [8, -1],
      [-8, 1],
    ] as const) {
      const sim = inNeutral(slope);
      expect(speedKmh(sim)).toBe(0);
      sim.controls.brake = 0;
      advance(sim, 3);
      expect(Math.sign(speedKmh(sim)), `${slope}%`).toBe(way);
      expect(Math.abs(speedKmh(sim))).toBeGreaterThan(4);
    }
  });

  it('holds the car on the steepest slope here, without P and without the pedal', () => {
    const sim = inNeutral(BRAKES.steepest);
    sim.controls.parkingBrake = true;
    advance(sim, 1);
    sim.controls.brake = 0;
    advance(sim, 10);
    expect(speedKmh(sim)).toBe(0);
  });

  it('P holds it too', () => {
    const sim = createSim();
    sim.controls.slope = BRAKES.steepest;
    advance(sim, 5);
    expect(speedKmh(sim)).toBe(0);
  });

  it('turns on the red lamp, but only with ignition', () => {
    const sim = running();
    sim.controls.parkingBrake = true;
    expect(warningsOf(sim)).toEqual(['brake']);
    setIgnition(sim, false);
    expect(warningsOf(sim)).toEqual([]);
  });

  it('heats only the rear when you forget it', () => {
    const sim = inDrive();
    sim.controls.parkingBrake = true;
    drive(sim, 0.6, 30);
    expect(sim.brakes.rearLeft).toBeGreaterThan(sim.brakes.front + 50);
  });
});

describe('phase of a car that rolls by itself', () => {
  it('does not claim that the wheels turn the engine in N', () => {
    const sim = inNeutral(-8);
    sim.controls.brake = 0;
    advance(sim, 4);
    expect(phaseOf(sim)).toBe('rolling');
    setIgnition(sim, false);
    sim.engine.running = false;
    expect(phaseOf(sim)).toBe('rolling');
  });
});

describe('snapshot', () => {
  it('copies the brakes, so the screen never changes the car', () => {
    const sim = createSim();
    const live = snapshot(sim);
    expect(live.brakes).not.toBe(sim.brakes);
    expect(live.brakes).toMatchObject({ front: 20, fluid: 1 });
  });
});
