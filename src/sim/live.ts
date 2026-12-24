import type { PartId } from '../data/parts';
import { mivecShift } from './kinematics';
import { CVT, HEAT } from './params';
import type { Live } from './readings';

export interface Reading {
  label: string;
  value: string;
}

const rpm = (value: number) => `${(Math.round(value / 10) * 10).toLocaleString('en-US')} rpm`;
const degrees = (value: number) => `${Math.round(value)} °C`;
const percent = (value: number) => `${Math.round(value * 100)}%`;
const volts = (value: number, digits = 1) => `${value.toFixed(digits)} V`;

const READERS: Partial<Record<PartId, (live: Live) => Record<string, string>>> = {
  'engine-block': (c) => ({
    'Engine speed': rpm(c.rpm),
    'Torque out': `${Math.round(c.torque)} Nm`,
    Coolant: degrees(c.coolant),
  }),
  crankshaft: (c) => ({
    'Engine speed': rpm(c.rpm),
    'Torque out': `${Math.round(c.torque)} Nm`,
  }),
  camshafts: (c) => {
    const shift = mivecShift(c.rpm, c.running ? c.charge : 0);
    return {
      'Camshaft speed': rpm(c.rpm / 2),
      'Intake opens earlier by': `${Math.round(shift.intake)}°`,
      'Exhaust opens later by': `${Math.round(shift.exhaust)}°`,
    };
  },
  valves: (c) => ({ 'Each opens': `${Math.round(c.rpm / 120)} times per second` }),
  'drive-belt': (c) => ({ 'Driven at': rpm(c.rpm) }),
  'timing-chain': (c) => ({ Crankshaft: rpm(c.rpm), Camshafts: rpm(c.rpm / 2) }),
  'oil-pan': (c) => ({ 'Oil temperature': degrees(c.oil) }),
  'ignition-coils': (c) => ({
    'Sparks per second': c.running && !c.fuelCut ? `${Math.round(c.rpm / 30)}` : '0',
    'Misfires counted': `${c.misfires}`,
  }),
  'engine-mounts': (c) => ({ 'Shaking felt inside': `${c.vibration.toFixed(2)} m/s²` }),

  'cvt-case': (c) => ({
    Ratio: `${c.ratio.toFixed(2)} to 1`,
    'Speed in': rpm(c.turbineRpm),
    'Speed out': rpm(c.primaryRpm / c.ratio),
  }),
  'torque-converter': (c) => ({
    'Engine side': rpm(c.rpm),
    'CVT side': rpm(c.turbineRpm),
    'Lock-up clutch': c.lockup === 1 ? 'Locked' : c.lockup > 0 ? 'Closing' : 'Open',
  }),
  planetary: (c) => ({
    'Power goes': c.clutch === 0 ? 'Nowhere' : c.selector === 'R' ? 'Backward' : 'Forward',
    'Speed in': rpm(c.turbineRpm),
    'Speed out': rpm(c.primaryRpm),
  }),
  'cvt-pulleys': (c) => ({
    Ratio: `${c.ratio.toFixed(2)} to 1`,
    'Pulley at engine side': rpm(c.primaryRpm),
    'Pulley at wheel side': rpm(c.primaryRpm / c.ratio),
    'Belt slip': c.slip < 15 ? 'None' : rpm(c.slip),
  }),
  'valve-body': (c) => ({
    'Pressure wanted': `${c.targetPressure.toFixed(1)} MPa`,
    'Pressure now': `${c.pressure.toFixed(1)} MPa`,
  }),
  differential: (c) => ({
    'Turns at': rpm(c.wheelRpm),
    'Wheel-side pulley': rpm(c.wheelRpm * CVT.finalDrive),
  }),
  'drive-shafts': (c) => ({ 'Turn at': rpm(c.wheelRpm) }),

  'air-cleaner': (c) => ({ 'Air flow': `${c.airFlow.toFixed(1)} g/s` }),
  'throttle-body': (c) => ({ Pedal: percent(c.throttle), 'Cylinders filled': percent(c.charge) }),
  'intake-manifold': (c) => ({ 'Cylinders filled': percent(c.charge) }),
  'fuel-injectors': (c) => ({
    'Fuel flow': `${c.running && !c.fuelCut ? (c.airFlow / 14.7).toFixed(2) : '0'} g/s`,
    State: !c.running ? 'Off' : c.fuelCut ? 'Cut, no fuel needed' : 'Spraying',
  }),

  catalyst: (c) => ({
    Temperature: degrees(c.catalyst),
    State: c.catalyst < HEAT.catalystLit ? 'Too cold to work' : 'Working',
    'Oxygen stored': percent(c.oxygen),
    'Last self-test':
      c.catalystIndex === null
        ? 'Not done yet'
        : c.catalystIndex > 0.6
          ? 'Failed: rear copies front'
          : 'Passed',
  }),
  'o2-upstream': (c) => ({
    Signal: volts(c.frontVolts, 2),
    'Fuel control': c.closedLoop ? 'Uses this sensor' : 'Ignores it until hot',
  }),
  'o2-downstream': (c) => ({ Signal: volts(c.rearVolts, 2) }),

  radiator: (c) => ({
    Coolant: degrees(c.coolant),
    'Flow to radiator': percent(c.thermostat),
  }),
  'cooling-fan': (c) => ({ State: c.fan ? 'Running' : 'Off', 'Starts at': degrees(HEAT.fanOn) }),
  thermostat: (c) => ({
    Open: percent(c.thermostat),
    Coolant: degrees(c.coolant),
    'Starts to open at': degrees(HEAT.thermostatOpens),
  }),
  'water-pump': (c) => ({ State: c.rpm > 100 ? 'Moving coolant' : 'Stopped' }),

  battery: (c) => ({ Voltage: volts(c.volts) }),
  alternator: (c) => ({
    State: c.running ? 'Charging' : 'Not charging',
    Voltage: volts(c.volts),
  }),
  starter: (c) => ({ State: c.cranking ? 'Turning the engine' : 'Resting' }),

  lights: (c) => ({
    'Brake lights': c.brake > 0 ? 'On' : 'Off',
    'Reverse lights': c.selector === 'R' ? 'On' : 'Off',
  }),
  wheels: (c) => ({ Speed: rpm(c.wheelRpm) }),
  brakes: (c) => ({ Pedal: percent(c.brake) }),
  'instrument-cluster': (c) => ({ 'Engine speed': rpm(c.rpm) }),
  shifter: (c) => ({ Selected: c.selector }),
  pedals: (c) => ({ Accelerator: percent(c.throttle), Brake: percent(c.brake) }),
  seats: (c) => ({ 'Shaking you feel': `${c.vibration.toFixed(2)} m/s²` }),
};

/** What one part is doing at this moment. Empty for parts that do nothing by themselves. */
export function partReadings(id: PartId, live: Live): Reading[] {
  const values = READERS[id]?.(live) ?? {};
  return Object.entries(values).map(([label, value]) => ({ label, value }));
}
