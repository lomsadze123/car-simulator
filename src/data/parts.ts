import type { SpecId } from './specs';
import type { SystemId } from './systems';

export type ViewId = 'outside' | 'hood' | 'cabin' | 'under';

/**
 * How deep a part sits. X-ray fades `shell` most and `case` a little, so `inside` parts show:
 * those within a case, or hidden behind something from every normal side.
 */
export type Layer = 'shell' | 'case' | 'open' | 'inside';

export interface Part {
  id: string;
  name: string;
  system: SystemId;
  layer: Layer;
  /** The camera side this part is best seen from. */
  view: ViewId;
  /** What it does, in one or two sentences. */
  does: string;
  /** How it works. */
  works: string;
  /** What you notice when it fails. */
  fails: string;
  /** How to check it. */
  check: string;
  specs?: readonly SpecId[];
}

const define = <const T extends readonly Part[]>(parts: T) => parts;

export const PARTS = define([
  // Engine
  {
    id: 'engine-block',
    name: 'Engine block',
    system: 'engine',
    layer: 'case',
    view: 'hood',
    does: 'Holds the four cylinders and the crankshaft. Everything else on the engine bolts to it.',
    works:
      'Pistons slide in four smooth cylinders. Coolant and oil flow through channels in the metal around them.',
    fails: 'Deep knocking, oil use with blue smoke, or low compression in one or more cylinders.',
    check: 'Check oil level first. A compression or leak-down test shows cylinder condition.',
    specs: ['displacement', 'bore', 'stroke', 'power', 'torque'],
  },
  {
    id: 'cylinder-head',
    name: 'Cylinder head',
    system: 'engine',
    layer: 'case',
    view: 'hood',
    does: 'Closes the top of the cylinders and holds the camshafts and 16 valves.',
    works:
      'Air comes in from the front through the intake side and leaves at the back through the exhaust side.',
    fails: 'Ticking from the top of the engine, rough idle, or coolant loss with white smoke.',
    check: 'Listen when cold and warm. Valve clearance is set by tappets, not hydraulic lifters.',
    specs: ['intakeValve', 'exhaustValve'],
  },
  {
    id: 'pistons',
    name: 'Pistons and rods',
    system: 'engine',
    layer: 'inside',
    view: 'hood',
    does: 'Turn the push of burning fuel into movement.',
    works:
      'Each piston makes four strokes: it pulls air in, squeezes it, is pushed down by the burning mixture, then pushes the exhaust out. The four cylinders take turns, so one is always pushing.',
    fails: 'Knocking, blue smoke, or weak pull from one cylinder when rings or bearings wear.',
    check: 'A compression test compares the four cylinders. They should be close to each other.',
    specs: ['bore', 'stroke'],
  },
  {
    id: 'crankshaft',
    name: 'Crankshaft',
    system: 'engine',
    layer: 'inside',
    view: 'hood',
    does: 'Turns the up and down movement of the pistons into rotation.',
    works:
      'Pistons 1 and 4 move together, opposite to 2 and 3. Heavy counterweights balance them. The flat disc at the end drives the torque converter.',
    fails: 'A deep knock that gets worse under load. Stop the engine if you hear it.',
    check: 'Check oil level and pressure first. Low oil is what damages crankshaft bearings.',
    specs: ['stroke'],
  },
  {
    id: 'camshafts',
    name: 'Camshafts and MIVEC',
    system: 'engine',
    layer: 'inside',
    view: 'hood',
    does: 'Open the valves at the right moment.',
    works:
      'Egg-shaped lobes press the valves open once every two crankshaft turns. MIVEC uses oil pressure to turn each camshaft slightly ahead or back while the engine runs.',
    fails: 'Rough idle, weak pull, or camshaft timing codes when MIVEC sticks.',
    check: 'Check oil level and condition. Dirty oil blocks the small MIVEC oil valves.',
  },
  {
    id: 'valves',
    name: 'Valves and springs',
    system: 'engine',
    layer: 'inside',
    view: 'hood',
    does: 'Let air in and exhaust out, and seal the cylinder in between.',
    works:
      'Each cylinder has two larger intake valves at the front and two exhaust valves at the back. Springs push them shut again.',
    fails: 'Ticking when clearance is wrong, or a misfire when a valve no longer seals.',
    check: 'A leak-down test shows where air escapes: intake, exhaust or past the piston.',
    specs: ['intakeValve', 'exhaustValve'],
  },
  {
    id: 'timing-chain',
    name: 'Timing chain',
    system: 'engine',
    layer: 'inside',
    view: 'hood',
    does: 'Keeps the camshafts in step with the crankshaft.',
    works:
      'The camshaft wheels are twice as large as the crankshaft wheel, so the camshafts turn half as fast.',
    fails: 'Rattle for a few seconds after a cold start, or camshaft timing codes.',
    check: 'Listen near the chain cover at cold start. Old or low oil makes chain noise worse.',
  },
  {
    id: 'timing-cover',
    name: 'Timing chain cover',
    system: 'engine',
    layer: 'case',
    view: 'hood',
    does: 'Keeps oil in and dirt out around the timing chain.',
    works: 'The chain runs in oil, so the cover is sealed against the engine.',
    fails: 'Oil traces down the side of the engine near the drive belt.',
    check: 'Clean the area, drive for a few days, then look where fresh oil appears.',
  },
  {
    id: 'drive-belt',
    name: 'Drive belt and pulleys',
    system: 'engine',
    layer: 'open',
    view: 'hood',
    does: 'Drives the alternator, water pump and A/C compressor from the crankshaft.',
    works:
      'One ribbed rubber belt runs around all pulleys and takes its power from the lowest one.',
    fails: 'Squeal at start-up or in wet weather, or a battery light if it breaks.',
    check: 'With the engine off, look for cracks, shiny ribs or missing pieces.',
  },
  {
    id: 'oil-pan',
    name: 'Oil pan',
    system: 'engine',
    layer: 'open',
    view: 'under',
    does: 'Stores engine oil under the block.',
    works: 'The oil pump draws oil from here, sends it through the filter and on to moving parts.',
    fails: 'Oil spots under the car or a falling level on the dipstick.',
    check:
      'Check the dipstick on level ground. A red oil light means stop the engine straight away.',
  },
  {
    id: 'ignition-coils',
    name: 'Ignition coils and spark plugs',
    system: 'engine',
    layer: 'open',
    view: 'hood',
    does: 'Make the spark that lights the fuel, one coil for each cylinder.',
    works: 'Each coil turns battery voltage into a very high voltage that jumps the plug gap.',
    fails:
      'Shaking at idle, jerks under load, codes P0300 to P0304. A misfire can also damage the catalytic converter.',
    check: 'Read misfire counters. Swap a coil to another cylinder and see if the misfire follows.',
  },
  {
    id: 'engine-mounts',
    name: 'Engine and transmission mounts',
    system: 'engine',
    layer: 'open',
    view: 'hood',
    does: 'Hold the engine and CVT in place and keep vibration out of the cabin.',
    works: 'Rubber between metal brackets soaks up shaking and stops the engine from rocking.',
    fails: 'Vibration in the cabin at low rpm, or a thump when you move off or select a gear.',
    check:
      'Look for cracked rubber. With the brake held, watch how far the engine rocks from D to R.',
  },

  // CVT and driveline
  {
    id: 'cvt-case',
    name: 'CVT case',
    system: 'cvt',
    layer: 'case',
    view: 'hood',
    does: 'Holds the transmission that links the engine to the front wheels without fixed gears.',
    works: 'Two pulleys and a steel belt change the ratio smoothly instead of in steps.',
    fails: 'Shudder at low speed, rpm that rises without more speed, or a transmission warning.',
    check:
      'Ask a dealer to check the VIN for SR-16-006 and SC-15-003, and to scan the CVT computer.',
    specs: ['transmission', 'cvtFluid'],
  },
  {
    id: 'torque-converter',
    name: 'Torque converter',
    system: 'cvt',
    layer: 'inside',
    view: 'hood',
    does: 'Connects the engine to the CVT through fluid, so the car can stop with the engine on.',
    works:
      'Blades on the engine side throw fluid at blades on the CVT side and turn them. The stator between them sends the fluid back the right way, which adds pull at take-off. Once moving, a clutch locks both sides together to save fuel.',
    fails: 'Shudder when the clutch locks at light throttle, or code P0741.',
    check: 'Compare engine rpm with CVT input speed on a scan tool while driving steadily.',
  },
  {
    id: 'planetary',
    name: 'Forward and reverse gears',
    system: 'cvt',
    layer: 'inside',
    view: 'hood',
    does: 'Let the car drive forward, stand in neutral, or go backward.',
    works:
      'In D a clutch locks everything into one block that turns together. In R that clutch opens and a brake holds the outer ring still, so the small gears push the pulley backward. The gear arrangement shown here is an estimate.',
    fails: 'Late or hard engagement when you select D or R, or no drive in one direction only.',
    check:
      'With the brake held, count the seconds from selecting D or R to the small nudge. Over two seconds needs a pressure test.',
  },
  {
    id: 'cvt-pulleys',
    name: 'CVT belt and pulleys',
    system: 'cvt',
    layer: 'inside',
    view: 'hood',
    does: 'Set the ratio between engine speed and wheel speed.',
    works:
      'Oil pressure squeezes each pulley. One gets wider as the other gets narrower, so the belt rides higher on one and lower on the other.',
    fails:
      'Shudder at 10 to 40 mph, surging rpm, codes P0776 or P0730. A belt that keeps slipping wears itself and the pulleys.',
    check:
      'The dealer records pulley speeds and pressures on a test drive, then inspects the belt with a camera.',
    specs: ['cvtRatios'],
  },
  {
    id: 'valve-body',
    name: 'CVT valve body',
    system: 'cvt',
    layer: 'inside',
    view: 'under',
    does: 'Sends the right oil pressure to the pulleys and clutches.',
    works: 'The CVT computer drives small electric valves that raise or lower pressure.',
    fails: 'Slow pressure reaction lets the belt slip: harsh take-off, small jumps, or shudder.',
    check: 'Confirm the CVT software update was done, then compare target and real pressure.',
  },
  {
    id: 'differential',
    name: 'Final drive and differential',
    system: 'cvt',
    layer: 'inside',
    view: 'under',
    does: 'Slows the turning down about six times, which makes it stronger, and shares it between the front wheels.',
    works:
      'Two pairs of gears reduce the speed. In a corner the outer wheel travels further, and four small gears inside the differential allow the difference.',
    fails: 'Whine that follows road speed, or clunks in slow turns.',
    check: 'Look for fluid leaks at the shaft seals and listen on a slow full-lock turn.',
    specs: ['finalDrive'],
  },
  {
    id: 'drive-shafts',
    name: 'Drive shafts',
    system: 'cvt',
    layer: 'open',
    view: 'under',
    does: 'Carry power from the differential to the front wheels.',
    works: 'Joints at each end let the wheels steer and move up and down while being driven.',
    fails:
      'Clicking on full lock (outer joint), or vibration under acceleration that fades when you lift off (inner joint).',
    check: 'Look for torn rubber boots and grease thrown around the wheel.',
  },

  // Air and fuel
  {
    id: 'air-cleaner',
    name: 'Air filter box',
    system: 'air-fuel',
    layer: 'open',
    view: 'hood',
    does: 'Cleans the air going into the engine.',
    works: 'Air passes a paper filter, then a sensor that measures how much is flowing.',
    fails: 'Weak pull and more fuel used when the filter is blocked. Air leaks upset the mixture.',
    check: 'Open the box and hold the filter to light. Check the hose clamps after it.',
  },
  {
    id: 'throttle-body',
    name: 'Throttle body',
    system: 'air-fuel',
    layer: 'open',
    view: 'hood',
    does: 'Controls how much air enters the engine when you press the pedal.',
    works: 'The pedal sends a signal. A small motor turns a flap, with no cable between them.',
    fails: 'Unsteady idle, stalling, or a jerk when you first touch the pedal.',
    check: 'Look for black deposits around the flap. It may need an idle relearn after cleaning.',
  },
  {
    id: 'intake-manifold',
    name: 'Intake manifold',
    system: 'air-fuel',
    layer: 'open',
    view: 'hood',
    does: 'Splits incoming air evenly between the four cylinders.',
    works: 'Falling pistons pull air through four runners. This creates vacuum in the manifold.',
    fails: 'A leak causes hissing, high or rough idle, and lean codes such as P0171.',
    check: 'Read fuel trims at idle and at 2,500 rpm. A leak shows most at idle.',
  },
  {
    id: 'fuel-injectors',
    name: 'Fuel rail and injectors',
    system: 'air-fuel',
    layer: 'open',
    view: 'hood',
    does: 'Spray measured fuel for each cylinder.',
    works: 'The engine computer opens each injector for a few thousandths of a second.',
    fails: 'Rough idle, misfire on one cylinder, or a fuel smell.',
    check: 'Listen for even clicking at each injector and compare misfire counters.',
  },
  {
    id: 'fuel-tank',
    name: 'Fuel tank and pump',
    system: 'air-fuel',
    layer: 'open',
    view: 'under',
    does: 'Stores fuel and pushes it to the engine.',
    works: 'An electric pump inside the tank keeps the fuel line under pressure.',
    fails: 'Long cranking, or loss of power at high load when pressure drops.',
    check: 'Listen for a short hum at ignition on. A gauge confirms fuel pressure.',
  },

  // Exhaust
  {
    id: 'exhaust-manifold',
    name: 'Exhaust manifold',
    system: 'exhaust',
    layer: 'inside',
    view: 'hood',
    does: 'Collects hot gas from the four cylinders.',
    works: 'Four short pipes join into one that leads to the catalytic converter.',
    fails: 'Ticking when cold that fades as it warms: a leak. A leak here can also cause P0421.',
    check: 'With a cold engine, look for soot marks at the joints. Never touch it warm.',
  },
  {
    id: 'catalyst',
    name: 'Warm-up catalytic converter',
    system: 'exhaust',
    layer: 'inside',
    view: 'hood',
    does: 'Turns harmful exhaust gas into less harmful gas. It sits near the engine to heat up fast.',
    works:
      'Metals on a honeycomb speed up the reactions and store oxygen, so a steady signal should come out.',
    fails: 'Code P0421 when it stores too little oxygen. A blocked one makes the car weak.',
    check:
      'Replace it last. First rule out exhaust leaks, a bad rear oxygen sensor, misfires and wrong fuel mixture.',
  },
  {
    id: 'o2-upstream',
    name: 'Front oxygen sensor',
    system: 'exhaust',
    layer: 'inside',
    view: 'hood',
    does: 'Tells the engine computer if the mixture has too much or too little fuel.',
    works: 'It reads oxygen before the catalytic converter. The computer corrects fuel constantly.',
    fails: 'More fuel used, rough running, or fuel mixture codes.',
    check: 'Watch its live signal on a scan tool with the engine warm.',
  },
  {
    id: 'o2-downstream',
    name: 'Rear oxygen sensor',
    system: 'exhaust',
    layer: 'inside',
    view: 'under',
    does: 'Checks how well the catalytic converter works.',
    works: 'After a healthy converter its signal stays fairly steady.',
    fails: 'A bad sensor or wiring can set P0421 even with a good converter.',
    check:
      'Warm engine, steady 2,500 rpm: compare both sensors. If the rear copies the front, look further.',
  },
  {
    id: 'exhaust-pipe',
    name: 'Exhaust pipe and muffler',
    system: 'exhaust',
    layer: 'open',
    view: 'under',
    does: 'Carries gas to the back of the car and makes it quiet.',
    works: 'Chambers in the muffler cancel part of the sound.',
    fails: 'Loud drone, rattles from loose hangers or heat shields, or a smell in the cabin.',
    check: 'With everything cold, tap shields and hangers and look for rust holes.',
  },

  // Cooling
  {
    id: 'radiator',
    name: 'Radiator',
    system: 'cooling',
    layer: 'open',
    view: 'hood',
    does: 'Passes engine heat to the outside air.',
    works: 'Hot coolant runs through thin tubes while air passes between them.',
    fails: 'Rising temperature, sweet smell, or coolant spots under the front.',
    check: 'Check coolant level only when cold. Never open the cap on a hot engine.',
  },
  {
    id: 'cooling-fan',
    name: 'Cooling fan',
    system: 'cooling',
    layer: 'open',
    view: 'hood',
    does: 'Pulls air through the radiator when the car is slow or stopped.',
    works: 'The engine computer switches it on by temperature or when the A/C runs.',
    fails: 'Temperature climbs in traffic but drops at speed.',
    check: 'Turn on the A/C with the engine running. The fan should start. Keep hands away.',
  },
  {
    id: 'thermostat',
    name: 'Thermostat',
    system: 'cooling',
    layer: 'open',
    view: 'hood',
    does: 'Helps the engine warm up fast, then holds its temperature steady.',
    works: 'Wax inside expands with heat and opens the way to the radiator.',
    fails: 'Stuck open: slow warm-up and weak heater. Stuck closed: overheating.',
    check: 'Watch coolant temperature on a scan tool from a cold start.',
  },
  {
    id: 'water-pump',
    name: 'Water pump',
    system: 'cooling',
    layer: 'open',
    view: 'hood',
    does: 'Moves coolant around the engine.',
    works: 'The engine turns a small wheel with blades that keeps coolant flowing.',
    fails: 'Leak or whine at the belt end of the engine, or overheating.',
    check: 'Look for dried coolant marks below the pump.',
  },

  // Starting and charging
  {
    id: 'battery',
    name: 'Battery',
    system: 'electrical',
    layer: 'open',
    view: 'hood',
    does: 'Powers the starter, and the electronics while the engine is off.',
    works: 'It gives a large current for a few seconds, then the alternator refills it.',
    fails: 'Slow cranking, clicking, or odd warning lights, mostly on cold mornings.',
    check: 'Rested for some hours, a full battery reads about 12.6 V.',
  },
  {
    id: 'alternator',
    name: 'Alternator',
    system: 'electrical',
    layer: 'open',
    view: 'hood',
    does: 'Makes electricity while the engine runs.',
    works: 'The belt spins a magnet inside copper windings.',
    fails: 'Battery light, dim lamps, or a whine that follows rpm.',
    check: 'With the engine running, battery voltage is usually between 13.5 and 14.8 V.',
  },
  {
    id: 'starter',
    name: 'Starter motor',
    system: 'electrical',
    layer: 'inside',
    view: 'hood',
    does: 'Turns the engine until it runs by itself.',
    works: 'A small gear moves out, meets the large ring gear, turns it, then pulls back.',
    fails: 'One click and nothing, or grinding when you start.',
    check: 'Test the battery first. It causes most no-start problems.',
  },

  // Wheels, brakes, steering
  {
    id: 'wheels',
    name: 'Wheels and tires',
    system: 'chassis',
    layer: 'open',
    view: 'outside',
    does: 'Carry the car and pass every push, stop and turn to the road.',
    works: 'Only the front wheels are driven on this car.',
    fails: 'Vibration that grows with road speed (balance), or a hum from uneven wear.',
    check: 'Check pressure when cold, using the sticker in the driver door opening.',
  },
  {
    id: 'brakes',
    name: 'Brakes',
    system: 'chassis',
    layer: 'inside',
    view: 'under',
    does: 'Slow the car by turning movement into heat.',
    works: 'Fluid pressure from the pedal squeezes pads against the discs.',
    fails: 'Squeal, grinding, or a pulsing pedal when braking.',
    check: 'Look at pad thickness through the wheel. Grinding means have it checked now.',
  },
  {
    id: 'suspension',
    name: 'Springs and shock absorbers',
    system: 'chassis',
    layer: 'inside',
    view: 'under',
    does: 'Keep the tires on the road and the ride smooth.',
    works: 'Springs take the bump. Shock absorbers stop the bouncing afterwards.',
    fails: 'Clunks over bumps, bouncing, or uneven tire wear.',
    check: 'Look for oil on the shock absorbers and worn rubber in the links.',
  },
  {
    id: 'steering-rack',
    name: 'Steering rack',
    system: 'chassis',
    layer: 'inside',
    view: 'under',
    does: 'Turns steering wheel movement into left and right movement of the front wheels.',
    works: 'A small gear on the steering shaft slides a toothed bar sideways.',
    fails: 'Play in the wheel, knocks, or heavy steering.',
    check: 'With the car parked, rock the wheel gently and feel for a loose point.',
  },

  // Cabin
  {
    id: 'instrument-cluster',
    name: 'Instrument cluster',
    system: 'cabin',
    layer: 'inside',
    view: 'cabin',
    does: 'Shows speed, engine rpm, temperature, fuel and warning lights.',
    works: 'It gets its values from the car computers over a shared data line.',
    fails: 'A steady check engine light means a stored fault. A flashing one means stop soon.',
    check: 'All warning lights should come on briefly with the ignition, then go out.',
  },
  {
    id: 'steering-wheel',
    name: 'Steering wheel',
    system: 'cabin',
    layer: 'inside',
    view: 'cabin',
    does: 'Steers the car and holds the horn and driver airbag.',
    works: 'A shaft links it to the steering rack.',
    fails: 'Shaking at speed often comes from wheel balance. Shaking on braking, from the discs.',
    check: 'Note the speed when it shakes and if braking changes it.',
  },
  {
    id: 'shifter',
    name: 'Gear selector',
    system: 'cabin',
    layer: 'inside',
    view: 'cabin',
    does: 'Selects park, reverse, neutral or drive.',
    works: 'It tells the CVT which clutch to use. Ratio changes happen by themselves.',
    fails: 'A thump when selecting D or R can point to mounts or CVT pressure.',
    check: 'Hold the brake, move from P to D, and feel how fast and smooth it takes up.',
  },
  {
    id: 'pedals',
    name: 'Pedals',
    system: 'cabin',
    layer: 'inside',
    view: 'cabin',
    does: 'Accelerator on the right, brake on the left.',
    works: 'The accelerator is a sensor. The brake pushes fluid, helped by engine vacuum.',
    fails: 'A brake pedal that sinks or feels soft is unsafe: do not drive.',
    check: 'With the engine off, press the brake several times. It should become firm and stay up.',
  },
  {
    id: 'seats',
    name: 'Seats',
    system: 'cabin',
    layer: 'inside',
    view: 'cabin',
    does: 'Hold you in place. Vibration often reaches you here first.',
    works: 'Seat frames bolt to the floor, so shaking from the car passes through them.',
    fails:
      'Vibration in the seat but not the steering wheel often starts at the rear or the engine.',
    check: 'Notice if it changes with engine rpm or with road speed. That splits the causes.',
  },

  // Body
  {
    id: 'body-shell',
    name: 'Body',
    system: 'body',
    layer: 'shell',
    view: 'outside',
    does: 'Protects you and carries every other part.',
    works: 'Outer panels cover a welded steel frame that absorbs energy in a crash.',
    fails: 'Rattles, wind noise, or rust where paint is chipped.',
    check: 'Look at the sills and wheel arches, where dirt and salt collect.',
    specs: ['length', 'width', 'height', 'wheelbase', 'track'],
  },
  {
    id: 'hood',
    name: 'Hood',
    system: 'body',
    layer: 'shell',
    view: 'hood',
    does: 'Covers the engine bay and keeps noise and water out.',
    works: 'A latch at the front holds it, with a second catch for safety.',
    fails: 'Shaking at speed or uneven gaps when it is not fully latched.',
    check: 'Close it, then lift the front edge by hand. It must not move.',
  },
  {
    id: 'doors',
    name: 'Doors',
    system: 'body',
    layer: 'shell',
    view: 'outside',
    does: 'Let you in, and protect you from the side.',
    works: 'A steel bar inside each door takes the force of a side impact.',
    fails: 'Wind noise or water inside from worn seals, or a door that drops on its hinges.',
    check: 'Open the door halfway and lift it gently. It must not move up and down.',
  },
  {
    id: 'tailgate',
    name: 'Tailgate',
    system: 'body',
    layer: 'shell',
    view: 'outside',
    does: 'Opens the trunk.',
    works: 'Two gas struts push it up and hold it there.',
    fails: 'It sinks slowly or falls when the struts lose their gas, most often in the cold.',
    check: 'Open it halfway. It should stay or rise by itself.',
  },
  {
    id: 'lights',
    name: 'Lights',
    system: 'body',
    layer: 'shell',
    view: 'outside',
    does: 'Let you see and be seen.',
    works: 'The brake lights come on with the pedal, the white reverse lights with R.',
    fails: 'A dark lamp, or one much brighter than the other after replacing a bulb.',
    check: 'Park close to a wall in the dark and look at the reflections, brake lights too.',
  },
  {
    id: 'windows',
    name: 'Windows',
    system: 'body',
    layer: 'shell',
    view: 'outside',
    does: 'Let you see out and add stiffness to the body.',
    works: 'The windshield is two layers of glass with plastic between them.',
    fails: 'Wind noise, water inside, or a chip that starts to spread.',
    check: 'Get a small chip repaired early, before it becomes a crack.',
  },
]);

export type PartId = (typeof PARTS)[number]['id'];

const byId = new Map<string, Part>(PARTS.map((part) => [part.id, part]));

export function getPart(id: PartId): Part {
  const part = byId.get(id);
  if (!part) throw new Error(`Unknown part: ${id}`);
  return part;
}

export function partsInSystem(system: SystemId): (Part & { id: PartId })[] {
  return PARTS.filter((part) => part.system === system);
}
