import type { Heard } from './heard';
import { createSynth } from './synth';

/** Runs in the audio thread of the browser, so that a busy 3D picture cannot interrupt the sound. */

// TypeScript has no types for what exists only in that thread.
declare const sampleRate: number;
declare const AudioWorkletProcessor: { new (): { readonly port: MessagePort } };
declare function registerProcessor(name: string, processor: new () => unknown): void;

registerProcessor(
  'car-sound',
  class extends AudioWorkletProcessor {
    private readonly synth = createSynth(sampleRate);

    constructor() {
      super();
      this.port.onmessage = ({ data }: MessageEvent<Heard>) => this.synth.set(data);
    }

    process(_inputs: Float32Array[][], [output]: Float32Array[][]): boolean {
      const [first, ...others] = output ?? [];
      if (!first) return true;
      this.synth.render(first);
      for (const other of others) other.set(first);
      return true;
    }
  },
);
