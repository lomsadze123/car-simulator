import { create } from 'zustand';
import { FAULT_SOUNDS } from '../data/faultSounds';
import type { FaultId } from '../sim/faults';
import { listen } from '../sound/heard';
import workletUrl from '../sound/worklet?worker&url';
import { car } from './drive';
import { useCar } from './useCar';

/** Time to fade in and out, s. A sudden start or end would crack. */
const FADE = 0.08;

interface SoundState {
  /** 'none': this browser cannot play it. */
  sound: 'off' | 'on' | 'none';
  /** Everything but the noise of this fault is turned down. */
  only: FaultId | null;
  toggleSound: () => void;
  /** Also turns the sound on. Without a fault, the whole car is heard again. */
  hearOnly: (fault: FaultId | null) => void;
}

interface Player {
  context: AudioContext;
  node: AudioWorkletNode;
  volume: GainNode;
}

async function createPlayer(): Promise<Player> {
  const context = new AudioContext();
  await context.audioWorklet.addModule(workletUrl);
  const node = new AudioWorkletNode(context, 'car-sound', {
    numberOfInputs: 0,
    outputChannelCount: [2],
  });
  const volume = context.createGain();
  volume.gain.value = 0;
  node.connect(volume).connect(context.destination);
  return { context, node, volume };
}

let player: Promise<Player> | null = null;

const fade = ({ context, volume }: Player, to: number) =>
  volume.gain.setTargetAtTime(to, context.currentTime, FADE / 3);

let frame = 0;

/** Tells the audio thread what the car does, as often as the picture changes. */
function feed(node: AudioWorkletNode): void {
  cancelAnimationFrame(frame);
  const { sound, only, hearOnly } = useSound.getState();
  if (sound !== 'on') return;
  const searching = only !== null && car.faults[only] > 0;
  // Once it is repaired, there is nothing left to search for.
  if (only && !searching) hearOnly(null);
  const voice = searching ? (FAULT_SOUNDS[only]?.voice ?? null) : null;
  node.port.postMessage(listen(car, useCar.getState().view, voice));
  frame = requestAnimationFrame(() => feed(node));
}

export const useSound = create<SoundState>()((set, get) => {
  const turnOn = async () => {
    if (get().sound !== 'off') return;
    set({ sound: 'on' });
    try {
      const ready = await (player ??= createPlayer());
      // It may have been turned off while it was loading.
      if (get().sound !== 'on') return;
      await ready.context.resume();
      feed(ready.node);
      fade(ready, 1);
    } catch (error) {
      console.warn('No sound:', error);
      set({ sound: 'none', only: null });
    }
  };
  const turnOff = async () => {
    set({ sound: 'off', only: null });
    const ready = await player;
    if (!ready) return;
    fade(ready, 0);
    setTimeout(() => {
      if (get().sound === 'off') void ready.context.suspend();
    }, FADE * 3000);
  };
  return {
    sound: 'off',
    only: null,
    toggleSound: () => void (get().sound === 'on' ? turnOff() : turnOn()),
    hearOnly: (only) => {
      set({ only });
      if (only) void turnOn();
    },
  };
});

/** The car stops while its tab is hidden, so its sound has to stop too. */
export function pauseSoundWhenHidden(): () => void {
  const onChange = async () => {
    const ready = await player;
    if (!ready || useSound.getState().sound !== 'on') return;
    await (document.hidden ? ready.context.suspend() : ready.context.resume());
  };
  document.addEventListener('visibilitychange', onChange);
  return () => document.removeEventListener('visibilitychange', onChange);
}
