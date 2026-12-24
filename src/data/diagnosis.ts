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
  { id: 'standing', name: 'Standing still' },
  { id: 'starting', name: 'Starting and temperature' },
  { id: 'sounds', name: 'Sounds and spots' },
] as const;
export type SymptomGroup = (typeof SYMPTOM_GROUPS)[number]['id'];

const STOP = 'Stop safely as soon as you can and switch the engine off.';

export const SYMPTOM_IDS = [
  'light-steady',
  'light-flashing',
  'light-temperature',
  'light-oil',
  'light-battery',
  'light-cvt',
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
    part: 'cvt-case',
    what: 'The computer thinks you just moved from N to D, so it cuts engine torque for a moment.',
    urgency: 'soon',
    advice:
      'This is a safety recall: be careful when merging or turning across traffic. New CVT software ignores the lost signal. A dealer does recall work for free.',
    source: 'recallSwitch',
  },
  'cvt-fluid-low': {
    name: 'CVT fluid leaking from a hose',
    part: 'cvt-case',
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
    what: 'Too little coolant cannot carry the heat away.',
    urgency: 'stop',
    advice: 'Do not drive until it is filled and the leak is found. Check only with a cold engine.',
    source: 'practice',
  },
  'fan-dead': {
    name: 'Cooling fan does not run',
    part: 'cooling-fan',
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
    what: 'The car runs on the battery alone until it is empty.',
    urgency: 'soon',
    advice: 'The engine can stop while driving when the battery is empty. Check the belt first.',
    source: 'practice',
  },
  'starter-worn': {
    name: 'Worn starter motor',
    part: 'starter',
    what: 'It clicks or turns slowly although the battery is good.',
    urgency: 'can-wait',
    advice: 'Test battery and clamps first. They are the cause far more often.',
    source: 'practice',
  },
  'oil-low': {
    name: 'Low oil level or pressure',
    part: 'oil-pan',
    what: 'Bearings run dry and are damaged quickly.',
    urgency: 'stop',
    advice:
      'Do not restart until the level is checked. If the level is good and the light stays on, have it towed.',
    source: 'practice',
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
    how: 'Type your VIN at nhtsa.gov/recalls. Look for SR-16-005 (CVT hoses) and SR-16-006 (CVT software). The shudder campaign SC-15-003 is not a recall, so only a dealer sees it.',
    source: 'recallLookup',
    outcomes: [
      {
        id: 'open',
        name: 'A recall is open',
        effects: [to('range-switch', SOME), to('cvt-fluid-low', SOME)],
      },
      {
        id: 'none',
        name: 'Nothing open',
        effects: [to('range-switch', -4), to('cvt-fluid-low', -SOME)],
      },
    ],
  },
  'leak-look': {
    name: 'Look for fresh fluid under the front left',
    cost: 'free',
    how: 'Park overnight on clean cardboard. The CVT hoses are at the front left corner of the car.',
    careful: 'Only look from outside. Never go under a car that stands on a jack.',
    source: 'recallHoses',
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
};
