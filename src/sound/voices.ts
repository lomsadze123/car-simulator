/** Everything on the car that makes a noise of its own. */
export const VOICES = [
  /** Pulses of the exhaust, one for each cylinder that fires. */
  'exhaust',
  /** Valves, chain and the air that is sucked in. */
  'valves',
  /** Metal on metal inside the engine, without enough oil. */
  'dry',
  'starter',
  /** The switch that connects the starter. */
  'relay',
  'pump',
  'fans',
  /** Air at the vents, and the motor that blows it. */
  'vents',
  'blower',
  'compressor',
  /** Belt, pulleys and oil pump of the CVT. */
  'cvt',
  /** Belt or converter clutch rubbing. */
  'slip',
  'tires',
  /** Wheels hitting a bump. */
  'bump',
  'wind',
  'bearing',
  'pads',
  'abs',
  'joint',
  'knock',
  /** Exhaust gas puffing out of a gap. */
  'leak',
  /** Air sucked in where it should not come in. */
  'hiss',
  /** Body and seats booming along. */
  'boom',
] as const;

export type Voice = (typeof VOICES)[number];
