import { describe, expect, it } from 'vitest';
import { PARTS } from '../data/parts';
import { coolDown, setAmbient } from './controls';
import { partReadings } from './live';
import { snapshot } from './readings';
import { createSim } from './state';
import { drive, inDrive, running } from './testing';

const read = (id: Parameters<typeof partReadings>[0], sim = inDrive()) =>
  Object.fromEntries(partReadings(id, snapshot(sim)).map(({ label, value }) => [label, value]));

describe('outside temperature', () => {
  it('is also the engine temperature of a car that has been standing', () => {
    const sim = createSim({ ambient: 20 });
    setAmbient(sim, -10);
    expect(sim.heat).toMatchObject({ coolant: -10, oil: -10, catalyst: -10 });
  });

  it('does not cool a warm engine at once', () => {
    const sim = running();
    setAmbient(sim, -10);
    expect(sim.controls.ambient).toBe(-10);
    expect(sim.heat.coolant).toBeGreaterThan(80);
  });
});

describe('coolDown', () => {
  it('refuses while the engine runs', () => {
    expect(coolDown(running())).toMatch(/off/);
  });

  it('brings a stopped car back to outside temperature', () => {
    const sim = createSim({ ambient: 5, warm: true });
    expect(coolDown(sim)).toBeNull();
    expect(sim.heat.coolant).toBe(5);
  });
});

describe('partReadings', () => {
  it('never shows broken numbers, standing or driving', () => {
    const moving = inDrive();
    drive(moving, 0.3, 10);
    for (const sim of [createSim(), moving]) {
      for (const { id } of PARTS) {
        for (const { value } of partReadings(id, snapshot(sim))) {
          expect(value, id).not.toMatch(/NaN|Infinity|undefined/);
        }
      }
    }
  });

  it('shows ratio and slip for the belt', () => {
    expect(read('cvt-pulleys')).toMatchObject({ Ratio: '2.63 to 1', 'Belt slip': 'None' });
  });

  it('says that the catalyst is too cold after a cold start', () => {
    expect(read('catalyst', running({ warm: false }))).toMatchObject({ State: 'Too cold to work' });
    expect(read('catalyst')).toMatchObject({ State: 'Working' });
  });

  it('has nothing to show for body panels', () => {
    expect(partReadings('hood', snapshot(createSim()))).toEqual([]);
  });

  it('says which way the reverse gears send the power', () => {
    const sim = inDrive();
    expect(read('planetary', sim)).toMatchObject({ 'Power goes': 'Forward' });
    sim.controls.selector = 'R';
    drive(sim, 0, 2);
    expect(read('planetary', sim)).toMatchObject({ 'Power goes': 'Backward' });
    sim.controls.selector = 'N';
    drive(sim, 0, 1);
    expect(read('planetary', sim)).toMatchObject({ 'Power goes': 'Nowhere' });
  });

  it('says which lamps are on', () => {
    const sim = inDrive();
    expect(read('lights', sim)).toMatchObject({ 'Brake lights': 'On', 'Reverse lights': 'Off' });
    sim.controls.brake = 0;
    sim.controls.selector = 'R';
    expect(read('lights', sim)).toMatchObject({ 'Brake lights': 'Off', 'Reverse lights': 'On' });
  });
});
