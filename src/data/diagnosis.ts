import type { FaultId } from '../sim/faults';
import type { PartId } from './parts';
import type { SourceId } from './sources';

/**
 * What the problem finder knows, as plain data. Symptoms and check results are evidence. Rules
 * say which causes each piece of evidence speaks for, and why.
 */

export const SYMPTOM_GROUPS = [
  { id: 'lights', name: 'Warning lights' },
  { id: 'codes', name: 'Stored codes' },
  { id: 'driving', name: 'While driving' },
  { id: 'braking', name: 'Brakes' },
  { id: 'steering', name: 'Steering and ride' },
  { id: 'standing', name: 'Standing still' },
  { id: 'starting', name: 'Starting and temperature' },
  { id: 'sounds', name: 'Sounds and spots' },
] as const;
export type SymptomGroup = (typeof SYMPTOM_GROUPS)[number]['id'];

const STOP = 'Stop safely as soon as you can and switch the engine off.';
const NO_STEERING = 'Do not drive until the front axle is checked. Have the car towed.';
const NO_BRAKES = 'Do not drive until the brakes are checked. Have the car towed.';

export const SYMPTOM_IDS = [
  'light-steady',
  'light-flashing',
  'light-temperature',
  'light-oil',
  'light-battery',
  'light-cvt',
  'light-brake',
  'light-steering',
  'light-tire',
  'P0421',
  'P0300',
  'P0171',
  'P0128',
  'P0776',
  'P0730',
  'P0741',
  'harsh-pull',
  'shudder-low',
  'jumps',
  'hesitation',
  'rpm-flare',
  'weak',
  'pedal-soft',
  'pedal-hard',
  'brake-pulse',
  'brake-squeal',
  'wheel-hot',
  'park-weak',
  'steer-heavy',
  'steer-loose',
  'pull-side',
  'pull-braking',
  'shake-speed',
  'clunk-bumps',
  'bouncing',
  'click-turning',
  'hum-speed',
  'shake-in-d',
  'shake-always',
  'thump',
  'rough-idle',
  'slow-crank',
  'click-no-start',
  'slow-warm',
  'overheating',
  'tick-cold',
  'drone',
  'spots',
] as const;
export type SymptomId = (typeof SYMPTOM_IDS)[number];

export interface Symptom {
  id: SymptomId;
  group: SymptomGroup;
  name: string;
  /** Shown at once, before anything else. */
  alert?: string;
}

export const SYMPTOMS: readonly Symptom[] = [
  { id: 'light-steady', group: 'lights', name: 'Check engine light, steady' },
  {
    id: 'light-flashing',
    group: 'lights',
    name: 'Check engine light, flashing',
    alert: `A flashing light means unburned fuel is ruining the catalyst now. ${STOP}`,
  },
  {
    id: 'light-temperature',
    group: 'lights',
    name: 'Temperature warning',
    alert: `The engine can be ruined within minutes. ${STOP} Never open the radiator cap while it is hot.`,
  },
  {
    id: 'light-oil',
    group: 'lights',
    name: 'Oil pressure light with the engine running',
    alert: `Without oil pressure, bearings fail quickly. ${STOP}`,
  },
  { id: 'light-battery', group: 'lights', name: 'Battery light with the engine running' },
  { id: 'light-cvt', group: 'lights', name: 'Transmission warning' },
  {
    id: 'light-brake',
    group: 'lights',
    name: 'Red brake light with the parking brake down',
    alert: `One half of the brakes may be empty. ${NO_BRAKES}`,
  },
  { id: 'light-steering', group: 'lights', name: 'Steering light' },
  { id: 'light-tire', group: 'lights', name: 'Tire pressure light' },

  { id: 'P0421', group: 'codes', name: 'P0421: warm-up catalyst works poorly' },
  { id: 'P0300', group: 'codes', name: 'P0300 to P0304: misfire' },
  { id: 'P0171', group: 'codes', name: 'P0171: too much air, too little fuel' },
  { id: 'P0128', group: 'codes', name: 'P0128: engine stays too cool' },
  { id: 'P0776', group: 'codes', name: 'P0776: CVT pressure control' },
  { id: 'P0730', group: 'codes', name: 'P0730: wrong CVT ratio' },
  { id: 'P0741', group: 'codes', name: 'P0741: converter clutch' },

  { id: 'harsh-pull', group: 'driving', name: 'Acceleration feels hard or jerky at low speed' },
  { id: 'shudder-low', group: 'driving', name: 'Vibration at low speed while accelerating' },
  { id: 'jumps', group: 'driving', name: 'Gearbox makes small jumps now and then' },
  { id: 'hesitation', group: 'driving', name: 'Car waits for a moment, then pulls' },
  { id: 'rpm-flare', group: 'driving', name: 'Engine speed jumps up, but the car does not' },
  { id: 'weak', group: 'driving', name: 'Weak pull' },

  {
    id: 'pedal-soft',
    group: 'braking',
    name: 'Brake pedal is soft or sinks',
    alert: `The brakes can fail. ${NO_BRAKES}`,
  },
  {
    id: 'pedal-hard',
    group: 'braking',
    name: 'Brake pedal is very hard, car hardly slows down',
    alert: `Press with all your strength to stop. ${NO_BRAKES}`,
  },
  { id: 'brake-pulse', group: 'braking', name: 'Pedal or steering wheel shakes while braking' },
  { id: 'brake-squeal', group: 'braking', name: 'Squeal or grinding while braking' },
  { id: 'wheel-hot', group: 'braking', name: 'One wheel gets hot, or a burning smell' },
  { id: 'park-weak', group: 'braking', name: 'Parking brake comes up far or does not hold' },

  { id: 'steer-heavy', group: 'steering', name: 'Steering wheel is suddenly heavy' },
  {
    id: 'steer-loose',
    group: 'steering',
    name: 'Steering feels loose, car wanders',
    alert: `A worn joint can come apart, and then the wheel is no longer steered. ${NO_STEERING}`,
  },
  { id: 'pull-side', group: 'steering', name: 'Car drifts to one side on a flat road' },
  {
    id: 'pull-braking',
    group: 'steering',
    name: 'Car pulls to one side while braking',
    alert: `A brake or a part that holds the wheel can be failing. ${NO_STEERING}`,
  },
  { id: 'shake-speed', group: 'steering', name: 'Steering wheel shakes at one range of speed' },
  { id: 'clunk-bumps', group: 'steering', name: 'Knocking over small bumps' },
  { id: 'bouncing', group: 'steering', name: 'Car keeps bouncing after a bump' },
  { id: 'click-turning', group: 'steering', name: 'Clicking in tight turns' },
  { id: 'hum-speed', group: 'steering', name: 'Hum that rises with road speed' },

  { id: 'shake-in-d', group: 'standing', name: 'Shaking in D that stops in N' },
  { id: 'shake-always', group: 'standing', name: 'Shaking in D and in N' },
  { id: 'thump', group: 'standing', name: 'Thump when selecting D or R' },
  { id: 'rough-idle', group: 'standing', name: 'Engine speed goes up and down' },

  { id: 'slow-crank', group: 'starting', name: 'Starter turns slowly' },
  { id: 'click-no-start', group: 'starting', name: 'Only a click, engine does not turn' },
  { id: 'slow-warm', group: 'starting', name: 'Slow to warm up, weak heater' },
  {
    id: 'overheating',
    group: 'starting',
    name: 'Temperature climbs too high',
    alert: `${STOP} Never open the radiator cap while it is hot.`,
  },

  { id: 'tick-cold', group: 'sounds', name: 'Ticking when cold that fades when warm' },
  { id: 'drone', group: 'sounds', name: 'Loud exhaust' },
  { id: 'spots', group: 'sounds', name: 'Fresh fluid spots under the car' },
];

export const CAUSE_IDS = [
  'cvt-pressure',
  'range-switch',
  'cvt-fluid-low',
  'mount-worn',
  'misfire',
  'cv-joint-worn',
  'belt-worn',
  'converter',
  'exhaust-leak',
  'rear-o2-bad',
  'catalyst-worn',
  'intake-leak',
  'thermostat-open',
  'coolant-low',
  'fan-dead',
  'thermostat-closed',
  'battery-weak',
  'alternator-weak',
  'starter-worn',
  'oil-low',
  'caliper-stuck',
  'park-adjuster',
  'brake-fluid-old',
  'pads-worn',
  'disc-warped',
  'brake-leak',
  'booster-leak',
  'tire-low',
  'wheel-unbalanced',
  'stabilizer-link',
  'tie-rod-worn',
  'shocks-worn',
  'wheel-bearing',
  'eps-dead',
  'cross-member-rust',
] as const;
export type CauseId = (typeof CAUSE_IDS)[number];

export type Urgency = 'stop' | 'soon' | 'can-wait';

export interface Cause {
  name: string;
  part: PartId;
  /** The simulation can play it. */
  fault?: FaultId;
  /** What happens in the car. */
  what: string;
  urgency: Urgency;
  /** What to do about it, and what not to. */
  advice: string;
  source: SourceId;
}

/** Listed so that of two equal causes, the one that is cheaper to deal with comes first. */
export const CAUSES: Record<CauseId, Cause> = {
  'cvt-pressure': {
    name: 'CVT pressure control',
    part: 'valve-body',
    fault: 'cvt-pressure-slow',
    what: 'Software lets the belt pressure swing. The belt slips for a moment, then grabs.',
    urgency: 'soon',
    advice:
      'Pull away gently until it is checked: driving on with shudder can damage the belt. A dealer updates the software first. Do not agree to a new CVT before that.',
    source: 'shudderCampaign',
  },
  'range-switch': {
    name: 'Gear selector switch loses its signal',
    part: 'range-switch',
    fault: 'range-switch',
    what: 'The computer thinks you just moved from N to D, so it cuts engine torque for a moment.',
    urgency: 'soon',
    advice:
      'This is a safety recall: be careful when merging or turning across traffic. New CVT software ignores the lost signal. A dealer does recall work for free.',
    source: 'recallSwitch',
  },
  'cvt-fluid-low': {
    name: 'CVT fluid leaking from a hose',
    part: 'cvt-hoses',
    fault: 'cvt-fluid-low',
    what: 'A hose clamp may have been left open at the factory. With little fluid, the car can shake and then lose drive.',
    urgency: 'soon',
    advice:
      'This is a safety recall. Fresh fluid under the car: do not drive, have it towed. A dealer checks the clamps for free.',
    source: 'recallHoses',
  },
  'mount-worn': {
    name: 'Worn engine or CVT mount',
    part: 'engine-mounts',
    fault: 'mount-worn',
    what: 'Cracked rubber lets normal engine shaking into the cabin.',
    urgency: 'can-wait',
    advice: 'Uncomfortable, but rarely dangerous. Replace only the mount that is really cracked.',
    source: 'practice',
  },
  misfire: {
    name: 'Misfire',
    part: 'ignition-coils',
    fault: 'misfire',
    what: 'One cylinder does not burn its fuel. The engine shakes and the fuel burns in the catalyst.',
    urgency: 'soon',
    advice:
      'Fix it before anything on the catalyst, because it can ruin a new one too. Spark plugs and coils come first.',
    source: 'catalystGuide',
  },
  'cv-joint-worn': {
    name: 'Worn axle joint',
    part: 'drive-shafts',
    fault: 'cv-joint-worn',
    what: 'The rollers inside a drive shaft joint catch in worn grooves while the engine pulls.',
    urgency: 'soon',
    advice:
      'It feels a lot like CVT shudder, but a drive shaft costs far less than a CVT. Have both shafts checked before anyone opens the transmission.',
    source: 'practice',
  },
  'belt-worn': {
    name: 'Worn CVT belt or pulleys',
    part: 'cvt-pulleys',
    fault: 'belt-worn',
    what: 'The steel belt slips when the engine pulls hard, and each slip wears it more.',
    urgency: 'soon',
    advice:
      'This is the expensive one. Ask for proof: a recorded test drive and camera pictures of the belt. Mitsubishi must approve a new CVT first.',
    source: 'shudderBulletin',
  },
  converter: {
    name: 'Torque converter clutch shudders',
    part: 'torque-converter',
    fault: 'converter-shudder',
    what: 'The clutch that locks the converter slips and grabs at light throttle.',
    urgency: 'soon',
    advice: 'Have the CVT fluid and software checked before anyone opens the transmission.',
    source: 'practice',
  },
  'exhaust-leak': {
    name: 'Exhaust leak near the catalyst',
    part: 'exhaust-pipe',
    fault: 'exhaust-leak',
    what: 'Outside air gets in and confuses the rear oxygen sensor.',
    urgency: 'soon',
    advice:
      'Must be repaired before the catalyst can be judged. If you smell exhaust inside, open the windows and have it fixed now.',
    source: 'catalystGuide',
  },
  'rear-o2-bad': {
    name: 'Bad rear oxygen sensor or wiring',
    part: 'o2-downstream',
    fault: 'rear-o2-bad',
    what: 'The sensor reports swings that are not there.',
    urgency: 'can-wait',
    advice: 'Test it before you replace it. A new sensor costs far less than a catalyst.',
    source: 'catalystGuide',
  },
  'catalyst-worn': {
    name: 'Worn warm-up catalyst',
    part: 'catalyst',
    fault: 'catalyst-worn',
    what: 'It can no longer store oxygen and clean the gas.',
    urgency: 'can-wait',
    advice:
      'Replace it last, after leak, sensor and misfire are ruled out. Otherwise the code can return with a new one.',
    source: 'catalystGuide',
  },
  'intake-leak': {
    name: 'Air leak at the intake',
    part: 'intake-manifold',
    fault: 'intake-leak',
    what: 'Air gets in that the computer did not measure, so the mixture has too little fuel.',
    urgency: 'can-wait',
    advice: 'Often only a cracked hose or a loose clamp.',
    source: 'practice',
  },
  'thermostat-open': {
    name: 'Thermostat stuck open',
    part: 'thermostat',
    fault: 'thermostat-open',
    what: 'Coolant always visits the radiator, so the engine never gets properly warm.',
    urgency: 'can-wait',
    advice: 'Costs fuel and wears the engine slowly. The part itself is cheap.',
    source: 'practice',
  },
  'coolant-low': {
    name: 'Low coolant or a leak',
    part: 'radiator',
    fault: 'coolant-low',
    what: 'Too little coolant cannot carry the heat away.',
    urgency: 'stop',
    advice: 'Do not drive until it is filled and the leak is found. Check only with a cold engine.',
    source: 'practice',
  },
  'fan-dead': {
    name: 'Cooling fan does not run',
    part: 'cooling-fan',
    fault: 'fan-dead',
    what: 'In slow traffic, nothing pulls air through the radiator.',
    urgency: 'stop',
    advice:
      'Temperature drops while driving fast and climbs in traffic. Avoid traffic until fixed.',
    source: 'practice',
  },
  'thermostat-closed': {
    name: 'Thermostat stuck closed',
    part: 'thermostat',
    fault: 'thermostat-closed',
    what: 'Hot coolant cannot reach the radiator.',
    urgency: 'stop',
    advice: 'Do not drive. An overheated engine costs far more than a thermostat.',
    source: 'practice',
  },
  'battery-weak': {
    name: 'Weak battery',
    part: 'battery',
    fault: 'battery-weak',
    what: 'It cannot give the starter enough current, above all in the cold.',
    urgency: 'can-wait',
    advice: 'Clean and tighten its clamps first. It may leave you stranded on a cold morning.',
    source: 'practice',
  },
  'alternator-weak': {
    name: 'Alternator does not charge',
    part: 'alternator',
    fault: 'alternator-weak',
    what: 'The car runs on the battery alone until it is empty.',
    urgency: 'soon',
    advice: 'The engine can stop while driving when the battery is empty. Check the belt first.',
    source: 'practice',
  },
  'starter-worn': {
    name: 'Worn starter motor',
    part: 'starter',
    fault: 'starter-worn',
    what: 'It clicks or turns slowly although the battery is good.',
    urgency: 'can-wait',
    advice: 'Test battery and clamps first. They are the cause far more often.',
    source: 'practice',
  },
  'oil-low': {
    name: 'Low oil level or pressure',
    part: 'oil-pan',
    fault: 'oil-low',
    what: 'Bearings run dry and are damaged quickly.',
    urgency: 'stop',
    advice:
      'Do not restart until the level is checked. If the level is good and the light stays on, have it towed.',
    source: 'practice',
  },
  'caliper-stuck': {
    name: 'Rear brake caliper sticks',
    part: 'rear-brakes',
    fault: 'caliper-stuck',
    what: 'Water got into the caliper and its parking brake shaft rusts. The pads keep rubbing on the disc.',
    urgency: 'soon',
    advice:
      'This is safety recall SR-18-002 for cars built from July 2012 to November 2015. A dealer checks both calipers for free. Do not pay for new ones before that.',
    source: 'recallCaliper',
  },
  'park-adjuster': {
    name: 'Parking brake does not adjust itself',
    part: 'rear-brakes',
    fault: 'park-adjuster',
    what: 'A scratched part in the rear caliper no longer takes up the space that worn pads leave.',
    urgency: 'soon',
    advice:
      'Part of safety recall SR-18-002 for cars built from 9 August 2014. Until it is checked, park on flat ground, in P, with the lever up.',
    source: 'recallCaliper',
  },
  'brake-fluid-old': {
    name: 'Old brake fluid',
    part: 'brake-lines',
    fault: 'brake-fluid-old',
    what: 'The fluid took up water. In hot brakes it boils, and the pedal goes soft.',
    urgency: 'soon',
    advice:
      'Fresh DOT 4 fluid is one of the cheapest brake jobs. Until then, go down long hills slowly, so that the brakes stay cool.',
    source: 'fluidStandard',
  },
  'pads-worn': {
    name: 'Worn front brake pads',
    part: 'front-brakes',
    fault: 'pads-worn',
    what: 'The lining is used up. A small tab squeals first, then steel grinds on the disc.',
    urgency: 'soon',
    advice:
      'Squeal: replace the pads soon. Grinding: do it now, because each stop cuts into the disc.',
    source: 'practice',
  },
  'disc-warped': {
    name: 'Uneven front brake disc',
    part: 'front-brakes',
    fault: 'disc-warped',
    what: 'The thickness of the disc changes around its edge, so the brake grabs once in every turn.',
    urgency: 'can-wait',
    advice:
      'Have the disc measured before you buy one. Rust or old pad material can feel the same.',
    source: 'practice',
  },
  'brake-leak': {
    name: 'Brake fluid leaks',
    part: 'brake-lines',
    fault: 'brake-leak',
    what: 'A hose, a pipe or a seal lets fluid out. When one half is empty, only half of the brakes work.',
    urgency: 'stop',
    advice: 'Do not drive, and do not just fill it up. Have it towed and the leak repaired.',
    source: 'practice',
  },
  'booster-leak': {
    name: 'Brake booster does not help',
    part: 'brake-booster',
    fault: 'booster-leak',
    what: 'The booster or its vacuum hose leaks, so only your foot pushes.',
    urgency: 'stop',
    advice: 'Do not drive. Have the vacuum hose checked first: it is far cheaper than the booster.',
    source: 'practice',
  },
  'tire-low': {
    name: 'Low tire',
    part: 'wheels',
    fault: 'tire-low',
    what: 'One tire has lost air. It gets hot inside and can burst at speed.',
    urgency: 'soon',
    advice:
      'Fill it before you drive on. If it is low again after a few days, look for a nail. Most tires can be repaired.',
    source: 'practice',
  },
  'wheel-unbalanced': {
    name: 'Wheel out of balance',
    part: 'wheels',
    fault: 'wheel-unbalanced',
    what: 'One side of a wheel is heavier, and pushes once in every turn.',
    urgency: 'can-wait',
    advice: 'Balancing is cheap. Clean mud or snow out of the wheels first: that alone can do it.',
    source: 'practice',
  },
  'stabilizer-link': {
    name: 'Worn stabilizer link',
    part: 'stabilizer-bars',
    fault: 'stabilizer-link',
    what: 'The small rod between bar and strut is loose and knocks.',
    urgency: 'can-wait',
    advice: 'A cheap part. Replace it on both sides, because the other one is just as old.',
    source: 'practice',
  },
  'tie-rod-worn': {
    name: 'Loose tie rod end',
    part: 'steering-rack',
    fault: 'tie-rod-worn',
    what: 'The ball joint that steers the wheel has a gap. In the worst case it comes apart.',
    urgency: 'stop',
    advice:
      'Do not drive until it is checked. The wheels must be aligned after the repair, or the new tires wear out quickly.',
    source: 'practice',
  },
  'shocks-worn': {
    name: 'Worn shock absorbers',
    part: 'front-suspension',
    fault: 'shocks-worn',
    what: 'They no longer stop the bouncing, so the tires lose touch with the road.',
    urgency: 'soon',
    advice:
      'The way to stop gets longer on a rough road. Always replace both sides of one axle. A thin film of oil alone is no proof.',
    source: 'practice',
  },
  'wheel-bearing': {
    name: 'Worn wheel bearing',
    part: 'wheel-hubs',
    fault: 'wheel-bearing',
    what: 'The steel balls inside the hub run over worn spots.',
    urgency: 'soon',
    advice:
      'Have it done within weeks, not months. Swap the tires front to back first: uneven tires make the same sound.',
    source: 'practice',
  },
  'eps-dead': {
    name: 'Power steering motor or its computer',
    part: 'steering-column',
    fault: 'eps-dead',
    what: 'The electric motor on the steering column no longer helps.',
    urgency: 'soon',
    advice:
      'You can still steer, with much more force. Have battery and charging tested first: low voltage switches the motor off too. Mitsubishi replaces motor and computer together.',
    source: 'steeringBulletin',
  },
  'cross-member-rust': {
    name: 'Rusty front cross member',
    part: 'cross-member',
    fault: 'cross-member-rust',
    what: 'Rust weakens the frame that holds the lower arms. An arm can come off while you drive.',
    urgency: 'stop',
    advice:
      'Safety recalls SR-20-003 and SR-21-001 cover cars that were ever registered in a state with salted winter roads. A dealer protects or replaces it for free. If you see deep rust or holes, do not drive.',
    source: 'recallCrossMember',
  },
};

/** How much a piece of evidence counts. The levels in `rank.ts` are built on these. */
const STRONG = 6;
const CODE = 3;
const SOME = 2;
const LITTLE = 1;

export const RULES: readonly (readonly [SymptomId, CauseId, number, string])[] = [
  [
    'shudder-low',
    'cvt-pressure',
    STRONG,
    'Mitsubishi describes this shudder at 10 to 40 mph on this car.',
  ],
  ['shudder-low', 'cvt-fluid-low', SOME, 'The recall says the car may start to vibrate slightly.'],
  ['shudder-low', 'mount-worn', SOME, 'Worn rubber lets low-rpm shaking into the cabin.'],
  ['shudder-low', 'misfire', SOME, 'A misfire shakes most at low rpm under load.'],
  ['shudder-low', 'belt-worn', SOME, 'A slipping belt feels like shudder.'],
  ['shudder-low', 'converter', SOME, 'The converter clutch locks at these speeds.'],
  ['harsh-pull', 'cvt-pressure', SOME, 'A belt that slips and grabs makes the pull uneven.'],
  ['harsh-pull', 'range-switch', SOME, 'Torque is cut and comes back while you pull away.'],
  ['harsh-pull', 'mount-worn', LITTLE, 'The engine jumps against its mounts when torque rises.'],
  ['jumps', 'cvt-pressure', SOME, 'Each short slip ends with a small jump.'],
  ['jumps', 'range-switch', SOME, 'The lost signal comes only now and then, like your jumps.'],
  ['jumps', 'cvt-fluid-low', LITTLE, 'Low fluid makes the pressure drop for moments.'],
  ['jumps', 'belt-worn', LITTLE, 'A worn belt can slip for a moment.'],
  ['hesitation', 'range-switch', STRONG, 'The recall describes exactly this hesitation.'],
  ['hesitation', 'cvt-pressure', LITTLE, 'Late pressure can also delay the pull.'],
  ['rpm-flare', 'belt-worn', STRONG, 'Engine speed without road speed means something slips.'],
  ['rpm-flare', 'cvt-pressure', STRONG, 'The shudder campaign also describes rising rpm.'],
  ['rpm-flare', 'cvt-fluid-low', SOME, 'Low fluid lets clutches and belt slip.'],
  ['light-cvt', 'cvt-fluid-low', STRONG, 'Low CVT pressure turns on a warning, says the recall.'],
  ['light-cvt', 'cvt-pressure', SOME, 'Pressure faults can turn on this warning.'],
  ['P0776', 'cvt-pressure', STRONG, 'The code is about exactly this pressure control.'],
  ['P0776', 'belt-worn', SOME, 'Belt damage often comes with this code.'],
  ['P0776', 'cvt-fluid-low', SOME, 'Low fluid also upsets the pressure.'],
  ['P0730', 'belt-worn', STRONG, 'Pulley speeds do not match: the belt slips.'],
  ['P0730', 'cvt-pressure', SOME, 'Wrong pressure can also make the ratio drift.'],
  ['P0741', 'converter', STRONG, 'The code is about exactly this clutch.'],

  ['P0421', 'misfire', SOME, 'A misfire upsets this test and damages the catalyst.'],
  ['P0421', 'exhaust-leak', CODE, 'A leak near the catalyst can set this code.'],
  ['P0421', 'rear-o2-bad', CODE, 'The code relies on this one sensor.'],
  ['P0421', 'catalyst-worn', CODE, 'The code means this, but only if the other three are fine.'],
  ['light-steady', 'misfire', LITTLE, 'Many faults turn it on. The stored code tells which.'],
  ['light-steady', 'exhaust-leak', LITTLE, 'Many faults turn it on. The stored code tells which.'],
  ['light-steady', 'rear-o2-bad', LITTLE, 'Many faults turn it on. The stored code tells which.'],
  ['light-flashing', 'misfire', STRONG, 'It flashes only for a misfire that harms the catalyst.'],
  ['P0300', 'misfire', STRONG, 'The computer has counted misfires.'],
  ['shake-always', 'misfire', STRONG, 'Shaking in N too points at the engine itself.'],
  ['shake-always', 'mount-worn', SOME, 'A worn mount passes on more of it.'],
  ['shake-in-d', 'mount-worn', STRONG, 'In D the engine leans on its mounts. In N it does not.'],
  ['thump', 'mount-worn', SOME, 'The engine hits its stop when torque changes sides.'],
  ['thump', 'cvt-pressure', LITTLE, 'Wrong pressure can make D or R engage hard.'],
  ['weak', 'misfire', SOME, 'One cylinder less is a quarter of the power.'],
  ['weak', 'catalyst-worn', LITTLE, 'A blocked catalyst holds the exhaust back.'],
  ['weak', 'belt-worn', SOME, 'A slipping belt loses power.'],
  ['tick-cold', 'exhaust-leak', STRONG, 'Metal grows when warm and closes small gaps.'],
  ['drone', 'exhaust-leak', STRONG, 'Gas gets out before it reaches the muffler.'],
  ['P0171', 'intake-leak', STRONG, 'Air that was not measured makes the mixture lean.'],
  ['P0171', 'exhaust-leak', LITTLE, 'A leak before the front sensor can fake this.'],
  ['rough-idle', 'intake-leak', STRONG, 'A small leak matters most at idle.'],
  ['rough-idle', 'misfire', SOME, 'A weak cylinder makes idle uneven.'],

  ['P0128', 'thermostat-open', STRONG, 'The engine does not reach its normal temperature.'],
  ['slow-warm', 'thermostat-open', STRONG, 'Coolant visits the radiator too early.'],
  ['slow-warm', 'coolant-low', SOME, 'Air in the heater also makes it weak.'],
  ['overheating', 'coolant-low', STRONG, 'The most common reason, and the first to check.'],
  ['overheating', 'thermostat-closed', STRONG, 'Heat cannot reach the radiator.'],
  ['overheating', 'fan-dead', SOME, 'Fits if it happens only in slow traffic.'],
  ['light-temperature', 'coolant-low', STRONG, 'The most common reason, and the first to check.'],
  ['light-temperature', 'thermostat-closed', SOME, 'Heat cannot reach the radiator.'],
  ['light-temperature', 'fan-dead', SOME, 'Fits if it happens only in slow traffic.'],
  ['slow-crank', 'battery-weak', STRONG, 'The starter gets too little current.'],
  ['slow-crank', 'starter-worn', SOME, 'A worn starter also turns slowly.'],
  ['click-no-start', 'battery-weak', STRONG, 'Enough current for the click, not for the motor.'],
  ['click-no-start', 'starter-worn', SOME, 'Its contacts can be worn.'],
  ['light-battery', 'alternator-weak', STRONG, 'The light means that nothing charges.'],
  ['light-oil', 'oil-low', STRONG, 'The light means that oil pressure is missing.'],
  ['spots', 'cvt-fluid-low', SOME, 'Look at the front left, where the CVT hoses are.'],
  ['spots', 'coolant-low', SOME, 'Coolant smells sweet.'],
  ['spots', 'oil-low', SOME, 'Engine oil is brown to black.'],

  ['light-brake', 'brake-leak', STRONG, 'The light means that brake fluid is missing.'],
  ['light-brake', 'pads-worn', SOME, 'Worn pads make the fluid level sink slowly.'],
  ['pedal-soft', 'brake-leak', STRONG, 'Pressure is lost where fluid gets out.'],
  ['pedal-soft', 'brake-fluid-old', SOME, 'Fits if it happens on long hills, with hot brakes.'],
  ['pedal-hard', 'booster-leak', STRONG, 'Without the booster, only your foot pushes.'],
  ['brake-pulse', 'disc-warped', STRONG, 'The brake grabs once in every turn of the wheel.'],
  ['brake-squeal', 'pads-worn', STRONG, 'Pads have a small tab that squeals when they are thin.'],
  ['brake-squeal', 'caliper-stuck', SOME, 'Pads that always rub can squeal too.'],
  ['wheel-hot', 'caliper-stuck', STRONG, 'Pads that do not let go heat this one wheel.'],
  ['park-weak', 'park-adjuster', STRONG, 'The recall describes exactly this.'],
  ['park-weak', 'caliper-stuck', SOME, 'A rusty shaft can also make the parking brake weak.'],
  ['weak', 'caliper-stuck', SOME, 'A brake that does not let go holds the car back.'],
  ['harsh-pull', 'caliper-stuck', LITTLE, 'A brake that sticks makes pulling away heavy.'],
  ['spots', 'brake-leak', SOME, 'Look at the inner side of each wheel.'],

  ['shudder-low', 'cv-joint-worn', SOME, 'A worn joint shakes while the engine pulls hard.'],
  ['harsh-pull', 'cv-joint-worn', LITTLE, 'A joint that catches makes pulling away rough.'],
  ['click-turning', 'cv-joint-worn', STRONG, 'The outer joint bends most in tight turns.'],
  ['light-steering', 'eps-dead', STRONG, 'The light means that the motor was switched off.'],
  ['steer-heavy', 'eps-dead', STRONG, 'Without the motor, only your arms turn the wheels.'],
  ['steer-heavy', 'alternator-weak', SOME, 'With low voltage, the motor switches off.'],
  ['steer-heavy', 'tire-low', LITTLE, 'A soft tire is harder to turn.'],
  ['light-tire', 'tire-low', STRONG, 'The light means that a tire has lost air.'],
  ['pull-side', 'tire-low', STRONG, 'The most common reason, and the first to check.'],
  ['pull-side', 'caliper-stuck', SOME, 'A brake that rubs holds one side back.'],
  ['pull-side', 'tie-rod-worn', LITTLE, 'A worn joint lets one wheel point to the side.'],
  ['pull-braking', 'caliper-stuck', SOME, 'Then left and right do not brake alike.'],
  ['pull-braking', 'cross-member-rust', SOME, 'Braking pushes hard on the arms that it holds.'],
  ['pull-braking', 'brake-leak', SOME, 'A leak can take the pressure from one front wheel.'],
  ['steer-loose', 'tie-rod-worn', STRONG, 'The gap in the joint is what you feel.'],
  ['steer-loose', 'cross-member-rust', LITTLE, 'The rack is bolted to it as well.'],
  ['shake-speed', 'wheel-unbalanced', STRONG, 'Only one speed fits the swing of the wheels.'],
  ['shake-speed', 'tie-rod-worn', LITTLE, 'A loose joint lets the wheels swing further.'],
  ['bouncing', 'shocks-worn', STRONG, 'Stopping the bounce is their only job.'],
  ['clunk-bumps', 'stabilizer-link', STRONG, 'The most common knock on small bumps.'],
  ['clunk-bumps', 'shocks-worn', SOME, 'A worn strut can knock too.'],
  ['clunk-bumps', 'cross-member-rust', SOME, 'A loose arm would knock as well.'],
  ['clunk-bumps', 'tie-rod-worn', LITTLE, 'A joint with a gap can knock.'],
  ['hum-speed', 'wheel-bearing', STRONG, 'The balls run over worn spots, faster with speed.'],
];

export const CHECK_IDS = [
  'vin-lookup',
  'leak-look',
  'idle-compare',
  'rpm-watch',
  'mount-look',
  'cold-listen',
  'oil-level',
  'coolant-level',
  'fan-check',
  'battery-test',
  'wheel-heat',
  'pad-look',
  'pedal-test',
  'brake-level',
  'slope-test',
  'lift-off',
  'lock-circle',
  'tire-pressure',
  'steer-engine',
  'steer-play',
  'bounce-test',
  'hum-bend',
  'misfire-count',
  'o2-compare',
  'fuel-trims',
  'coolant-watch',
  'dealer-cvt',
  'cvt-fluid',
  'exhaust-test',
  'o2-test',
  'thermostat-test',
  'intake-test',
  'starter-test',
  'belt-camera',
  'catalyst-test',
  'brake-look',
  'fluid-test',
  'balance',
  'axle-look',
] as const;
export type CheckId = (typeof CHECK_IDS)[number];

/** `found` and `ruled out` settle a cause. A number only makes it more or less likely. */
export interface Effect {
  cause: CauseId;
  effect: number | 'found' | 'ruled out';
}

export interface Outcome {
  id: string;
  name: string;
  effects: readonly Effect[];
}

export interface Check {
  name: string;
  /** free: you, without tools. tool: you, with a cheap code reader. */
  cost: 'free' | 'tool' | 'workshop';
  how: string;
  /** What can hurt you. */
  careful?: string;
  source: SourceId;
  outcomes: readonly Outcome[];
}

const to = (cause: CauseId, effect: Effect['effect']): Effect => ({ cause, effect });

/** From cheap to expensive. The order here is the order on the screen. */
export const CHECKS: Record<CheckId, Check> = {
  'vin-lookup': {
    name: 'Look up your VIN for open recalls',
    cost: 'free',
    how: 'Type your VIN at nhtsa.gov/recalls. Look for SR-16-005 (CVT hoses), SR-16-006 (CVT software), SR-18-002 (rear brakes), and SR-20-003 or SR-21-001 (rusty front cross member). The shudder campaign SC-15-003 is not a recall, so only a dealer sees it.',
    source: 'recallLookup',
    outcomes: [
      {
        id: 'open',
        name: 'A recall is open',
        effects: [
          to('range-switch', SOME),
          to('cvt-fluid-low', SOME),
          to('caliper-stuck', SOME),
          to('park-adjuster', SOME),
          to('cross-member-rust', SOME),
        ],
      },
      {
        id: 'none',
        name: 'Nothing open',
        effects: [
          to('range-switch', -4),
          to('cvt-fluid-low', -SOME),
          to('caliper-stuck', -LITTLE),
          to('park-adjuster', -SOME),
          to('cross-member-rust', -SOME),
        ],
      },
    ],
  },
  'leak-look': {
    name: 'Look for fresh fluid under the front left',
    cost: 'free',
    how: 'Park overnight on clean cardboard. The CVT hoses are at the front left corner of the car.',
    careful: 'Only look from outside. Never go under a car that stands on a jack.',
    source: 'hoseBulletin',
    outcomes: [
      { id: 'wet', name: 'Fresh spots', effects: [to('cvt-fluid-low', 4)] },
      { id: 'dry', name: 'Dry', effects: [to('cvt-fluid-low', -LITTLE)] },
    ],
  },
  'idle-compare': {
    name: 'Compare the shaking in D and in N',
    cost: 'free',
    how: 'Warm engine, car standing, foot firmly on the brake. Feel the seat and steering wheel in D, then in N.',
    source: 'practice',
    outcomes: [
      {
        id: 'gone-in-n',
        name: 'Shakes only in D',
        effects: [to('mount-worn', STRONG), to('misfire', -LITTLE)],
      },
      {
        id: 'both',
        name: 'Shakes in both',
        effects: [to('misfire', SOME), to('mount-worn', -LITTLE)],
      },
      {
        id: 'none',
        name: 'No shaking',
        effects: [to('mount-worn', -4), to('misfire', -SOME)],
      },
    ],
  },
  'rpm-watch': {
    name: 'Watch the rpm needle when it happens',
    cost: 'free',
    how: 'Pull away gently on an empty road up to 40 mph. Let a passenger watch the needle and film it: a dealer can use the video.',
    careful: 'Not in traffic, and never watch the needle yourself while driving.',
    source: 'shudderBulletin',
    outcomes: [
      {
        id: 'jumps',
        name: 'Rpm jumps up',
        effects: [to('belt-worn', SOME), to('cvt-pressure', SOME), to('mount-worn', -SOME)],
      },
      {
        id: 'waits',
        name: 'Car waits, then pulls',
        effects: [to('range-switch', 4), to('belt-worn', -LITTLE)],
      },
      {
        id: 'steady',
        name: 'Rpm steady, car shakes',
        effects: [to('misfire', LITTLE), to('converter', LITTLE), to('belt-worn', -SOME)],
      },
    ],
  },
  'mount-look': {
    name: 'Look at the engine mounts',
    cost: 'free',
    how: 'Hood open. A helper holds the brake firmly, parking brake on, and changes slowly between D and R. Look for cracked rubber and an engine that moves a lot.',
    careful:
      'Stand beside the car, never in front of or behind it. Keep hands and clothes away from belts and fan.',
    source: 'practice',
    outcomes: [
      { id: 'cracked', name: 'Cracked, or moves a lot', effects: [to('mount-worn', 'found')] },
      { id: 'firm', name: 'Firm and whole', effects: [to('mount-worn', -4)] },
    ],
  },
  'cold-listen': {
    name: 'Listen for ticking at a cold start',
    cost: 'free',
    how: 'First start of the day, hood open. Listen at the back of the engine and under the car for two minutes. Look for black soot at the joints.',
    careful: 'Do this outdoors: exhaust gas is poisonous. Never touch the exhaust.',
    source: 'practice',
    outcomes: [
      { id: 'ticks', name: 'Ticks or soot', effects: [to('exhaust-leak', CODE)] },
      { id: 'quiet', name: 'Quiet and clean', effects: [to('exhaust-leak', -LITTLE)] },
    ],
  },
  'oil-level': {
    name: 'Check the oil level',
    cost: 'free',
    how: 'Level ground, engine off for ten minutes. Wipe the dipstick, push it in fully, read it.',
    source: 'practice',
    outcomes: [
      { id: 'low', name: 'Below the mark', effects: [to('oil-low', 'found')] },
      { id: 'good', name: 'Between the marks', effects: [to('oil-low', -SOME)] },
    ],
  },
  'coolant-level': {
    name: 'Check the coolant level',
    cost: 'free',
    how: 'Engine completely cold. Look at the marks on the coolant tank.',
    careful: 'Never open the cap on a warm engine. Hot coolant sprays out.',
    source: 'practice',
    outcomes: [
      { id: 'low', name: 'Too low', effects: [to('coolant-low', 'found')] },
      { id: 'good', name: 'Between the marks', effects: [to('coolant-low', 'ruled out')] },
    ],
  },
  'fan-check': {
    name: 'See if the cooling fan runs',
    cost: 'free',
    how: 'Engine running, A/C on. The fan behind the radiator should start.',
    careful: 'Only look. Keep hands away: the fan can start by itself.',
    source: 'practice',
    outcomes: [
      { id: 'still', name: 'Never runs', effects: [to('fan-dead', 'found')] },
      { id: 'runs', name: 'Runs', effects: [to('fan-dead', 'ruled out')] },
    ],
  },
  'battery-test': {
    name: 'Have battery and charging tested',
    cost: 'free',
    how: 'Many parts stores test both for free in a few minutes.',
    source: 'practice',
    outcomes: [
      { id: 'weak', name: 'Battery is weak', effects: [to('battery-weak', 'found')] },
      { id: 'no-charge', name: 'Does not charge', effects: [to('alternator-weak', 'found')] },
      {
        id: 'good',
        name: 'Both good',
        effects: [
          to('battery-weak', 'ruled out'),
          to('alternator-weak', 'ruled out'),
          to('starter-worn', 4),
        ],
      },
    ],
  },
  'wheel-heat': {
    name: 'Compare how warm the wheels are',
    cost: 'free',
    how: 'Drive about 15 minutes and brake as little as you can. Then hold your hand near each wheel. Compare left with right.',
    careful: 'Do not touch the wheel or the disc. A sticking brake can be hot enough to burn you.',
    source: 'recallCaliper',
    outcomes: [
      { id: 'one-hot', name: 'One is much hotter', effects: [to('caliper-stuck', 'found')] },
      { id: 'even', name: 'Left and right are alike', effects: [to('caliper-stuck', 'ruled out')] },
    ],
  },
  'pad-look': {
    name: 'Look at the front pads through the wheel',
    cost: 'free',
    how: 'Shine a light between the spokes. Next to the shiny disc you see the steel plate of the pad, and the lining between them. Less than 3 mm of lining is too little.',
    careful: 'Wait until the brakes are cold.',
    source: 'practice',
    outcomes: [
      { id: 'thin', name: 'Too thin, or deep grooves', effects: [to('pads-worn', 'found')] },
      { id: 'thick', name: 'Thick enough', effects: [to('pads-worn', -4)] },
    ],
  },
  'pedal-test': {
    name: 'Test the brake booster with your foot',
    cost: 'free',
    how: 'Engine off, in P. Press the brake five times. Keep your foot on it and start the engine.',
    source: 'practice',
    outcomes: [
      { id: 'still', name: 'Pedal does not move', effects: [to('booster-leak', 'found')] },
      { id: 'drops', name: 'Goes down a little', effects: [to('booster-leak', 'ruled out')] },
      {
        id: 'sinks',
        name: 'Sinks slowly to the floor',
        effects: [to('brake-leak', 4), to('booster-leak', 'ruled out')],
      },
    ],
  },
  'brake-level': {
    name: 'Check the brake fluid level',
    cost: 'free',
    how: 'Hood open, on level ground. The small tank is at the back of the engine bay, in front of the driver. Read it from outside, without opening it.',
    careful: 'Brake fluid eats paint. Do not spill it.',
    source: 'practice',
    outcomes: [
      { id: 'low', name: 'Below MIN', effects: [to('brake-leak', 4), to('pads-worn', SOME)] },
      { id: 'good', name: 'Between the marks', effects: [to('brake-leak', -4)] },
    ],
  },
  'slope-test': {
    name: 'Test the parking brake on a gentle slope',
    cost: 'free',
    how: 'Foot on the brake, lever up, select N. Take your foot off slowly and keep it right over the pedal.',
    careful: 'Only where nobody is around and nothing stands behind or in front of the car.',
    source: 'practice',
    outcomes: [
      {
        id: 'rolls',
        name: 'Rolls, or the lever comes up very far',
        effects: [to('park-adjuster', 4), to('caliper-stuck', SOME)],
      },
      { id: 'holds', name: 'Stands still', effects: [to('park-adjuster', 'ruled out')] },
    ],
  },
  'lift-off': {
    name: 'Lift off when the car shakes',
    cost: 'free',
    how: 'On an empty road, pull away as you do when it shakes. The moment it shakes, take your foot off the accelerator.',
    careful: 'Only with nobody behind you.',
    source: 'practice',
    outcomes: [
      {
        id: 'stops',
        name: 'Stops at once',
        effects: [to('cv-joint-worn', SOME), to('cvt-pressure', LITTLE), to('misfire', LITTLE)],
      },
      {
        id: 'goes-on',
        name: 'Goes on',
        effects: [to('cv-joint-worn', -4), to('wheel-unbalanced', SOME)],
      },
    ],
  },
  'lock-circle': {
    name: 'Drive slow circles and listen',
    cost: 'free',
    how: 'On an empty parking lot, turn the steering wheel fully to one side and pull away gently, windows open. Then do the same to the other side.',
    careful: 'At walking speed only, with nobody around.',
    source: 'practice',
    outcomes: [
      { id: 'clicks', name: 'Clicks', effects: [to('cv-joint-worn', 'found')] },
      // The inner joint can be worn although the outer one is quiet.
      { id: 'quiet', name: 'Quiet', effects: [to('cv-joint-worn', -LITTLE)] },
    ],
  },
  'tire-pressure': {
    name: 'Measure the tire pressure',
    cost: 'free',
    how: 'Cold tires, before driving. The right pressure is on the sticker in the driver door opening. Many gas stations have a gauge.',
    source: 'practice',
    outcomes: [
      { id: 'low', name: 'One is lower', effects: [to('tire-low', 'found')] },
      { id: 'good', name: 'All are right', effects: [to('tire-low', 'ruled out')] },
    ],
  },
  'steer-engine': {
    name: 'Turn the steering with engine off, then on',
    cost: 'free',
    how: 'Parked, in P, parking brake on. Try to turn the steering wheel a little. Then start the engine and do it again.',
    source: 'practice',
    outcomes: [
      { id: 'same', name: 'Heavy both times', effects: [to('eps-dead', 'found')] },
      { id: 'lighter', name: 'Much lighter with engine', effects: [to('eps-dead', 'ruled out')] },
    ],
  },
  'steer-play': {
    name: 'Feel for play in the steering wheel',
    cost: 'free',
    how: 'Parked, engine on, wheels straight. Turn the steering wheel gently from side to side while a helper watches a front wheel. The bulletin for older cars allows 16.5 mm at the rim before the wheel moves.',
    careful: 'The helper only looks and keeps hands away from the wheels.',
    source: 'steeringBulletin',
    outcomes: [
      { id: 'play', name: 'More than that, or it knocks', effects: [to('tie-rod-worn', 4)] },
      { id: 'none', name: 'Follows at once', effects: [to('tie-rod-worn', -4)] },
    ],
  },
  'bounce-test': {
    name: 'Push down each corner of the car',
    cost: 'free',
    how: 'Parked. Push one corner of the body down hard a few times, then let go and count.',
    source: 'practice',
    outcomes: [
      { id: 'bounces', name: 'Goes on bouncing', effects: [to('shocks-worn', 4)] },
      { id: 'stops', name: 'Comes up and stops', effects: [to('shocks-worn', -SOME)] },
    ],
  },
  'hum-bend': {
    name: 'Listen to the hum in long bends',
    cost: 'free',
    how: 'At a steady speed on a quiet road, listen in a long bend to the left and in one to the right. If it gets louder to the right, the left bearing is suspect.',
    source: 'practice',
    outcomes: [
      { id: 'changes', name: 'Changes in bends', effects: [to('wheel-bearing', 4)] },
      { id: 'same', name: 'Always the same', effects: [to('wheel-bearing', -SOME)] },
    ],
  },
  'misfire-count': {
    name: 'Read the misfire counters',
    cost: 'tool',
    how: 'Use a code reader that shows misfire counts (often called Mode 6). Read them right after a drive on which the car shook. Write down every other code too.',
    source: 'catalystGuide',
    outcomes: [
      {
        id: 'counts',
        name: 'One cylinder counts up',
        effects: [to('misfire', 'found'), to('catalyst-worn', -SOME)],
      },
      {
        id: 'none',
        name: 'All zero',
        effects: [to('misfire', 'ruled out'), to('catalyst-worn', LITTLE)],
      },
    ],
  },
  'o2-compare': {
    name: 'Compare both oxygen sensors',
    cost: 'tool',
    how: 'Warm engine, car standing in P, about 2,000 rpm. Show both sensors as a graph. The front one swings. The rear one should stay calm.',
    source: 'catalystGuide',
    outcomes: [
      {
        id: 'steady',
        name: 'Rear stays calm',
        effects: [to('catalyst-worn', -4), to('rear-o2-bad', -SOME), to('exhaust-leak', -SOME)],
      },
      {
        id: 'copies',
        name: 'Rear copies the front',
        effects: [to('catalyst-worn', LITTLE)],
      },
    ],
  },
  'fuel-trims': {
    name: 'Read the fuel trims',
    cost: 'tool',
    how: 'Warm engine. Read long-term fuel trim at idle, then at 2,500 rpm. An intake leak is high at idle and better at 2,500.',
    source: 'practice',
    outcomes: [
      { id: 'high-idle', name: 'High only at idle', effects: [to('intake-leak', 4)] },
      { id: 'normal', name: 'Close to zero', effects: [to('intake-leak', 'ruled out')] },
    ],
  },
  'coolant-watch': {
    name: 'Watch the coolant temperature',
    cost: 'tool',
    how: 'Read it from a cold start until 20 minutes of driving. Normal is a steady climb, then roughly 80 to 100 °C.',
    careful: 'Stop if it passes 110 °C.',
    source: 'practice',
    outcomes: [
      { id: 'cool', name: 'Stays cooler', effects: [to('thermostat-open', 'found')] },
      {
        id: 'normal',
        name: 'Normal',
        effects: [to('thermostat-open', 'ruled out'), to('thermostat-closed', 'ruled out')],
      },
      { id: 'hot', name: 'Gets too hot', effects: [to('thermostat-closed', SOME)] },
    ],
  },
  'dealer-cvt': {
    name: 'Dealer: CVT campaign, codes and software',
    cost: 'workshop',
    how: 'Ask for three things: is SC-15-003 done for this VIN, which codes are in the CVT computer, and a recorded test drive. A simple code reader often cannot read that computer.',
    source: 'shudderBulletin',
    outcomes: [
      {
        id: 'update',
        name: 'Shudder update was missing',
        effects: [to('cvt-pressure', 'found')],
      },
      {
        id: 'recall',
        name: 'SR-16-006 was missing',
        effects: [to('range-switch', 'found')],
      },
      {
        id: 'pressure',
        name: 'Pressure fault',
        effects: [to('cvt-pressure', 'found'), to('belt-worn', SOME)],
      },
      { id: 'clutch', name: 'Converter clutch', effects: [to('converter', 'found')] },
      {
        id: 'clean',
        name: 'All up to date, no fault',
        effects: [
          to('cvt-pressure', 'ruled out'),
          to('range-switch', 'ruled out'),
          to('converter', -4),
          to('belt-worn', -SOME),
        ],
      },
    ],
  },
  'cvt-fluid': {
    name: 'CVT fluid level and hose clamps',
    cost: 'workshop',
    how: 'The level depends on fluid temperature, so let a workshop do it. Ask for a look at the hose clamps too. The right fluid is CVTF-J4.',
    source: 'recallHoses',
    outcomes: [
      { id: 'low', name: 'Low or leaking', effects: [to('cvt-fluid-low', 'found')] },
      { id: 'good', name: 'Level is right', effects: [to('cvt-fluid-low', 'ruled out')] },
    ],
  },
  'exhaust-test': {
    name: 'Exhaust leak test',
    cost: 'workshop',
    how: 'A workshop blows smoke into the cold exhaust and looks where it comes out. Any leak must be fixed before the catalyst is judged.',
    source: 'catalystGuide',
    outcomes: [
      {
        id: 'leak',
        name: 'Leak found',
        effects: [
          to('exhaust-leak', 'found'),
          to('catalyst-worn', -SOME),
          to('rear-o2-bad', -SOME),
        ],
      },
      {
        id: 'tight',
        name: 'No leak',
        effects: [to('exhaust-leak', 'ruled out'), to('catalyst-worn', LITTLE)],
      },
    ],
  },
  'o2-test': {
    name: 'Test the rear oxygen sensor',
    cost: 'workshop',
    how: 'Check wiring and plug, then see whether the sensor reacts correctly to a rich and a lean mixture.',
    source: 'practice',
    outcomes: [
      {
        id: 'bad',
        name: 'Sensor or wire is bad',
        effects: [to('rear-o2-bad', 'found'), to('catalyst-worn', -SOME)],
      },
      {
        id: 'good',
        name: 'Sensor is good',
        effects: [to('rear-o2-bad', 'ruled out'), to('catalyst-worn', LITTLE)],
      },
    ],
  },
  'thermostat-test': {
    name: 'Test the thermostat',
    cost: 'workshop',
    how: 'Taken out, it should be shut when cold and open in hot water.',
    source: 'practice',
    outcomes: [
      { id: 'open', name: 'Never closes', effects: [to('thermostat-open', 'found')] },
      { id: 'closed', name: 'Never opens', effects: [to('thermostat-closed', 'found')] },
      {
        id: 'good',
        name: 'Works',
        effects: [to('thermostat-open', 'ruled out'), to('thermostat-closed', 'ruled out')],
      },
    ],
  },
  'intake-test': {
    name: 'Intake leak test',
    cost: 'workshop',
    how: 'Smoke is blown into the intake and shows every gap.',
    source: 'practice',
    outcomes: [
      { id: 'leak', name: 'Leak found', effects: [to('intake-leak', 'found')] },
      { id: 'tight', name: 'No leak', effects: [to('intake-leak', 'ruled out')] },
    ],
  },
  'starter-test': {
    name: 'Test the starter motor',
    cost: 'workshop',
    how: 'Measure voltage at the starter and the current it takes, with a good battery.',
    source: 'practice',
    outcomes: [
      { id: 'worn', name: 'Worn', effects: [to('starter-worn', 'found')] },
      { id: 'good', name: 'Good', effects: [to('starter-worn', 'ruled out')] },
    ],
  },
  'belt-camera': {
    name: 'Camera look at the CVT belt',
    cost: 'workshop',
    how: 'Only after software and fluid are right and the shudder is still there. Ask for the pictures.',
    source: 'shudderBulletin',
    outcomes: [
      { id: 'worn', name: 'Belt is damaged', effects: [to('belt-worn', 'found')] },
      { id: 'good', name: 'Belt is good', effects: [to('belt-worn', 'ruled out')] },
    ],
  },
  'catalyst-test': {
    name: 'Test the catalyst itself',
    cost: 'workshop',
    how: 'Only after leak, sensor and misfire are ruled out. Warm engine, steady rpm: compare both sensors again, and the temperature before and after the catalyst. A working one is hotter behind.',
    source: 'catalystGuide',
    outcomes: [
      { id: 'worn', name: 'Catalyst is worn', effects: [to('catalyst-worn', 'found')] },
      { id: 'good', name: 'Catalyst works', effects: [to('catalyst-worn', 'ruled out')] },
    ],
  },
  'brake-look': {
    name: 'Brake check with the wheels off',
    cost: 'workshop',
    how: 'Ask for the pad thickness of both sides, the disc thickness at several points, and whether each caliper slides and lets go. For the rear calipers, name recall SR-18-002.',
    source: 'caliperBulletin',
    outcomes: [
      { id: 'pads', name: 'Pads are used up', effects: [to('pads-worn', 'found')] },
      { id: 'disc', name: 'Disc is uneven', effects: [to('disc-warped', 'found')] },
      { id: 'sticks', name: 'A caliper sticks', effects: [to('caliper-stuck', 'found')] },
      {
        id: 'adjuster',
        name: 'Parking brake does not adjust',
        effects: [to('park-adjuster', 'found')],
      },
      { id: 'leak', name: 'Fluid leaks', effects: [to('brake-leak', 'found')] },
      {
        id: 'good',
        name: 'All good',
        effects: [
          to('pads-worn', 'ruled out'),
          to('disc-warped', 'ruled out'),
          to('caliper-stuck', 'ruled out'),
          to('park-adjuster', 'ruled out'),
          to('brake-leak', 'ruled out'),
        ],
      },
    ],
  },
  'fluid-test': {
    name: 'Measure the brake fluid',
    cost: 'workshop',
    how: 'A small tester boils a drop of the fluid or measures the water in it. It takes a minute.',
    source: 'fluidStandard',
    outcomes: [
      { id: 'old', name: 'Boils too early', effects: [to('brake-fluid-old', 'found')] },
      { id: 'good', name: 'Still good', effects: [to('brake-fluid-old', 'ruled out')] },
    ],
  },
  balance: {
    name: 'Have the wheels balanced',
    cost: 'workshop',
    how: 'A machine spins each wheel and shows where it is too heavy. Ask them to look for bent rims and uneven tires too.',
    source: 'practice',
    outcomes: [
      { id: 'off', name: 'Was out of balance', effects: [to('wheel-unbalanced', 'found')] },
      { id: 'good', name: 'Was fine', effects: [to('wheel-unbalanced', 'ruled out')] },
    ],
  },
  'axle-look': {
    name: 'Front axle check on a lift',
    cost: 'workshop',
    how: 'Ask for the cross member first, by the recall numbers SR-20-003 and SR-21-001. Then tie rods, ball joints, stabilizer links, struts, drive shaft boots, and each wheel turned by hand.',
    source: 'recallCrossMember',
    outcomes: [
      { id: 'rust', name: 'Cross member is rusty', effects: [to('cross-member-rust', 'found')] },
      { id: 'tie-rod', name: 'Tie rod is loose', effects: [to('tie-rod-worn', 'found')] },
      { id: 'link', name: 'Stabilizer link is loose', effects: [to('stabilizer-link', 'found')] },
      { id: 'strut', name: 'Strut is worn', effects: [to('shocks-worn', 'found')] },
      { id: 'bearing', name: 'Wheel bearing is rough', effects: [to('wheel-bearing', 'found')] },
      { id: 'joint', name: 'Drive shaft joint is worn', effects: [to('cv-joint-worn', 'found')] },
      {
        id: 'good',
        name: 'All good',
        effects: [
          to('cross-member-rust', 'ruled out'),
          to('tie-rod-worn', 'ruled out'),
          to('stabilizer-link', 'ruled out'),
          to('shocks-worn', 'ruled out'),
          to('wheel-bearing', 'ruled out'),
          to('cv-joint-worn', -4),
        ],
      },
    ],
  },
};
