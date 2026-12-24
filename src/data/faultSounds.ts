import type { FaultId } from '../sim/faults';
import type { Voice } from '../sound/voices';

export interface FaultSound {
  voice: Voice;
  /** Louder or quieter than on a healthy car, or changed in another way. */
  change: 'more' | 'less' | 'other';
  /** What you hear, and when. */
  hear: string;
}

/** Faults that you can hear in their demo. The others change nothing that an ear notices. */
export const FAULT_SOUNDS: Partial<Record<FaultId, FaultSound>> = {
  'exhaust-leak': {
    voice: 'leak',
    change: 'more',
    hear: 'Fast puffing or ticking under the car, in step with the engine. It gets quieter when the pipe is hot.',
  },
  misfire: {
    voice: 'exhaust',
    change: 'other',
    hear: 'The even beat of the exhaust gets a gap: every fourth beat is missing.',
  },
  'cvt-pressure-slow': {
    voice: 'slip',
    change: 'more',
    hear: 'Short rough groans from the gearbox while the car pulls away.',
  },
  'belt-worn': {
    voice: 'slip',
    change: 'more',
    hear: 'The engine howls up, and the belt rubs with a rough groan.',
  },
  'converter-shudder': {
    voice: 'slip',
    change: 'more',
    hear: 'A rough rubbing in waves at steady speed, like driving over ribs in the road.',
  },
  'mount-worn': {
    voice: 'boom',
    change: 'more',
    hear: 'A deep boom from the whole body while you stand in D. In N it gets quieter.',
  },
  'intake-leak': {
    voice: 'hiss',
    change: 'more',
    hear: 'A steady hiss at the engine, while its speed goes up and down.',
  },
  'oil-low': {
    voice: 'dry',
    change: 'more',
    hear: 'Hard metal knocking in step with the engine. If you ever hear this in your car, switch off at once.',
  },
  'battery-weak': {
    voice: 'starter',
    change: 'less',
    hear: 'Fast clicking, and no whine of the starter.',
  },
  'starter-worn': {
    voice: 'starter',
    change: 'less',
    hear: 'One click, and then nothing.',
  },
  'ground-bad': {
    voice: 'starter',
    change: 'less',
    hear: 'One click, and then nothing, as with a broken starter.',
  },
  'battery-drain': {
    voice: 'starter',
    change: 'less',
    hear: 'Fast clicking. The starter hardly moves.',
  },
  'pads-worn': {
    voice: 'pads',
    change: 'more',
    hear: 'Scraping of metal on metal while you brake, stronger once in each turn of the wheel.',
  },
  'booster-leak': {
    voice: 'hiss',
    change: 'more',
    hear: 'A hiss near the pedals while the engine runs.',
  },
  'stabilizer-link': {
    voice: 'knock',
    change: 'more',
    hear: 'A dry knock from the front, each time only one wheel meets a bump.',
  },
  'wheel-bearing': {
    voice: 'bearing',
    change: 'more',
    hear: 'A growling hum that rises with the speed of the car, not of the engine.',
  },
  'ac-low': {
    voice: 'compressor',
    change: 'other',
    hear: 'Click, and a few seconds later click again, without end.',
  },
  'ac-clutch': {
    voice: 'compressor',
    change: 'less',
    hear: 'No click at the engine when you switch the A/C on.',
  },
  'condenser-blocked': {
    voice: 'compressor',
    change: 'other',
    hear: 'The compressor clicks off and on while the car stands, although the fans run.',
  },
  'blower-dead': {
    voice: 'vents',
    change: 'less',
    hear: 'No air noise at the vents.',
  },
  'cabin-filter': {
    voice: 'vents',
    change: 'less',
    hear: 'The motor of the fan hums louder than the little air that comes out.',
  },
  'fuel-pump-weak': {
    voice: 'pump',
    change: 'more',
    hear: 'A high whine from the tank below the rear seat, instead of a soft hum.',
  },
  'pump-fuse': {
    voice: 'pump',
    change: 'less',
    hear: 'No short hum from the tank when the ignition comes on. Then the starter whines on and on.',
  },
};
