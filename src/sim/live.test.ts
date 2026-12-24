import { describe, expect, it } from 'vitest';
import { PARTS } from '../data/parts';
import { coolDown, setAmbient, startEngine } from './controls';
import { partReadings } from './live';
import { snapshot } from './readings';
import { createSim } from './state';
import { advance } from './step';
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

  it('shows what the hoses and the selector switch are doing', () => {
    const sim = inDrive();
    expect(read('cvt-hoses', sim)).toMatchObject({ 'Fluid left': '100%' });
    expect(read('range-switch', sim)).toMatchObject({ Reports: 'D' });
    sim.cvt.signal = false;
    expect(read('range-switch', sim)).toMatchObject({ Reports: 'Nothing' });
  });

  it('shows oil pressure and what charges the car', () => {
    expect(read('oil-pan')['Oil pressure']).toMatch(/^1\.\d bar$/);
    expect(read('alternator')).toMatchObject({ State: 'Charging' });
    expect(read('alternator', running({ faults: ['alternator-weak'] }))).toMatchObject({
      State: 'Not charging',
    });
  });

  it('does not say that a worn starter turns the engine', () => {
    const sim = createSim();
    sim.faults['starter-worn'] = 1;
    startEngine(sim);
    advance(sim, 1);
    expect(read('starter', sim)).toMatchObject({ State: 'Too weak to turn it' });
  });

  it('shows how little coolant reaches the radiator after a leak', () => {
    const sim = inDrive({ faults: ['coolant-low'] });
    sim.heat.thermostat = 1;
    expect(read('radiator', sim)).toMatchObject({ 'Flow to radiator': '12%' });
  });

  it('shows what the brakes are doing', () => {
    const sim = inDrive();
    expect(read('front-brakes', sim)).toMatchObject({ Pads: 'Pressed on the disc' });
    expect(read('brake-lines', sim)).toMatchObject({ Pressure: '50 bar', ABS: 'Waiting' });
    expect(read('parking-brake', sim)).toMatchObject({ Lever: 'Down' });
    sim.controls.parkingBrake = true;
    expect(read('parking-brake', sim)).toMatchObject({ Lever: 'Up', 'Would hold on': '20% slope' });
    sim.faults['park-adjuster'] = 1;
    expect(read('parking-brake', sim)).toMatchObject({ Lever: 'Up, much too far' });
    expect(read('parking-brake', sim)['Would hold on']).not.toBe('20% slope');
  });

  it('shows what the steering is doing', () => {
    const sim = inDrive();
    expect(read('steering-rack', sim)).toMatchObject({ 'Turning circle': 'Straight ahead' });
    sim.controls.steer = 1;
    advance(sim, 3);
    expect(read('steering-rack', sim)).toMatchObject({
      'Left wheel': '32° right',
      'Right wheel': '39° right',
      'Turning circle': '10.2 m',
    });
    const column = read('steering-column', sim);
    expect(column['Steering wheel']).toBe('1.6 turns right');
    expect(column['Motor does']).toBe('88%');
    sim.faults['eps-dead'] = 1;
    advance(sim, 2);
    expect(read('steering-column', sim)).toMatchObject({ 'Motor does': '0%' });
  });

  it('shows springs, lean and noises', () => {
    const sim = inDrive();
    expect(read('front-suspension', sim)).toMatchObject({ 'Left spring': '0 mm' });
    expect(read('stabilizer-bars', sim)).toMatchObject({ Links: 'Quiet' });
    expect(read('wheel-hubs', sim)).toMatchObject({ Bearings: 'Quiet' });
    expect(read('drive-shafts', sim)).toMatchObject({ Joints: 'Smooth' });
    expect(read('cross-member', sim)).toMatchObject({ 'Car pulls': 'No' });
    sim.faults['wheel-bearing'] = 1;
    sim.controls.brake = 0;
    drive(sim, 0.5, 12);
    expect(read('wheel-hubs', sim)).toMatchObject({ Bearings: 'Left one hums' });
  });

  it('says when the lock-up clutch slips although it is closed', () => {
    const sim = inDrive({ faults: ['converter-shudder'] });
    drive(sim, 0.22, 12);
    const said = new Set<string | undefined>();
    for (let i = 0; i < 20; i++) {
      drive(sim, 0.22, 0.1);
      said.add(read('torque-converter', sim)['Lock-up clutch']);
    }
    expect([...said]).toEqual(['Slipping']);
  });
});
