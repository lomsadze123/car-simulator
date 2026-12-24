import type { PartId } from '../data/parts';
import { boilsAt, refrigerantLeft } from './climate';
import { boilingPoint, holds, padGrip } from './brakes';
import { PUMPS_AIR } from './heat';
import { mivecShift } from './kinematics';
import { BRAKES, CVT, HEAT, STEERING } from './params';
import type { Live } from './readings';
import { turningCircle } from './steering';

export interface Reading {
  label: string;
  value: string;
}

const rpm = (value: number) => `${(Math.round(value / 10) * 10).toLocaleString('en-US')} rpm`;
const degrees = (value: number) => `${Math.round(value)} °C`;
const percent = (value: number) => `${Math.round(value * 100)}%`;
const volts = (value: number, digits = 1) => `${value.toFixed(digits)} V`;

function lockUp({ lockup, lockSlipping }: Live): string {
  if (lockup === 0) return 'Open';
  if (lockup < 1) return 'Closing';
  return lockSlipping ? 'Slipping' : 'Locked';
}

const bar = (value: number) => `${Math.round(value)} bar`;

function lever({ parkingBrake, faults }: Live): string {
  if (!parkingBrake) return 'Down';
  return faults['park-adjuster'] > 0 ? 'Up, much too far' : 'Up';
}

const DEGREE = 180 / Math.PI;
/** An amount to one side, in words. Plus is to the right. */
function sideways(value: number, unit: string, middle: string, digits = 0): string {
  const amount = Math.abs(value).toFixed(digits);
  if (Number(amount) === 0) return middle;
  return `${amount}${unit} ${value > 0 ? 'right' : 'left'}`;
}
const lean = ({ ride }: Live) => sideways(ride.roll * DEGREE, '°', 'Level', 1);

/** How far a spring is pressed together, compared with the parked car. */
function spring(travel = 0): string {
  const mm = Math.round(travel * 1000);
  if (mm === 0) return '0 mm';
  return `${Math.abs(mm)} mm ${mm > 0 ? 'pressed in' : 'stretched'}`;
}

function circle({ steering: { rack } }: Live): string {
  const across = turningCircle(rack);
  if (across === null) return 'Straight ahead';
  return across > 200 ? 'Very wide' : `${across.toFixed(1)} m`;
}

function joints({ clicking, jointShake }: Live): string {
  if (clicking) return 'Clicking';
  return jointShake > 0.05 ? 'Catching, the car shakes' : 'Smooth';
}

/** Below this voltage, the battery empties although the engine runs. */
export const isCharging = ({ running, volts }: Pick<Live, 'running' | 'volts'>) =>
  running && volts > 13;

/** The road ahead in words. */
export const road = (slope: number) =>
  slope === 0 ? 'Flat' : `${Math.abs(slope)}% ${slope > 0 ? 'up' : 'down'}`;

function starting({ cranking, rpm }: Live): string {
  if (!cranking) return 'Resting';
  return rpm < 20 ? 'Too weak to turn it' : 'Turning the engine';
}

const watts = (value: number) => `${(Math.round(value / 10) * 10).toLocaleString('en-US')} W`;

function clutch({ climate, faults }: Live): string {
  if (climate.clutch) return 'Closed';
  return climate.fan && faults['ac-clutch'] > 0 ? 'Open, but it should close' : 'Open';
}

function headlights({ ignition, lights, faults }: Live): string {
  if (!ignition || !lights) return 'Off';
  return faults['headlight-out'] > 0 ? 'Left one is dark' : 'On';
}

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
  'oil-pan': (c) => ({
    'Oil temperature': degrees(c.oil),
    'Oil pressure': `${c.oilPressure.toFixed(1)} bar`,
  }),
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
    'Lock-up clutch': lockUp(c),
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
  'cvt-hoses': (c) => ({
    'Fluid left': percent(c.fluid),
    Coolant: degrees(c.coolant),
  }),
  'range-switch': (c) => ({
    'You selected': c.selector,
    Reports: c.signal ? c.selector : 'Nothing',
    'CVT computer': c.heldBack ? 'Holds the engine back' : 'Normal',
  }),
  differential: (c) => ({
    'Turns at': rpm(c.wheelRpm),
    'Wheel-side pulley': rpm(c.wheelRpm * CVT.finalDrive),
  }),
  'drive-shafts': (c) => ({ 'Turn at': rpm(c.wheelRpm), Joints: joints(c) }),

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
    'Flow to radiator': percent(c.thermostat * (1 - PUMPS_AIR * c.faults['coolant-low'])),
  }),
  'cooling-fan': (c) => ({
    'Radiator fan': c.fan ? 'Running' : 'Off',
    'Condenser fan': c.climate.fan ? 'Running' : 'Off',
    'Starts at': degrees(HEAT.fanOn),
  }),
  thermostat: (c) => ({
    Open: percent(c.thermostat),
    Coolant: degrees(c.coolant),
    'Starts to open at': degrees(HEAT.thermostatOpens),
  }),
  'water-pump': (c) => ({ State: c.rpm > 100 ? 'Moving coolant' : 'Stopped' }),

  'fuel-pump': (c) => ({
    Pump: c.fuel.pump ? 'Running' : 'Off',
    Pressure: `${c.fuel.pressure.toFixed(1)} bar`,
    'Fuel missing': percent(c.fuel.missing),
  }),

  'ac-compressor': (c) => ({
    Clutch: clutch(c),
    'Pressure in': `${c.climate.low.toFixed(1)} bar`,
    'Pressure out': `${c.climate.high.toFixed(1)} bar`,
    'Drag on the engine': `${Math.round(c.climate.load)} Nm`,
  }),
  condenser: (c) => ({
    Pressure: `${c.climate.high.toFixed(1)} bar`,
    'Turns liquid at': c.climate.clutch ? degrees(boilsAt(c.climate.high)) : 'Not now',
    'Second fan': c.climate.fan ? 'Running' : 'Off',
  }),
  'ac-lines': (c) => ({
    'Before the valve': `${c.climate.high.toFixed(1)} bar`,
    'After the valve': `${c.climate.low.toFixed(1)} bar`,
    'Boils there at': c.climate.clutch ? degrees(boilsAt(c.climate.low)) : 'Not now',
    'Refrigerant left': percent(refrigerantLeft(c.faults)),
  }),
  'climate-box': (c) => ({
    'Cold coil': degrees(c.climate.evaporator),
    'Air through the heater': percent(c.climate.door),
    'Air to the vents': degrees(c.climate.vent),
    Inside: degrees(c.climate.cabin),
  }),
  blower: (c) => ({
    'You selected': percent(c.blower),
    'Air that comes': percent(c.climate.air),
  }),
  'cabin-filter': (c) => ({
    'Air that comes': percent(c.climate.air),
    State: c.faults['cabin-filter'] > 0 ? 'Blocked with dirt' : 'Clean',
  }),

  battery: (c) => ({ Voltage: volts(c.volts), 'Left in it': percent(c.battery) }),
  'main-cables': (c) => ({
    'Lost in the cables': volts(c.electric.lost, 2),
    'Used now': watts(c.electric.used),
  }),
  'engine-fuses': (c) => ({
    'Used now': watts(c.electric.used),
    'Alternator makes': watts(c.electric.made),
    'Fuse of the fuel pump': c.faults['pump-fuse'] > 0 ? 'Blown' : 'Good',
  }),
  'cabin-fuses': (c) => ({
    'Parked, it uses': c.faults['battery-drain'] > 0 ? 'Far too much' : 'Almost nothing',
    'Left in the battery': percent(c.battery),
  }),
  'engine-computer': (c) => ({
    Power: c.ignition ? 'On' : 'Asleep',
    'Stored codes': c.codes.length > 0 ? c.codes.join(', ') : 'None',
    'Fuel control': c.closedLoop ? 'Uses the O2 sensors' : 'Follows its map',
  }),
  alternator: (c) => ({
    State: isCharging(c) ? 'Charging' : 'Not charging',
    Voltage: volts(c.volts),
    'Left in the battery': percent(c.battery),
  }),
  starter: (c) => ({ State: starting(c) }),

  lights: (c) => ({
    Headlights: headlights(c),
    'Brake lights': c.brake > 0 ? 'On' : 'Off',
    'Reverse lights': c.selector === 'R' ? 'On' : 'Off',
  }),
  wheels: (c) => ({
    Speed: rpm(c.wheelRpm),
    'Left front': c.faults['tire-low'] > 0 ? 'Low on air' : 'Full',
    'Grip in the bend': c.steering.sliding ? 'Used up, front slides' : 'Enough',
  }),
  'wheel-hubs': (c) => ({
    'Turn at': rpm(c.wheelRpm),
    Bearings: c.steering.hum > 0.05 ? 'Left one hums' : 'Quiet',
  }),
  'front-suspension': (c) => ({
    'Left spring': spring(c.ride.travel[0]),
    'Right spring': spring(c.ride.travel[1]),
    'Body leans': lean(c),
  }),
  'rear-suspension': (c) => ({
    'Left spring': spring(c.ride.travel[2]),
    'Right spring': spring(c.ride.travel[3]),
    'Body leans': lean(c),
  }),
  'stabilizer-bars': (c) => ({
    'Body leans': lean(c),
    'Front wheels apart': `${Math.round(Math.abs((c.ride.travel[0] ?? 0) - (c.ride.travel[1] ?? 0)) * 1000)} mm`,
    Links: c.ride.rattle > 0.05 ? 'Knocking' : 'Quiet',
  }),
  'cross-member': (c) => ({
    'Car pulls': sideways(c.steering.pull * DEGREE, '°', 'No', 1),
    'Push to the side': sideways(c.steering.lateral, ' m/s²', 'None', 1),
  }),
  'steering-rack': (c) => ({
    'Left wheel': sideways(c.steering.left * DEGREE, '°', 'Straight'),
    'Right wheel': sideways(c.steering.right * DEGREE, '°', 'Straight'),
    'Turning circle': circle(c),
  }),
  'steering-column': (c) => ({
    'Steering wheel': sideways(c.steering.hand * STEERING.turnsToLock, ' turns', 'Straight', 1),
    'Your force': `${Math.round(c.steering.effort)} N`,
    'Motor does': percent(c.steering.assist),
  }),
  'steering-wheel': (c) => ({
    Turned: sideways(c.steering.hand * STEERING.turnsToLock, ' turns', 'Straight', 1),
    'Your force': `${Math.round(c.steering.effort)} N`,
    Shaking: `${c.steering.shake.toFixed(2)} m/s²`,
  }),
  'front-brakes': (c) => ({
    Pads: c.brakes.pressure > 0 ? 'Pressed on the disc' : 'Free',
    'Disc temperature': degrees(c.brakes.front),
    Grip: percent(padGrip(c.brakes.front)),
  }),
  'rear-brakes': (c) => ({
    'Left disc': degrees(c.brakes.rearLeft),
    'Right disc': degrees(c.brakes.rearRight),
    'Pulled by the cable': c.parkingBrake ? 'Yes' : 'No',
  }),
  'brake-booster': (c) => ({
    'Your foot': percent(c.brake),
    'Vacuum in store': percent(c.brakes.vacuum),
    'Pressure made': bar(c.brakes.pressure),
  }),
  'brake-lines': (c) => ({
    Pressure: bar(c.brakes.pressure),
    ABS: c.brakes.abs ? 'Working' : 'Waiting',
    'Fluid at the front pads': degrees(c.brakes.fluidTemp),
    'Fluid boils at': degrees(boilingPoint(c.faults)),
    'Fluid level': percent(c.brakes.fluid),
  }),
  'instrument-cluster': (c) => ({ 'Engine speed': rpm(c.rpm) }),
  shifter: (c) => ({ Selected: c.selector }),
  'parking-brake': (c) => ({
    Lever: lever(c),
    'Would hold on': `${Math.min(BRAKES.steepest, Math.floor(holds(c.faults)))}% slope`,
    'Road now': road(c.slope),
  }),
  pedals: (c) => ({
    Accelerator: percent(c.throttle),
    Brake: percent(c.brake),
    'Brake pedal goes down': percent(c.brakes.travel),
  }),
  seats: (c) => ({ 'Shaking you feel': `${c.vibration.toFixed(2)} m/s²` }),
};

/** What one part is doing at this moment. Empty for parts that do nothing by themselves. */
export function partReadings(id: PartId, live: Live): Reading[] {
  const values = READERS[id]?.(live) ?? {};
  return Object.entries(values).map(([label, value]) => ({ label, value }));
}
