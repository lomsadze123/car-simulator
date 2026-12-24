import type { PartId } from './parts';

export interface Piece {
  color: string;
  name: string;
  text: string;
}

/**
 * Parts made of pieces that move in different ways. Each piece has its own colour in 3D, and the
 * panel explains the colours. In the CVT, copper is where the power comes in from the converter.
 */
export const PIECES = {
  'torque-converter': {
    engineSide: { color: '#5b86a0', name: 'Engine side', text: 'throws the fluid' },
    cvtSide: { color: '#c07a48', name: 'CVT side', text: 'is pushed by the fluid' },
    stator: { color: '#eef1f0', name: 'Stator', text: 'sends the fluid back and adds pull' },
    lock: { color: '#5f9a7c', name: 'Lock-up clutch', text: 'moves over to join both sides' },
  },
  planetary: {
    sun: { color: '#c07a48', name: 'Sun gear', text: 'turned by the converter' },
    small: { color: '#eef1f0', name: 'Small gears', text: 'reverse the direction in R' },
    carrier: { color: '#5f9a7c', name: 'Carrier', text: 'turns the first pulley' },
    ring: { color: '#5b86a0', name: 'Ring gear', text: 'held still in R' },
  },
  'cvt-pulleys': {
    fixed: { color: '#d5dadb', name: 'Fixed half', text: 'stays in place on its shaft' },
    sliding: { color: '#5b86a0', name: 'Sliding half', text: 'moves in or out' },
    oil: { color: '#1f8a80', name: 'Oil', text: 'pushes the sliding half, darker is stronger' },
    belt: {
      color: '#c07a48',
      name: 'Steel belt',
      text: 'about 170 plates here, held by thin rings',
    },
  },
  differential: {
    first: { color: '#5b86a0', name: 'First pair of gears', text: 'slows down 2.2 times' },
    second: { color: '#c07a48', name: 'Second pair of gears', text: 'slows down 3 times' },
    inside: { color: '#eef1f0', name: 'Differential gears', text: 'share between left and right' },
  },
  'front-brakes': {
    disc: { color: '#d5dadb', name: 'Disc', text: 'turns with the wheel, more orange when hotter' },
    pads: { color: '#c07a48', name: 'Pads', text: 'squeeze the disc from both sides' },
    piston: { color: '#5f9a7c', name: 'Piston', text: 'pushed by the brake fluid' },
    caliper: { color: '#5b86a0', name: 'Caliper', text: 'slides over and pulls the outer pad' },
  },
  'rear-brakes': {
    disc: { color: '#d5dadb', name: 'Disc', text: 'turns with the wheel, more orange when hotter' },
    pads: { color: '#c07a48', name: 'Pads', text: 'squeeze the disc from both sides' },
    piston: { color: '#5f9a7c', name: 'Piston', text: 'pushed by the fluid or by the lever' },
    caliper: { color: '#5b86a0', name: 'Caliper', text: 'slides over and pulls the outer pad' },
    lever: { color: '#eef1f0', name: 'Lever', text: 'pulled by the cable of the parking brake' },
  },
  'brake-booster': {
    booster: { color: '#5b86a0', name: 'Booster', text: 'uses engine vacuum to help your foot' },
    master: { color: '#5f9a7c', name: 'Master cylinder', text: 'turns the push into pressure' },
    tank: { color: '#eef1f0', name: 'Fluid tank', text: 'check the level here, between the marks' },
  },
  'front-suspension': {
    spring: { color: '#5b86a0', name: 'Spring', text: 'takes the bump' },
    shock: { color: '#5f9a7c', name: 'Shock absorber', text: 'stops the bouncing' },
    arm: { color: '#c07a48', name: 'Lower arm', text: 'holds the wheel from below' },
    joint: { color: '#eef1f0', name: 'Ball joint', text: 'lets the wheel move and steer' },
  },
  'rear-suspension': {
    spring: { color: '#5b86a0', name: 'Spring', text: 'takes the bump' },
    shock: { color: '#5f9a7c', name: 'Shock absorber', text: 'stops the bouncing' },
    arm: { color: '#c07a48', name: 'Links', text: 'keep the wheel straight' },
  },
  'stabilizer-bars': {
    bar: { color: '#5b86a0', name: 'Bar', text: 'twists when left and right differ' },
    link: { color: '#c07a48', name: 'Links', text: 'join the bar to the wheels' },
  },
  'ac-compressor': {
    pulley: { color: '#5b86a0', name: 'Pulley', text: 'always turns with the belt' },
    clutch: { color: '#c07a48', name: 'Clutch plate', text: 'turns only when the A/C works' },
    scroll: { color: '#eef1f0', name: 'Spirals', text: 'press the gas together' },
    case: { color: '#5f9a7c', name: 'Case', text: 'bolted to the engine' },
  },
  condenser: {
    core: { color: '#5b86a0', name: 'Cooling core', text: 'hot gas turns liquid here' },
    drier: { color: '#5f9a7c', name: 'Drier', text: 'takes water out of the refrigerant' },
    sensor: { color: '#eef1f0', name: 'Pressure sensor', text: 'stops the compressor in time' },
  },
  'ac-lines': {
    hot: { color: '#c07a48', name: 'Hot gas', text: 'compressor to condenser' },
    liquid: { color: '#5f9a7c', name: 'Thin liquid pipe', text: 'condenser to valve' },
    cold: { color: '#5b86a0', name: 'Thick cold pipe', text: 'back to the compressor' },
    valve: { color: '#eef1f0', name: 'Expansion valve', text: 'here it gets ice cold' },
  },
  'climate-box': {
    cold: { color: '#5b86a0', name: 'Evaporator', text: 'the cold coil, all air goes through' },
    heater: { color: '#c07a48', name: 'Heater', text: 'hot coolant from the engine' },
    door: { color: '#eef1f0', name: 'Mixing door', text: 'moved by the temperature knob' },
    box: { color: '#5f9a7c', name: 'Box and ducts', text: 'lead the air to the vents' },
  },
  blower: {
    wheel: { color: '#c07a48', name: 'Fan wheel', text: 'throws the air outward' },
    motor: { color: '#5f9a7c', name: 'Motor', text: 'turns the wheel from below' },
    transistor: { color: '#eef1f0', name: 'Power transistor', text: 'sets the speed' },
    housing: { color: '#5b86a0', name: 'Housing', text: 'collects the air' },
  },
  'main-cables': {
    plus: { color: '#b85c3c', name: 'Plus cables', text: 'from battery and alternator' },
    ground: { color: '#39454a', name: 'Ground cables', text: 'the way back to the battery' },
  },
  'fuel-pump': {
    motor: { color: '#c07a48', name: 'Pump', text: 'an electric motor inside the fuel' },
    strainer: { color: '#eef1f0', name: 'Strainer', text: 'keeps dirt out' },
    holder: { color: '#5b86a0', name: 'Holder', text: 'hangs from the lid of the tank' },
  },
  'wheel-hubs': {
    hub: { color: '#c07a48', name: 'Hub', text: 'turns with the wheel' },
    bearing: { color: '#eef1f0', name: 'Bearing', text: 'steel balls between hub and carrier' },
    carrier: { color: '#5b86a0', name: 'Carrier', text: 'holds the bearing and does not turn' },
  },
  'steering-rack': {
    bar: { color: '#c07a48', name: 'Toothed bar', text: 'slides left and right' },
    housing: { color: '#5b86a0', name: 'Housing', text: 'bolted to the cross member' },
    rods: { color: '#5f9a7c', name: 'Tie rods', text: 'push and pull the wheels' },
  },
  'steering-column': {
    shaft: { color: '#c07a48', name: 'Shaft', text: 'turned by your hands' },
    motor: { color: '#5f9a7c', name: 'Electric motor', text: 'pushes in the same direction' },
    housing: { color: '#5b86a0', name: 'Housing', text: 'holds the gear and the sensor' },
    computer: { color: '#eef1f0', name: 'Computer', text: 'decides how much to help' },
  },
} as const satisfies Partial<Record<PartId, Record<string, Piece>>>;

export const piecesOf = (id: PartId): readonly Piece[] =>
  Object.values((PIECES as Partial<Record<PartId, Record<string, Piece>>>)[id] ?? {});
