import type { Demo } from '../sim/demo';
import { FAULT_IDS, type FaultId, type Faults } from '../sim/faults';
import type { FlowId } from '../sim/flows';
import type { Code } from '../sim/state';
import type { PartId } from './parts';

export interface Fault {
  name: string;
  /** The part that is broken. */
  part: PartId;
  /** What is physically wrong. */
  what: string;
  /** What the driver sees, hears or feels. */
  notice: string;
  /** Code this simulation stores. */
  code?: Code;
  demo: Demo & {
    /** Flows that show the fault best. */
    flows: readonly FlowId[];
    /** Where to look, and when. */
    watch: string;
  };
}

const DRIVING = { warm: true, ambient: 20, selector: 'D', brake: 0 } as const;
const STEADY = { ...DRIVING, throttle: 0.22 } as const;
const COOLING = {
  warm: true,
  ambient: 35,
  selector: 'P',
  brake: 0,
  throttle: 0,
  ac: true,
  blower: 1,
  warmth: 0,
} as const;
const BRAKING = { ...DRIVING, throttle: 0, flows: ['brake'] } as const;

export const FAULTS: Record<FaultId, Fault> = {
  'catalyst-worn': {
    name: 'Worn catalyst',
    part: 'catalyst',
    what: 'The coating inside can no longer store oxygen, so harmful gas passes through.',
    notice: 'Usually only the check engine light. The car drives normally.',
    code: 'P0421',
    demo: {
      ...STEADY,
      flows: ['exhaust'],
      watch: 'The rear O2 sensor starts to copy the front one. The code comes within a minute.',
    },
  },
  'exhaust-leak': {
    name: 'Exhaust leak',
    part: 'exhaust-pipe',
    what: 'A gap near the rear O2 sensor lets outside air into the pipe.',
    notice: 'Ticking or puffing under the car, loudest when cold, and a check engine light.',
    code: 'P0421',
    demo: {
      ...STEADY,
      flows: ['exhaust'],
      watch:
        'The catalyst is healthy, but the extra air makes the rear sensor swing. Same code as a worn catalyst.',
    },
  },
  'rear-o2-bad': {
    name: 'Bad rear O2 sensor',
    part: 'o2-downstream',
    what: 'The sensor behind the catalyst reports swings that are not there.',
    notice: 'Only the check engine light. The car drives normally.',
    code: 'P0421',
    demo: {
      ...STEADY,
      flows: ['exhaust'],
      watch: 'The gas leaves clean, but the sensor says it does not. Same code as a worn catalyst.',
    },
  },
  misfire: {
    name: 'Misfire in cylinder 2',
    part: 'ignition-coils',
    what: 'The coil gives no spark, so the fuel in cylinder 2 does not burn.',
    notice:
      'Shaking, less power, and a check engine light. A flashing light means: stop as soon as it is safe.',
    code: 'P0302',
    demo: {
      ...STEADY,
      flows: ['fuel', 'exhaust'],
      watch: 'Every fourth push is missing. Unburned fuel heats the catalyst and can destroy it.',
    },
  },
  'cvt-pressure-slow': {
    name: 'Slow CVT pressure control',
    part: 'valve-body',
    what: 'Pressure on the pulleys follows the computer too late and swings around its goal.',
    notice: 'Shudder and small jumps at low speed while pulling away.',
    code: 'P0776',
    demo: {
      ...DRIVING,
      throttle: 0.35,
      flows: ['power'],
      watch:
        'Pressure drops for a moment, the belt slips, then grabs again. You feel it as a jerk.',
    },
  },
  'belt-worn': {
    name: 'Slipping CVT belt',
    part: 'cvt-pulleys',
    what: 'Belt and pulleys are worn smooth and cannot hold full engine torque.',
    notice: 'Engine speed jumps up but the car does not go faster. Worst at full throttle.',
    code: 'P0776',
    demo: {
      ...DRIVING,
      throttle: 1,
      flows: ['power'],
      watch: 'The first pulley turns faster than the belt. Power is lost as heat between them.',
    },
  },
  'range-switch': {
    name: 'Selector switch loses its signal',
    part: 'range-switch',
    what: 'For a moment, the switch does not tell the CVT computer that you are in D. The computer believes you moved from N to D and holds the engine back.',
    notice: 'You accelerate, the car goes soft for about a second, then pulls again. No code here.',
    demo: {
      ...DRIVING,
      throttle: 0.3,
      flows: ['power'],
      watch:
        'The accelerator stays still, but the pull goes away and comes back. Here it happens every 4 seconds. In a real car it is rare.',
    },
  },
  'cvt-fluid-low': {
    name: 'CVT fluid leaks from a hose',
    part: 'cvt-hoses',
    what: 'A hose clamp was left open at the factory. The pump pushes the fluid out of the loose hose.',
    notice: 'Spots under the front left, then shaking and slipping, then no drive at all.',
    code: 'P0776',
    demo: {
      ...DRIVING,
      throttle: 0.3,
      lead: 8,
      flows: ['oil', 'power'],
      watch:
        'The fluid runs out within about a minute, much faster than in a real car. First the pressure drops for moments, then the engine turns but the car no longer pulls.',
    },
  },
  'converter-shudder': {
    name: 'Converter clutch shudders',
    part: 'torque-converter',
    what: 'The lining of the lock-up clutch is burnt. It slips and grabs several times per second.',
    notice:
      'Shaking at light throttle and steady speed, like driving over a rough strip. It stops when the clutch opens.',
    code: 'P0741',
    demo: {
      ...STEADY,
      flows: ['power'],
      watch:
        'The clutch closes above about 18 km/h. Then the two sides should turn as one, but they do not.',
    },
  },
  'mount-worn': {
    name: 'Worn engine mount',
    part: 'engine-mounts',
    what: 'The rubber is cracked or soft and passes engine shaking into the body.',
    notice: 'Vibration in the seat and steering wheel when standing in D. Often gone in N.',
    demo: {
      ...DRIVING,
      throttle: 0,
      brake: 0.5,
      flows: ['power'],
      watch:
        'The engine rocks more than before, drawn larger than real. Select N and compare the shaking.',
    },
  },
  'thermostat-open': {
    name: 'Thermostat stuck open',
    part: 'thermostat',
    what: 'The valve does not close fully, so coolant visits the radiator even when it is cold.',
    notice: 'Slow warm-up, weak cabin heat, and more fuel used.',
    demo: {
      warm: false,
      ambient: 0,
      selector: 'D',
      brake: 0,
      throttle: 0.2,
      lead: 900,
      flows: ['coolant'],
      watch: 'After 15 minutes of driving, the engine is still not warm.',
    },
  },
  'thermostat-closed': {
    name: 'Thermostat stuck closed',
    part: 'thermostat',
    what: 'The valve does not open, so hot coolant cannot reach the radiator.',
    notice: 'The temperature climbs quickly. Stop and switch off, or the engine can be ruined.',
    demo: {
      ...DRIVING,
      throttle: 0.3,
      lead: 20,
      flows: ['coolant'],
      watch: 'Coolant only circles inside the engine. It overheats within about a minute.',
    },
  },
  'coolant-low': {
    name: 'Low coolant',
    part: 'radiator',
    what: 'Coolant leaked out. The pump moves mostly air and steam, which carry little heat.',
    notice: 'The temperature climbs, the heater blows cold. Stop and switch off.',
    demo: {
      ...DRIVING,
      throttle: 0.3,
      lead: 100,
      flows: ['coolant'],
      watch: 'The thermostat opens fully, but the heat does not reach the radiator.',
    },
  },
  'fan-dead': {
    name: 'Cooling fan does not run',
    part: 'cooling-fan',
    what: 'The fan motor or its relay is dead, so nothing pulls air through the radiator.',
    notice: 'The temperature climbs while standing or crawling, and falls when you drive faster.',
    demo: {
      warm: true,
      ambient: 38,
      selector: 'D',
      brake: 0.5,
      throttle: 0,
      lead: 660,
      flows: ['coolant'],
      watch:
        'A hot day in a traffic jam. The fan should start at 98 °C and does not. Then drive: moving air cools the engine again.',
    },
  },
  'intake-leak': {
    name: 'Air leak at the intake',
    part: 'intake-manifold',
    what: 'A cracked hose lets in air behind the throttle. Nobody counts it, so no fuel is added for it.',
    notice: 'Engine speed goes up and down at idle. Better while driving.',
    code: 'P0171',
    demo: {
      warm: true,
      ambient: 20,
      selector: 'P',
      brake: 0,
      throttle: 0,
      flows: ['air', 'fuel'],
      watch:
        'The extra air raises engine speed until the computer cuts the fuel. Speed falls, fuel comes back, and it starts again.',
    },
  },
  'oil-low': {
    name: 'Low oil',
    part: 'oil-pan',
    what: 'The level is so low that the pump sucks air. The bearings lose their oil film.',
    notice: 'The oil light stays on or flickers at idle. Switch off at once.',
    demo: {
      warm: true,
      ambient: 20,
      selector: 'P',
      brake: 0,
      throttle: 0,
      flows: ['oil'],
      watch:
        'The oil light is on although the engine runs. Give gas: the light goes off, but the pressure is still far too low.',
    },
  },
  'battery-weak': {
    name: 'Weak battery',
    part: 'battery',
    what: 'An old battery cannot give the starter enough current, above all in the cold.',
    notice: 'Slow cranking, dim lights, clicking, or no start on a cold morning.',
    demo: {
      warm: false,
      ambient: -20,
      selector: 'P',
      brake: 0,
      throttle: 0,
      starting: true,
      flows: [],
      watch: 'Voltage drops deeply and the starter is too weak. Start again to repeat it.',
    },
  },
  'alternator-weak': {
    name: 'Alternator does not charge',
    part: 'alternator',
    what: 'The alternator gives no current, so spark, fuel pump and lights empty the battery.',
    notice: 'The battery light stays on. Later the lights fade and the engine dies while driving.',
    demo: {
      ...STEADY,
      lead: 10,
      flows: [],
      watch:
        'The voltage should be about 14 V. It sinks instead, and after two to three minutes here the engine dies. A real battery lasts longer.',
    },
  },
  'starter-worn': {
    name: 'Worn starter motor',
    part: 'starter',
    what: 'Its contacts are burnt, so it is too weak to turn the engine.',
    notice: 'A click, or very slow turning, while the lights stay bright.',
    demo: {
      warm: false,
      ambient: 20,
      selector: 'P',
      brake: 0,
      throttle: 0,
      starting: true,
      flows: [],
      watch:
        'The voltage stays high, so the battery is good. With a weak battery it would drop deeply. Start again to repeat it.',
    },
  },
  'pads-worn': {
    name: 'Worn front brake pads',
    part: 'front-brakes',
    what: 'The lining is used up. Bare steel presses on the disc, which grips badly and cuts into it.',
    notice: 'First a high squeal, then grinding, and a longer way to stop.',
    demo: {
      ...BRAKING,
      from: 70,
      brake: 0.4,
      watch:
        'Same pedal, same pressure, but the car slows down less. Compare the pads: almost nothing is left between steel and disc.',
    },
  },
  'disc-warped': {
    name: 'Uneven brake disc',
    part: 'front-brakes',
    what: 'The disc no longer has the same thickness all around, so the pads grab harder once in every turn.',
    notice: 'The pedal and the steering wheel shake while braking, and only then.',
    demo: {
      ...BRAKING,
      from: 90,
      brake: 0.25,
      watch:
        'The disc wobbles, drawn much larger than real. Let go of the pedal while the car still rolls: the shaking stops.',
    },
  },
  'caliper-stuck': {
    name: 'Rear brake sticks',
    part: 'rear-brakes',
    what: 'Water got under the rubber boot of the left rear caliper. The shaft of the parking brake rusts and does not turn back, so the pads keep rubbing.',
    notice:
      'The car feels held back, uses more fuel, and one rear wheel is much hotter. Sometimes a burning smell.',
    demo: {
      ...STEADY,
      lead: 240,
      flows: [],
      watch:
        'Nobody brakes, but the left rear disc is hot and the right one is cold. The parking lever on the caliper stays pulled.',
    },
  },
  'park-adjuster': {
    name: 'Parking brake does not hold',
    part: 'rear-brakes',
    what: 'A part inside the rear caliper should take up the space that worn pads leave. It does not turn, so the cable pulls into nothing.',
    notice: 'The lever comes up further and further, and the car can roll away on a slope.',
    demo: {
      ...DRIVING,
      selector: 'N',
      throttle: 0,
      slope: 8,
      parkingBrake: true,
      flows: [],
      watch:
        'The road goes up 8%. The parking brake is on, but the car rolls back slowly. Press the brake to stop it. In P it would stand, so always use both.',
    },
  },
  'brake-fluid-old': {
    name: 'Old brake fluid boils',
    part: 'brake-lines',
    what: 'Over the years the fluid took up water, which boils sooner. Steam bubbles can be squeezed, fluid cannot.',
    notice: 'After a long way downhill, the pedal suddenly goes down far and does very little.',
    demo: {
      ...BRAKING,
      from: 70,
      slope: -7,
      hotBrakes: 380,
      brake: 0.35,
      watch:
        'The brakes are hot from a mountain road. The fluid is above its boiling point, so the foot only squeezes bubbles. New fluid would stand this heat.',
    },
  },
  'brake-leak': {
    name: 'Brake hose leaks',
    part: 'brake-lines',
    what: 'A hose is cracked. Each press pushes fluid out, until one of the two halves of the system is empty.',
    notice: 'The red brake light comes on, the pedal sinks, and the car stops badly.',
    demo: {
      ...BRAKING,
      from: 90,
      brake: 0.35,
      watch:
        'The pressure drops to half while the pedal is held. Two separate halves are built in for exactly this: the other half still stops the car.',
    },
  },
  'booster-leak': {
    name: 'Brake booster does not help',
    part: 'brake-booster',
    what: 'The rubber wall inside the booster is torn, so it cannot hold a vacuum. Only your foot pushes.',
    notice: 'The pedal is very hard and the car hardly slows down. Often a hiss from the pedals.',
    demo: {
      ...BRAKING,
      from: 60,
      brake: 0.4,
      watch:
        'The foot pushes as hard as before, but makes only a quarter of the pressure. In a real car: press with all your strength.',
    },
  },
  'eps-dead': {
    name: 'Power steering does not help',
    part: 'steering-column',
    what: 'The electric motor on the steering column gets no current, or its computer switched it off. The steel shaft still joins your hands with the wheels.',
    notice:
      'The steering lamp comes on and the steering wheel is suddenly heavy, above all when parking.',
    demo: {
      ...DRIVING,
      throttle: 0,
      brake: 0.5,
      steer: 0.8,
      flows: [],
      watch:
        'The car stands and you turn the wheel. It needs more than 100 N instead of about 20. Drive a little: rolling tires turn much more easily.',
    },
  },
  'tie-rod-worn': {
    name: 'Loose tie rod end',
    part: 'steering-rack',
    what: 'The ball at the end of a tie rod has worn its socket, so there is a gap. The road pushes the wheels from one end of the gap to the other.',
    notice:
      'The car wanders and needs small corrections all the time. Knocks when you turn at a stop.',
    demo: {
      ...STEADY,
      from: 50,
      flows: [],
      watch:
        'The steering wheel stands still, but the left front wheel does not. It is drawn moving more than in a real car. If the ball ever comes out, the wheel is no longer steered.',
    },
  },
  'shocks-worn': {
    name: 'Worn front shock absorbers',
    part: 'front-suspension',
    what: 'The oil inside no longer slows the movement, because it leaked out or its valves are worn.',
    notice:
      'After a bump, the nose goes up and down several times. The tires lose touch with the road.',
    demo: {
      ...STEADY,
      from: 40,
      bumpy: true,
      flows: [],
      watch:
        'A good shock absorber stops the movement after about one swing. Here the car keeps bouncing until the next bump.',
    },
  },
  'stabilizer-link': {
    name: 'Worn stabilizer link',
    part: 'stabilizer-bars',
    what: 'The small rod between the bar and the strut is loose. It knocks, and the bar no longer holds the body level.',
    notice: 'Knocking from the front on small bumps at low speed. The car leans more in bends.',
    demo: {
      ...STEADY,
      from: 30,
      throttle: 0.15,
      bumpy: true,
      flows: [],
      watch:
        'The front bar does not turn with the wheels any more. It knocks most when only one wheel meets a bump.',
    },
  },
  'cross-member-rust': {
    name: 'Rusty front cross member',
    part: 'cross-member',
    what: 'Road salt has eaten the steel from inside and outside, where the left lower arm is held. The arm can move, and one day it can come off.',
    notice:
      'The recall names no warning. A clunk, or a car that pulls to one side while braking, would come very late.',
    demo: {
      ...BRAKING,
      from: 60,
      brake: 0.45,
      flows: [],
      watch:
        'Braking pushes the front wheels back. The left arm gives way, so that wheel turns by itself and the car pulls to the left. Drawn larger than real.',
    },
  },
  'wheel-bearing': {
    name: 'Worn wheel bearing',
    part: 'wheel-hubs',
    what: 'The steel balls inside the left front hub have worn pits into their track.',
    notice:
      'A hum that rises with road speed and does not follow engine speed. Often louder in bends.',
    demo: {
      ...DRIVING,
      throttle: 0.35,
      from: 80,
      steer: 0.04,
      flows: [],
      watch:
        'In a bend to the right, the weight moves to the left wheels, so the left bearing hums louder. Steer to the left and it gets quieter.',
    },
  },
  'wheel-unbalanced': {
    name: 'Wheel out of balance',
    part: 'wheels',
    what: 'A balance weight fell off, so one side of the wheel is heavier. It pushes the wheel once in every turn.',
    notice: 'The steering wheel shakes in one range of speed, often around 100 km/h (60 mph).',
    demo: {
      ...DRIVING,
      throttle: 0.4,
      from: 98,
      flows: [],
      watch:
        'At this speed, the pushes come exactly as fast as the wheels can swing. Go slower or faster: the shaking gets weaker. Drawn larger than real.',
    },
  },
  'tire-low': {
    name: 'Low tire',
    part: 'wheels',
    what: 'The left front tire has lost much of its air. It is flatter, rolls harder and gets hot inside.',
    notice: 'The tire lamp comes on and the car drifts to one side.',
    demo: {
      ...STEADY,
      from: 50,
      flows: [],
      watch:
        'The steering wheel is straight, but the car drifts to the left. That corner also stands a little lower.',
    },
  },
  'cv-joint-worn': {
    name: 'Worn axle joint',
    part: 'drive-shafts',
    what: 'The rollers of the inner joint have worn grooves into their tracks. They catch while the engine pulls hard.',
    notice:
      'The car shakes while you pull away, and it stops when you lift off. It feels a lot like CVT shudder. A worn outer joint clicks on full lock.',
    demo: {
      ...DRIVING,
      throttle: 0.5,
      flows: ['power'],
      watch:
        'The belt does not slip and there is no code. Lift off: the shaking stops at once. Pull away with the steering wheel fully turned to hear the clicks.',
    },
  },
  'ac-low': {
    name: 'Too little refrigerant',
    part: 'ac-lines',
    what: 'Most of the gas has leaked out through a small gap. What is left boils away too early.',
    notice:
      'The air is hardly cold, and the clutch clicks on and off every few seconds. You may feel each click as a tiny jolt at low engine speed.',
    demo: {
      ...COOLING,
      flows: ['refrigerant'],
      watch:
        'The compressor sucks the thick pipe almost empty, a switch turns it off, the pressure comes back, and it starts again.',
    },
  },
  'ac-clutch': {
    name: 'A/C clutch does not close',
    part: 'ac-compressor',
    what: 'The magnet in the pulley gets no current or is burned out.',
    notice: 'The air is never cold. Everything else works.',
    demo: {
      ...COOLING,
      flows: ['refrigerant'],
      watch:
        'The belt turns the pulley, but the copper plate in front of it stands still. Both pressures are the same.',
    },
  },
  'condenser-blocked': {
    name: 'Blocked condenser',
    part: 'condenser',
    what: 'Leaves, insects and dirt between the fins keep the air out, so the heat cannot leave.',
    notice: 'The A/C is good on the road and bad in slow traffic.',
    demo: {
      ...COOLING,
      ambient: 38,
      selector: 'D',
      brake: 0.5,
      flows: ['refrigerant'],
      watch:
        'The high pressure climbs until the compressor is switched off to protect it. Drive for a minute: the wind helps, and it gets better.',
    },
  },
  'blower-dead': {
    name: 'Cabin fan does not run',
    part: 'blower',
    what: 'The motor, its power transistor or its fuse has failed.',
    notice: 'No air from the vents, neither cold nor hot. Windows get foggy.',
    demo: {
      ...COOLING,
      flows: ['cabin-air'],
      watch:
        'The A/C button is on, but the compressor waits: without air, the cold coil would turn into a block of ice.',
    },
  },
  'cabin-filter': {
    name: 'Blocked cabin filter',
    part: 'cabin-filter',
    what: 'Years of dust and leaves fill the folds of the paper.',
    notice: 'Weak air although the fan is loud, a musty smell, foggy windows.',
    demo: {
      ...COOLING,
      flows: ['cabin-air'],
      watch:
        'The fan works as hard as before, but less than half of the air gets through. The air is cold, only much too little.',
    },
  },
  'mix-door': {
    name: 'Mixing door stuck on hot',
    part: 'climate-box',
    what: 'The small motor of the door, or its plastic gear, is broken. All air goes through the heater.',
    notice: 'Hot air although you select cold. Sometimes a clicking behind the dashboard.',
    demo: {
      ...COOLING,
      flows: ['cabin-air'],
      watch:
        'The A/C makes the air cold first, and then the heater warms it up again. All that work is wasted.',
    },
  },
  'fuel-pump-weak': {
    name: 'Weak fuel pump',
    part: 'fuel-pump',
    what: 'The pump is worn or its strainer is blocked. It is enough for idling, but not for full power.',
    notice: 'The car hesitates and pulls weakly when you ask for power. It idles normally.',
    code: 'P0171',
    demo: {
      ...DRIVING,
      throttle: 0.75,
      flows: ['fuel'],
      watch:
        'The more the engine drinks, the lower the fuel pressure falls. Each injector sprays too little, and the mixture gets too thin to push well.',
    },
  },
  'pump-fuse': {
    name: 'Fuse of the fuel pump is blown',
    part: 'engine-fuses',
    what: 'A small strip of metal has melted, so the pump gets no current.',
    notice: 'The starter turns the engine quickly, but it never runs. No hum from the back.',
    demo: {
      ...DRIVING,
      warm: false,
      selector: 'P',
      throttle: 0,
      starting: true,
      flows: ['current', 'fuel'],
      watch:
        'Battery and starter are fine. Nothing goes to the pump, so there is spark and air, but no fuel.',
    },
  },
  'ground-bad': {
    name: 'Rusty ground cable',
    part: 'main-cables',
    what: 'Rust between the cable and the metal of the car lets little current through.',
    notice:
      'Slow cranking or only a click, although the battery is good. Lights get dim when much is on.',
    demo: {
      ...DRIVING,
      warm: false,
      selector: 'P',
      throttle: 0,
      starting: true,
      lights: true,
      flows: ['current'],
      watch:
        'The battery is full, and its voltage hardly drops. The missing volts are lost at the rusty bolt, not in the starter.',
    },
  },
  'battery-drain': {
    name: 'Something empties the battery at night',
    part: 'cabin-fuses',
    what: 'A lamp, a charger or a stuck relay stays on while the car is parked.',
    notice:
      'The car does not start in the morning. After a jump start and a long drive, all is well until the next night.',
    demo: {
      ...DRIVING,
      warm: false,
      selector: 'P',
      throttle: 0,
      slept: true,
      starting: true,
      flows: ['current'],
      watch:
        'Battery, alternator and starter are all good. There is simply nothing left in the battery after a night of standing.',
    },
  },
  'headlight-out': {
    name: 'Left headlight is dark',
    part: 'lights',
    what: 'The thin wire in the bulb has burned through. Its fuse can blow too.',
    notice: 'One side of the road stays dark. Other drivers may take you for a motorcycle.',
    demo: {
      ...DRIVING,
      selector: 'P',
      throttle: 0,
      lights: true,
      flows: [],
      watch:
        'The right one has its own fuse and stays on. If a new bulb stays dark too, look at fuse 18.',
    },
  },
};

const BY_PART = new Map<PartId, FaultId[]>();
for (const id of FAULT_IDS) {
  const { part } = FAULTS[id];
  BY_PART.set(part, [...(BY_PART.get(part) ?? []), id]);
}

const NONE: readonly FaultId[] = [];
export const faultsOfPart = (part: PartId): readonly FaultId[] => BY_PART.get(part) ?? NONE;

/** True while any fault of this part is switched on. */
export const isBroken = (part: PartId, faults: Faults): boolean =>
  faultsOfPart(part).some((id) => faults[id] > 0);
