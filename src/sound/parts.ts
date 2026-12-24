/** Small building blocks for sound. Each one gives the next value every time it is called. */

export const TAU = 2 * Math.PI;

/** Random numbers from -1 to 1, the same ones every time. */
export function createNoise(seed = 1): () => number {
  let state = seed;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) | 0;
    return state / 2 ** 31;
  };
}

/** Share of the way to go per sample, for something that takes `seconds`. */
export const pace = (rate: number, seconds: number) => 1 - Math.exp(-1 / (rate * seconds));

/** Lets through what is lower than `hz`. */
export function createLowPass(rate: number, hz: number) {
  let value = 0;
  let k = 0;
  const tune = (to: number) => {
    k = 1 - Math.exp((-TAU * Math.min(to, rate * 0.45)) / rate);
  };
  tune(hz);
  return { tune, run: (input: number) => (value += k * (input - value)) };
}

/** Lets through a band around `hz`. A higher `q` makes it narrower, more like a tone. */
export function createBand(rate: number, hz: number, q: number) {
  let low = 0;
  let band = 0;
  const f = 2 * Math.sin((Math.PI * Math.min(hz, rate / 7)) / rate);
  return (input: number) => {
    low += f * band;
    band += f * (input - low - band / q);
    return band / q;
  };
}

/** Something that is hit and rings out. Part of it is a tone, the rest is a rattle. */
export function createHit(
  rate: number,
  { hz, seconds, rough }: { hz: number; seconds: number; rough: number },
  noise: () => number,
) {
  const fades = Math.exp(-1 / (rate * seconds));
  const turn = (TAU * Math.min(hz, rate * 0.4)) / rate;
  const band = createBand(rate, hz, 1.2);
  let strength = 0;
  let angle = 0;
  return {
    strike(force: number) {
      strength = Math.min(1.5, strength + force);
      angle = 0;
    },
    run() {
      if (strength < 1e-5) return 0;
      strength *= fades;
      angle += turn;
      return strength * ((1 - rough) * Math.sin(angle) + rough * 2 * band(noise()));
    },
  };
}
