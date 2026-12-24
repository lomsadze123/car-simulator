import { describe, expect, it } from 'vitest';
import { FAULTS } from '../data/faults';
import { setSelector, startEngine } from './controls';
import { repair, runDemo } from './demo';
import { FAULT_IDS, type FaultId } from './faults';
import { warningsOf } from './readings';
import { createSim, type Sim } from './state';
import { advance, speedKmh, step } from './step';

/** The situation of a demo, with and without its fault. */
function shown(id: FaultId, broken: boolean): Sim {
  const sim = createSim();
  runDemo(sim, FAULTS[id].demo, broken ? id : null);
  return sim;
}

function most(sim: Sim, seconds: number, read: (sim: Sim) => number): number {
  let max = 0;
  for (let i = 0; i < seconds * 200; i++) {
    step(sim);
    max = Math.max(max, read(sim));
  }
  return max;
}

describe('every demo shows its fault, and only when it is broken', () => {
  it.each(['catalyst-worn', 'exhaust-leak', 'rear-o2-bad'] as const)(
    '%s sets P0421 within a minute',
    (id) => {
      const [good, bad] = [shown(id, false), shown(id, true)];
      expect(bad.codes).toEqual([]);
      advance(good, 60);
      advance(bad, 60);
      expect(good.codes).toEqual([]);
      expect(bad.codes).toEqual(['P0421']);
    },
  );

  it('misfire: counts misses and sets a code', () => {
    const [good, bad] = [shown('misfire', false), shown('misfire', true)];
    advance(good, 30);
    advance(bad, 30);
    expect(good.engine.misfires).toBe(0);
    expect(bad.codes).toEqual(['P0302']);
  });

  it.each(['cvt-pressure-slow', 'belt-worn'] as const)('%s: the belt slips', (id) => {
    const slip = (sim: Sim) => most(sim, 12, (s) => Math.abs(s.cvt.slip));
    expect(slip(shown(id, false))).toBeLessThan(15);
    expect(slip(shown(id, true))).toBeGreaterThan(80);
  });

  it('worn mount: more shaking while standing in D', () => {
    const shake = (sim: Sim) => most(sim, 3, (s) => s.vehicle.vibration);
    expect(shake(shown('mount-worn', true))).toBeGreaterThan(2 * shake(shown('mount-worn', false)));
  });

  it('thermostat open: still too cool. Closed: too hot soon', () => {
    expect(shown('thermostat-open', false).heat.coolant).toBeGreaterThan(75);
    const cool = shown('thermostat-open', true).heat.coolant;
    expect(cool).toBeLessThan(65);
    // Too cool, but not absurd: these valves usually stick partly open.
    expect(cool).toBeGreaterThan(40);
    const [good, bad] = [shown('thermostat-closed', false), shown('thermostat-closed', true)];
    advance(good, 120);
    advance(bad, 120);
    expect(good.heat.coolant).toBeLessThan(100);
    expect(bad.heat.coolant).toBeGreaterThan(115);
  });

  it('weak battery: the engine does not start', () => {
    const [good, bad] = [shown('battery-weak', false), shown('battery-weak', true)];
    expect(bad.engine.cranking).toBe(true);
    advance(good, 10);
    advance(bad, 10);
    expect(good.engine.running).toBe(true);
    expect(bad.engine.running).toBe(false);
  });

  it('selector switch: the pull drops for a moment and comes back, without any slip', () => {
    /** How often the pull falls below half of what it was a second earlier. */
    const cuts = (sim: Sim) => {
      let count = 0;
      let low = false;
      advance(sim, 2);
      for (let i = 0; i < 100; i++) {
        advance(sim, 0.1);
        const pull = sim.engine.torque;
        if (!low && pull < 25) count += 1;
        low = pull < 25;
      }
      return count;
    };
    const [good, bad] = [shown('range-switch', false), shown('range-switch', true)];
    expect(cuts(good)).toBe(0);
    expect(cuts(bad)).toBeGreaterThanOrEqual(2);
    expect(Math.abs(bad.cvt.slip)).toBeLessThan(15);
    expect(speedKmh(bad)).toBeGreaterThan(15);
    expect(speedKmh(bad)).toBeLessThan(speedKmh(good) - 3);
  });

  it('leaking CVT hose: first it shakes and slips, then the drive is gone', () => {
    const [good, bad] = [shown('cvt-fluid-low', false), shown('cvt-fluid-low', true)];
    const slips = most(bad, 40, (s) => Math.abs(s.cvt.slip));
    expect(slips).toBeGreaterThan(80);
    expect(bad.codes).toContain('P0776');
    advance(bad, 40);
    expect(bad.cvt.fluid).toBeLessThan(0.3);
    const before = speedKmh(bad);
    advance(bad, 5);
    expect(speedKmh(bad)).toBeLessThan(before);
    expect(bad.engine.running).toBe(true);
    advance(good, 85);
    expect(good.cvt.fluid).toBe(1);
    expect(good.codes).toEqual([]);
  });

  it('converter clutch: shakes at light throttle and sets a code, but the belt holds', () => {
    const [good, bad] = [shown('converter-shudder', false), shown('converter-shudder', true)];
    const until = (sim: Sim) => {
      advance(sim, 12);
      return most(sim, 10, (s) => s.vehicle.vibration);
    };
    expect(until(bad)).toBeGreaterThan(2 * until(good));
    expect(most(bad, 10, (s) => Math.abs(s.cvt.slip))).toBeLessThan(15);
    expect(good.codes).toEqual([]);
    expect(bad.codes).toEqual(['P0741']);
  });

  it('air leak: engine speed goes up and down at idle, and the mixture is lean', () => {
    const swing = (sim: Sim) => {
      advance(sim, 10);
      return most(sim, 10, (s) => s.engine.rpm) + most(sim, 10, (s) => -s.engine.rpm + 5000) - 5000;
    };
    const [good, bad] = [shown('intake-leak', false), shown('intake-leak', true)];
    expect(swing(good)).toBeLessThan(60);
    expect(swing(bad)).toBeGreaterThan(200);
    advance(bad, 40);
    expect(bad.engine.running).toBe(true);
    expect(bad.codes).toEqual(['P0171']);
  });

  it.each(['coolant-low', 'fan-dead'] as const)('%s: overheats within minutes', (id) => {
    const [good, bad] = [shown(id, false), shown(id, true)];
    expect(warningsOf(bad)).toEqual([]);
    advance(good, 150);
    advance(bad, 150);
    expect(good.heat.coolant).toBeLessThan(106);
    expect(warningsOf(bad)).toEqual(['overheating']);
  });

  it('dead fan: driving cools the engine again', () => {
    const sim = shown('fan-dead', true);
    advance(sim, 150);
    const hot = sim.heat.coolant;
    sim.controls.brake = 0.5;
    setSelector(sim, 'D');
    sim.controls.brake = 0;
    sim.controls.throttle = 0.25;
    advance(sim, 150);
    expect(sim.heat.coolant).toBeLessThan(hot - 8);
  });

  it('alternator: the battery light comes on, and later the engine dies', () => {
    const [good, bad] = [shown('alternator-weak', false), shown('alternator-weak', true)];
    expect(warningsOf(good)).toEqual([]);
    expect(warningsOf(bad)).toEqual(['battery']);
    expect(bad.engine.running).toBe(true);
    advance(good, 180);
    advance(bad, 180);
    expect(good.engine.running).toBe(true);
    expect(bad.engine).toMatchObject({ running: false, stalled: true });
    // Still rolling: a spring in the pulley keeps hold of the belt without oil pressure.
    expect(speedKmh(bad)).toBeGreaterThan(10);
    expect(Math.abs(bad.cvt.slip)).toBeLessThan(15);
    expect(bad.codes).toEqual([]);
  });

  it('worn starter: does not turn the cold engine, although the battery stays strong', () => {
    const [good, bad] = [shown('starter-worn', false), shown('starter-worn', true)];
    advance(bad, 2);
    expect(bad.engine.rpm).toBeLessThan(20);
    expect(bad.engine.volts).toBeGreaterThan(11);
    advance(good, 10);
    advance(bad, 10);
    expect(good.engine.running).toBe(true);
    expect(bad.engine.running).toBe(false);
  });

  it('low oil: the oil light stays on with the engine running', () => {
    const [good, bad] = [shown('oil-low', false), shown('oil-low', true)];
    expect(good.engine.running && bad.engine.running).toBe(true);
    expect(warningsOf(good)).toEqual([]);
    expect(warningsOf(bad)).toEqual(['oil']);
    expect(bad.engine.oilPressure).toBeLessThan(good.engine.oilPressure / 3);
  });
});

describe('brake demos', () => {
  const both = (id: FaultId) => [shown(id, false), shown(id, true)] as const;
  /** Metres until the car stands, or until a minute has passed. */
  const stop = (sim: Sim) => {
    let metres = 0;
    for (let i = 0; i < 60 * 200 && speedKmh(sim) > 0.5; i++) {
      step(sim);
      metres += speedKmh(sim) / 720;
    }
    return metres;
  };

  it('begin at speed, with the pedal just pressed', () => {
    const [good] = both('pads-worn');
    expect(speedKmh(good)).toBeGreaterThan(65);
    expect(good.controls).toMatchObject({ throttle: 0 });
    expect(good.controls.brake).toBeGreaterThan(0);
  });

  it('worn pads: a much longer way to stop, and it grinds', () => {
    const [good, bad] = both('pads-worn');
    const rough = (sim: Sim) => {
      advance(sim, 2);
      return most(sim, 1, (s) => s.vehicle.vibration);
    };
    expect(rough(bad)).toBeGreaterThan(1.5 * rough(good));
    expect(stop(shown('pads-worn', true))).toBeGreaterThan(1.3 * stop(shown('pads-worn', false)));
  });

  it('uneven disc: shakes while braking, but stops as well as before', () => {
    const [good, bad] = both('disc-warped');
    advance(good, 2);
    advance(bad, 2);
    const shake = (sim: Sim) => most(sim, 2, (s) => s.vehicle.vibration);
    expect(shake(bad)).toBeGreaterThan(2 * shake(good));
    const ways = both('disc-warped').map(stop) as [number, number];
    expect(Math.abs(ways[1] - ways[0])).toBeLessThan(0.1 * ways[0]);
    // Only while braking.
    bad.controls.brake = 0;
    advance(bad, 3);
    advance(good, 0);
    const [calm, healthy] = [bad, shown('disc-warped', false)];
    healthy.controls.brake = 0;
    advance(healthy, 3);
    expect(shake(calm)).toBeLessThan(1.3 * shake(healthy));
  });

  it('stuck caliper: one rear disc gets hot without any braking, and the car is slower', () => {
    const [good, bad] = both('caliper-stuck');
    expect(good.brakes.rearLeft).toBeCloseTo(good.brakes.rearRight, 5);
    expect(bad.brakes.rearLeft).toBeGreaterThan(bad.brakes.rearRight + 100);
    expect(speedKmh(bad)).toBeLessThan(speedKmh(good) - 2);
  });

  it('parking brake that does not adjust itself: the car rolls away on a slope', () => {
    const [good, bad] = both('park-adjuster');
    advance(good, 10);
    advance(bad, 10);
    expect(speedKmh(good)).toBe(0);
    expect(speedKmh(bad)).toBeLessThan(-1);
    expect(speedKmh(bad), 'slow enough to watch').toBeGreaterThan(-20);
    bad.controls.brake = 0.4;
    advance(bad, 5);
    expect(speedKmh(bad)).toBe(0);
  });

  it('old fluid: boils in hot brakes, and the pedal goes down with little effect', () => {
    const [good, bad] = both('brake-fluid-old');
    advance(good, 6);
    advance(bad, 6);
    expect(good.brakes.vapour).toBe(0);
    expect(bad.brakes.vapour).toBeGreaterThan(0.5);
    expect(bad.brakes.travel).toBeGreaterThan(1.5 * good.brakes.travel);
    expect(speedKmh(bad)).toBeGreaterThan(speedKmh(good) + 20);
  });

  it('leaking hose: red lamp, and only half of the brakes are left', () => {
    const [good, bad] = both('brake-leak');
    expect(warningsOf(bad)).toEqual([]);
    advance(bad, 5);
    expect(warningsOf(bad)).toEqual(['brake']);
    advance(good, 5);
    expect(warningsOf(good)).toEqual([]);
    advance(bad, 30);
    expect(bad.brakes.fluid).toBe(0);
    // The other half still stops the car.
    expect(speedKmh(bad)).toBeLessThan(1);
    repair(bad, 'brake-leak');
    expect(bad.brakes.fluid).toBe(1);
  });

  it('dead booster: the same foot makes far less pressure', () => {
    const [good, bad] = both('booster-leak');
    advance(good, 2);
    advance(bad, 2);
    expect(bad.brakes.pressure).toBeLessThan(0.4 * good.brakes.pressure);
    expect(stop(shown('booster-leak', true))).toBeGreaterThan(
      2 * stop(shown('booster-leak', false)),
    );
  });
});

describe('steering and suspension demos', () => {
  const both = (id: FaultId) => [shown(id, false), shown(id, true)] as const;
  const spread = (sim: Sim, seconds: number, read: (sim: Sim) => number) =>
    most(sim, seconds, read) + most(sim, seconds, (s) => -read(s));

  it('dead steering motor: the lamp is on, and it takes strong arms', () => {
    const [good, bad] = both('eps-dead');
    const force = (sim: Sim) => most(sim, 3, (s) => s.steering.effort);
    expect(force(good)).toBeLessThan(30);
    expect(force(bad)).toBeGreaterThan(100);
    expect(warningsOf(good)).toEqual([]);
    expect(warningsOf(bad)).toEqual(['steering']);
  });

  it('worn tie rod end: the wheels wander although the hands are still', () => {
    const [good, bad] = both('tie-rod-worn');
    expect(spread(good, 6, (s) => s.steering.left)).toBeLessThan(0.001);
    expect(spread(bad, 6, (s) => s.steering.left)).toBeGreaterThan(0.02);
    expect(bad.steering.hand).toBe(0);
  });

  it('worn shock absorbers: the body keeps bouncing after a bump', () => {
    const [good, bad] = both('shocks-worn');
    /** How long the nose goes up and down, added over the drive. */
    const bounce = (sim: Sim) => {
      let sum = 0;
      for (let i = 0; i < 10 * 200; i++) {
        step(sim);
        sum += Math.abs(sim.ride.heaveRate + sim.ride.pitchRate) / 200;
      }
      return sum;
    };
    expect(bounce(bad)).toBeGreaterThan(1.8 * bounce(good));
  });

  it('worn stabilizer link: knocks over bumps', () => {
    const [good, bad] = both('stabilizer-link');
    const knock = (sim: Sim) => most(sim, 8, (s) => s.ride.rattle);
    expect(knock(good)).toBe(0);
    expect(knock(bad)).toBeGreaterThan(0.5);
  });

  it('rusty cross member: the car pulls to one side while braking', () => {
    const [good, bad] = both('cross-member-rust');
    const aside = (sim: Sim) => most(sim, 2, (s) => Math.abs(s.steering.lateral));
    expect(aside(good)).toBeLessThan(0.01);
    expect(aside(bad)).toBeGreaterThan(0.8);
  });

  it('worn wheel bearing: hums at speed, louder in a bend to the right', () => {
    const [good, bad] = both('wheel-bearing');
    advance(good, 2);
    advance(bad, 2);
    expect(good.steering.hum).toBe(0);
    const inBend = bad.steering.hum;
    expect(inBend).toBeGreaterThan(0.3);
    bad.controls.steer = -bad.controls.steer;
    advance(bad, 2);
    expect(bad.steering.hum).toBeLessThan(0.8 * inBend);
  });

  it('unbalanced wheel: the steering wheel shakes, and stays in that speed range', () => {
    const [good, bad] = both('wheel-unbalanced');
    advance(good, 5);
    advance(bad, 5);
    expect(bad.steering.shake).toBeGreaterThan(5 * good.steering.shake + 0.5);
    advance(bad, 15);
    expect(bad.steering.shake).toBeGreaterThan(0.5);
    bad.controls.throttle = 0;
    bad.controls.brake = 0.2;
    for (let i = 0; i < 20 * 200 && speedKmh(bad) > 60; i++) step(bad);
    expect(bad.steering.shake).toBeLessThan(0.2);
  });

  it('low tire: the lamp is on and the car drifts to that side', () => {
    const [good, bad] = both('tire-low');
    advance(good, 3);
    advance(bad, 3);
    expect(warningsOf(good)).toEqual([]);
    expect(warningsOf(bad)).toEqual(['tire']);
    expect(Math.abs(good.steering.lateral)).toBeLessThan(0.01);
    expect(bad.steering.lateral).toBeLessThan(-0.1);
    expect(bad.steering.hand).toBe(0);
  });

  it('worn axle joint: shakes while pulling away, and stops when you lift off', () => {
    const [good, bad] = both('cv-joint-worn');
    const shake = (sim: Sim) => most(sim, 4, (s) => s.vehicle.jointShake);
    expect(shake(good)).toBe(0);
    expect(shake(bad)).toBeGreaterThan(0.2);
    expect(bad.codes).toEqual([]);
    bad.controls.throttle = 0;
    advance(bad, 2);
    expect(bad.vehicle.jointShake).toBeLessThan(0.05);
  });

  it('bring bumps and steering only where they belong', () => {
    expect(shown('shocks-worn', false).controls).toMatchObject({ bumpy: true, steer: 0 });
    expect(shown('misfire', false).controls).toMatchObject({ bumpy: false, steer: 0 });
  });
});

describe('air conditioning demos', () => {
  const both = (id: FaultId) => [shown(id, false), shown(id, true)] as const;
  const after = (sim: Sim, seconds: number) => {
    advance(sim, seconds);
    return sim;
  };

  it('low refrigerant: the clutch clicks on and off, and the air is hardly cold', () => {
    const [good, bad] = both('ac-low').map((sim) => after(sim, 60)) as [Sim, Sim];
    const [before, beforeBad] = [good.climate.starts, bad.climate.starts];
    advance(good, 30);
    advance(bad, 30);
    expect(good.climate.starts - before).toBeLessThan(2);
    expect(bad.climate.starts - beforeBad).toBeGreaterThan(3);
    expect(bad.climate.vent).toBeGreaterThan(good.climate.vent + 6);
  });

  it('dead clutch: both sides have the same pressure', () => {
    const [good, bad] = both('ac-clutch').map((sim) => after(sim, 20)) as [Sim, Sim];
    expect(good.climate.high).toBeGreaterThan(good.climate.low + 5);
    expect(bad.climate.high).toBeCloseTo(bad.climate.low, 1);
    expect(bad.climate.fan, 'the A/C is asked for').toBe(true);
  });

  it('blocked condenser: the pressure climbs until the compressor is switched off', () => {
    const [good, bad] = both('condenser-blocked');
    expect(most(good, 90, (s) => s.climate.high)).toBeLessThan(22);
    expect(most(bad, 90, (s) => s.climate.high)).toBeGreaterThan(26);
  });

  it('dead blower: no air, so the A/C stays off too', () => {
    const [good, bad] = both('blower-dead').map((sim) => after(sim, 10)) as [Sim, Sim];
    expect(good.climate.air).toBeGreaterThan(0.5);
    expect(bad.climate).toMatchObject({ air: 0, clutch: false });
  });

  it('blocked cabin filter: much less air', () => {
    const [good, bad] = both('cabin-filter').map((sim) => after(sim, 5)) as [Sim, Sim];
    expect(bad.climate.air).toBeLessThan(0.5 * good.climate.air);
  });

  it('stuck mixing door: hot air although the coil is cold', () => {
    const [good, bad] = both('mix-door').map((sim) => after(sim, 40)) as [Sim, Sim];
    expect(good.climate.vent).toBeLessThan(20);
    expect(bad.climate.vent).toBeGreaterThan(40);
    expect(bad.climate.evaporator).toBeLessThan(20);
  });
});

describe('fuel supply and electrical demos', () => {
  const both = (id: FaultId) => [shown(id, false), shown(id, true)] as const;

  it('weak fuel pump: little pressure, a slow car and a lean code', () => {
    const [good, bad] = both('fuel-pump-weak');
    advance(good, 15);
    advance(bad, 15);
    expect(bad.fuel.pressure).toBeLessThan(0.7 * good.fuel.pressure);
    expect(speedKmh(bad)).toBeLessThan(speedKmh(good) - 8);
    advance(bad, 40);
    expect(bad.codes).toEqual(['P0171']);
  });

  it('blown fuse: turns over well, but never starts', () => {
    const [good, bad] = both('pump-fuse');
    expect(most(bad, 2, (s) => s.engine.rpm)).toBeGreaterThan(150);
    advance(good, 8);
    advance(bad, 8);
    expect(good.engine.running).toBe(true);
    expect(bad.engine.running).toBe(false);
  });

  it('bad ground cable: a full battery, but the starter gets nothing', () => {
    const [good, bad] = both('ground-bad');
    advance(bad, 0.5);
    expect(bad.electric.lost).toBeGreaterThan(3);
    expect(bad.engine.battery).toBeGreaterThan(0.95);
    advance(good, 8);
    advance(bad, 8);
    expect(good.engine.running).toBe(true);
    expect(bad.engine.running).toBe(false);
  });

  it('battery drain: empty after a night, and full again after the repair', () => {
    const [good, bad] = both('battery-drain');
    advance(good, 8);
    advance(bad, 8);
    expect(good.engine.running).toBe(true);
    expect(bad.engine.running).toBe(false);
    expect(bad.engine.battery).toBeLessThan(0.3);
    repair(bad, 'battery-drain');
    startEngine(bad);
    advance(bad, 8);
    expect(bad.engine.running).toBe(true);
  });

  it('dead headlight: the lights are on, and less power is used', () => {
    const [good, bad] = both('headlight-out');
    advance(good, 2);
    advance(bad, 2);
    expect(good.controls.lights && bad.controls.lights).toBe(true);
    expect(bad.electric.used).toBeLessThan(good.electric.used - 40);
  });

  it('switch climate and lights only where they belong', () => {
    expect(shown('misfire', false).controls).toMatchObject({ ac: false, blower: 0, lights: false });
  });
});

describe('runDemo', () => {
  it('starts a new drive, whatever the car was doing', () => {
    const sim = createSim({ ambient: 40 });
    runDemo(sim, FAULTS['belt-worn'].demo, 'belt-worn');
    advance(sim, 8);
    expect(speedKmh(sim)).toBeGreaterThan(20);
    runDemo(sim, FAULTS['mount-worn'].demo, 'mount-worn');
    expect(Math.abs(speedKmh(sim))).toBeLessThan(0.5);
    expect(sim.controls.selector).toBe('D');
  });

  it('keeps other broken parts broken', () => {
    const sim = createSim();
    sim.faults['catalyst-worn'] = 1;
    runDemo(sim, FAULTS.misfire.demo, 'misfire');
    expect(sim.faults).toMatchObject({ 'catalyst-worn': 1, misfire: 1 });
  });
});

describe('repair', () => {
  it('fixes one part and clears the codes, and the code does not come back', () => {
    const sim = shown('misfire', true);
    advance(sim, 30);
    repair(sim, 'misfire');
    expect(sim.codes).toEqual([]);
    expect(sim.faults.misfire).toBe(0);
    advance(sim, 60);
    expect(sim.codes).toEqual([]);
  });

  it('lets the code of another fault return', () => {
    const sim = shown('catalyst-worn', true);
    sim.faults['mount-worn'] = 1;
    advance(sim, 60);
    repair(sim, 'mount-worn');
    expect(sim.codes).toEqual([]);
    advance(sim, 60);
    expect(sim.codes).toEqual(['P0421']);
  });

  it('fills up the CVT fluid that leaked out', () => {
    const sim = shown('cvt-fluid-low', true);
    advance(sim, 60);
    expect(sim.cvt.fluid).toBeLessThan(0.7);
    repair(sim, 'cvt-fluid-low');
    advance(sim, 5);
    expect(sim.cvt.fluid).toBe(1);
  });

  it('comes with a charged battery after a new alternator', () => {
    const sim = shown('alternator-weak', true);
    advance(sim, 180);
    repair(sim, 'alternator-weak');
    sim.controls.selector = 'P';
    startEngine(sim);
    advance(sim, 5);
    expect(sim.engine.running).toBe(true);
    expect(warningsOf(sim)).toEqual([]);
  });

  it('knows every fault', () => {
    expect(Object.keys(FAULTS).sort()).toEqual([...FAULT_IDS].sort());
  });
});
