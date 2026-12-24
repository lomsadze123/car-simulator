import { FIRING_ORDER } from '../sim/kinematics';
import { MISSING_CYLINDER } from '../sim/engine';
import type { Heard } from './heard';
import { createBand, createHit, createLowPass, createNoise, pace, TAU } from './parts';
import { VOICES, type Voice } from './voices';

/** Below this, a voice is not worth the work. */
const SILENT = 1e-5;
/** Teeth of the ring gear that the starter turns. Estimate, it only sets the pitch. */
const STARTER_TEETH = 110;
/** No two cylinders are quite the same. */
const UNEVEN = [1, 0.96, 1.03, 0.98] as const;
/** Loudness of the whole car. */
const VOLUME = 0.82;

/**
 * Makes the sound of the car, sample by sample, from what is `Heard`. Nothing is recorded: an
 * engine that misses one beat is an engine whose cylinder 2 gives no pulse.
 */
export function createSynth(rate: number) {
  const noise = createNoise();
  const hit = (hz: number, seconds: number, rough: number) =>
    createHit(rate, { hz, seconds, rough }, noise);

  let target: Heard | null = null;
  /** Values glide, because a jump would crack. */
  const now = { rpm: 0, push: 0, wheel: 0, shaft: 0, blower: 0, muffled: 0 };
  const levels = Object.fromEntries(VOICES.map((voice) => [voice, 0])) as Record<Voice, number>;
  const levelPace = pace(rate, 0.012);
  const speedPace = pace(rate, 0.025);

  // Crankshaft, 0 to 720 degrees, and the strength of the last pulse.
  let crank = 0;
  let pulse = 0;
  let puff = 0;
  let crack = 0;
  const crackFades = Math.exp(-1 / (rate * 0.0011));
  const pipe = new Float32Array(Math.round(rate * 0.0195));
  let pipeAt = 0;
  const pipeEnd = createLowPass(rate, 500);
  const muffler = [createLowPass(rate, 700), createLowPass(rate, 1400)] as const;
  const rumble = createLowPass(rate, 22);
  const sucked = createLowPass(rate, 900);
  const valves = hit(3100, 0.0035, 0.75);
  const dryKnock = hit(1250, 0.011, 0.35);

  const relay = hit(1700, 0.012, 0.6);
  let sinceClick = 0;
  let connected = false;
  const clutchClick = hit(1100, 0.02, 0.5);
  let clutch: boolean | null = null;

  const fanAir = createLowPass(rate, 550);
  const ventAir = createBand(rate, 650, 0.5);
  const roadNoise = [createLowPass(rate, 420), createLowPass(rate, 900)] as const;
  const windLow = createLowPass(rate, 500);
  const windHigh = createLowPass(rate, 2200);
  const growl = createBand(rate, 210, 1.1);
  const rub = createBand(rate, 380, 1.4);
  const scrape = createBand(rate, 1900, 1.5);
  const leakPuff = createBand(rate, 1300, 0.9);
  const hissLow = createLowPass(rate, 2300);
  const boomLow = createLowPass(rate, 95);

  const wheelHit = hit(75, 0.06, 0.45);
  const absHit = hit(140, 0.02, 0.5);
  const jointClick = hit(1500, 0.009, 0.4);
  const link = hit(480, 0.022, 0.45);
  const before = { bump: 0, knock: 0 };
  /** Angles of everything else that turns or beats, as a share of one turn. */
  const turns = { wheel: 0, shaft: 0, starter: 0, pump: 0, fan: 0, blower: 0, slip: 0, abs: 0 };
  const turn = (what: keyof typeof turns, hz: number) => {
    turns[what] += hz / rate;
    const full = turns[what] >= 1;
    if (full) turns[what] -= Math.floor(turns[what]);
    return full;
  };
  const wave = (what: keyof typeof turns, times = 1) => Math.sin(TAU * times * turns[what]);

  const walls = [createLowPass(rate, 9000), createLowPass(rate, 9000)] as const;

  /** A hit for each time the value jumps up, not for as long as it stays there. */
  const strikes = (what: keyof typeof before, value: number) => {
    const jumped = value > before[what] + 0.08;
    // It forgets slowly, so one bump is one thump.
    before[what] = Math.max(value, before[what] * 0.9);
    return jumped ? value : 0;
  };

  /** Everything that needs a decision only a few hundred times per second. */
  function control(heard: Heard): void {
    if (heard.connected && !connected) relay.strike(1);
    connected = heard.connected;
    if (clutch !== null && heard.clutch !== clutch) clutchClick.strike(heard.clutch ? 1 : 0.7);
    clutch = heard.clutch;
    wheelHit.strike(strikes('bump', heard.levels.bump));
    link.strike(strikes('knock', heard.levels.knock));
    muffler[0].tune(750 + 900 * now.push);
    // Glass and doors keep the high notes out.
    for (const wall of walls) wall.tune(9000 * (1 - now.muffled) + 560 * now.muffled);
  }

  function engine(heard: Heard, step: number): { outdoors: number; boom: number } {
    crank += step;
    const beat = Math.floor(crank / 180);
    if (beat !== Math.floor((crank - step) / 180)) {
      if (crank >= 720) crank -= 720;
      const at = beat % 4;
      const burned = FIRING_ORDER[at] === MISSING_CYLINDER ? 1 - heard.misses : 1;
      pulse = (UNEVEN[at] ?? 1) * (0.2 + 0.8 * now.push * burned) * (1 + 0.05 * noise());
      if (burned < 0.5) pulse *= 0.4;
      puff = burned;
      crack = 1.4;
      valves.strike(0.55 + 0.25 * noise());
      if (beat % 2 === 0) dryKnock.strike(1);
    }
    let sum = 0;
    let boom = 0;
    const since = crank % 180;
    // The valve opens: hot gas cracks out within milliseconds, then the piston pushes out the rest.
    crack *= crackFades;
    const shape = 0.8 * (1 - Math.exp(-since / 5)) * Math.exp(-since / 38) + crack;
    if (levels.exhaust > SILENT || levels.boom > SILENT) {
      const gas = pulse * shape * (1 + 0.35 * noise());
      // The open end of the pipe sends part of each pulse back, upside down.
      const back = pipeEnd.run(pipe[pipeAt] ?? 0);
      const inPipe = gas - 0.5 * back;
      pipe[pipeAt] = inPipe;
      pipeAt = (pipeAt + 1) % pipe.length;
      const out = muffler[1].run(muffler[0].run(inPipe));
      const swinging = out - rumble.run(out);
      sum += 3.8 * levels.exhaust * swinging;
      boom = 3.2 * boomLow.run(swinging);
    }
    if (levels.valves > SILENT)
      sum += levels.valves * (0.5 * valves.run() + 1.1 * now.push * sucked.run(noise()));
    if (levels.dry > SILENT) sum += 0.8 * levels.dry * dryKnock.run();
    if (levels.leak > SILENT)
      sum += 3 * levels.leak * leakPuff(noise() * puff * (since < 180 ? Math.exp(-since / 22) : 0));
    return { outdoors: sum, boom };
  }

  function sample(heard: Heard): number {
    for (const voice of VOICES) levels[voice] += levelPace * (heard.levels[voice] - levels[voice]);
    now.rpm += speedPace * (heard.rpm - now.rpm);
    now.push += speedPace * (heard.push - now.push);
    now.wheel += speedPace * (heard.wheel - now.wheel);
    now.shaft += speedPace * (heard.shaft - now.shaft);
    now.blower += speedPace * (heard.blower - now.blower);
    now.muffled += speedPace * (heard.muffled - now.muffled);

    const { outdoors, boom } = engine(heard, (now.rpm * 6) / rate);
    // Doors and windows muffle what is outside, but not what is in the cabin or in its walls.
    let outer = outdoors;
    let inner = levels.boom * boom;

    if (levels.starter > SILENT) {
      turn('starter', (now.rpm / 60) * STARTER_TEETH);
      // It has to push each cylinder over its top, so the whine comes in waves.
      const effort = 0.65 + 0.35 * Math.cos((TAU * crank) / 180);
      outer += 0.3 * levels.starter * effort * (Math.tanh(2.5 * wave('starter')) + 0.3 * noise());
    }
    sinceClick += 1 / rate;
    if (heard.chatter > 0 && sinceClick > 1 / heard.chatter) {
      relay.strike(1);
      sinceClick = 0;
    }
    inner += 0.9 * levels.relay * relay.run();

    if (levels.pump > SILENT) {
      turn('pump', 190 + 230 * heard.strain);
      outer += levels.pump * (0.16 * wave('pump') + 0.1 * wave('pump', 2) + 0.08 * wave('pump', 5));
    }
    if (levels.fans > SILENT) {
      turn('fan', 24);
      outer += levels.fans * (1.3 * fanAir.run(noise()) + 0.12 * wave('fan', 7));
    }
    if (levels.vents > SILENT) inner += 1.1 * levels.vents * ventAir(noise());
    if (levels.blower > SILENT) {
      turn('blower', 25 + 45 * now.blower);
      inner += levels.blower * (0.08 * wave('blower', 6) + 0.12 * wave('blower'));
    }
    const click = clutchClick.run();
    if (levels.compressor > SILENT)
      outer += levels.compressor * 0.07 * Math.sin((TAU * 7 * crank) / 720);
    outer += 0.45 * click;

    if (levels.cvt > SILENT) {
      turn('shaft', now.shaft);
      outer += levels.cvt * (0.09 * wave('shaft', 23) + 0.05 * wave('shaft', 46));
    }
    if (levels.slip > SILENT) {
      turn('slip', 13);
      const grabs = Math.max(0, wave('slip')) ** 2;
      outer += 2.4 * levels.slip * (0.25 + grabs) * rub(noise());
    }

    const wheelTurned = turn('wheel', now.wheel);
    if (levels.tires > SILENT)
      outer += 1.5 * levels.tires * roadNoise[1].run(roadNoise[0].run(noise()));
    if (levels.wind > SILENT) {
      const air = windHigh.run(noise());
      outer += 0.9 * levels.wind * (air - windLow.run(air));
    }
    if (levels.bearing > SILENT) {
      const once = 0.65 + 0.35 * wave('wheel');
      outer += levels.bearing * once * (1.3 * growl(noise()) + 0.14 * wave('wheel', 11));
    }
    if (levels.pads > SILENT) {
      const once = 0.6 + 0.4 * wave('wheel');
      outer += 1.5 * levels.pads * once * scrape(noise());
    }
    if (levels.abs > SILENT) {
      if (turn('abs', 13)) absHit.strike(1);
      inner += levels.abs * absHit.run();
    }
    if (wheelTurned && levels.joint > 0.01) jointClick.strike(1);
    outer += 0.9 * levels.joint * jointClick.run();
    if (levels.hiss > SILENT) {
      const air = noise();
      outer += 0.35 * levels.hiss * (air - hissLow.run(air));
    }
    inner += 0.9 * wheelHit.run() + 0.8 * link.run();

    const through = walls[1].run(walls[0].run(outer));
    return Math.tanh(VOLUME * (through + inner));
  }

  let untilControl = 0;
  return {
    set(heard: Heard): void {
      target = heard;
      control(heard);
    },
    render(out: Float32Array): void {
      if (!target) {
        out.fill(0);
        return;
      }
      for (let i = 0; i < out.length; i++) {
        if (untilControl-- <= 0) {
          untilControl = 256;
          control(target);
        }
        out[i] = sample(target);
      }
    },
  };
}
