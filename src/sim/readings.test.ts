import { describe, expect, it } from 'vitest';
import { setIgnition, startEngine } from './controls';
import { phaseOf, warningsOf } from './readings';
import { createSim } from './state';
import { advance } from './step';
import { drive, inDrive, running } from './testing';

describe('phaseOf', () => {
  it('follows the car from off to driving and back', () => {
    const sim = createSim();
    expect(phaseOf(sim)).toBe('off');
    setIgnition(sim, true);
    expect(phaseOf(sim)).toBe('ignition');
    startEngine(sim);
    advance(sim, 0.2);
    expect(phaseOf(sim)).toBe('cranking');
    advance(sim, 4);
    expect(phaseOf(sim)).toBe('cold-idle');
    expect(phaseOf(running())).toBe('warm-idle');
  });

  it('tells accelerating, cruising, coasting and braking apart', () => {
    const sim = inDrive();
    expect(phaseOf(sim)).toBe('warm-idle');
    drive(sim, 0.6, 5);
    expect(phaseOf(sim)).toBe('accelerating');
    drive(sim, 0.15, 60);
    expect(phaseOf(sim)).toBe('cruising');
    drive(sim, 0, 1);
    expect(phaseOf(sim)).toBe('coasting');
    sim.controls.brake = 0.3;
    advance(sim, 0.5);
    expect(phaseOf(sim)).toBe('braking');
  });
});

describe('phaseOf a car that gains no speed although the accelerator is pressed', () => {
  it('says that the engine runs free in P and N', () => {
    const sim = running();
    drive(sim, 0.4, 3);
    expect(phaseOf(sim)).toBe('revving');
  });

  it('does not call it cruising when the engine has to work hard', () => {
    const uphill = inDrive();
    uphill.controls.slope = 30;
    drive(uphill, 1, 60);
    expect(phaseOf(uphill)).toBe('pulling');
  });

  it('does not call it cruising when the wheels are held', () => {
    const held = inDrive();
    held.controls.parkingBrake = true;
    drive(held, 0.15, 5);
    expect(phaseOf(held)).toBe('pulling');
  });
});

describe('phaseOf a car without fluid in the CVT', () => {
  it('says that the drive is gone, not that it cruises', () => {
    const sim = inDrive();
    drive(sim, 0.3, 10);
    sim.cvt.fluid = 0;
    advance(sim, 3);
    expect(phaseOf(sim)).toBe('no-drive');
    drive(sim, 0, 1);
    expect(phaseOf(sim)).toBe('coasting');
  });
});

describe('warningsOf', () => {
  it('shows none on a healthy running car', () => {
    expect(warningsOf(running())).toEqual([]);
  });

  it('shows oil and battery with ignition on and the engine off, like a real cluster', () => {
    const sim = createSim();
    setIgnition(sim, true);
    advance(sim, 0.1);
    expect(warningsOf(sim)).toEqual(['oil', 'battery']);
  });

  it('shows check engine when a code is stored, and overheating when too hot', () => {
    const sim = running();
    sim.codes.push('P0421');
    sim.heat.coolant = 120;
    expect(warningsOf(sim)).toEqual(['check-engine', 'overheating']);
  });
});
