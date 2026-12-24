import { create } from 'zustand';
import {
  coolDown,
  setAmbient,
  setIgnition,
  setSelector,
  startEngine,
  type Refusal,
} from '../sim/controls';
import { FAULTS } from '../data/faults';
import { repair, runDemo } from '../sim/demo';
import type { FaultId } from '../sim/faults';
import { DT } from '../sim/params';
import { snapshot, type Live } from '../sim/readings';
import { createSim, type Selector } from '../sim/state';
import { advance, step } from '../sim/step';
import { createTrace } from './trace';

/** The one simulated car. The 3D scene may read it every frame. The screen uses `useDrive`. */
export const car = createSim();
export const sensorTrace = createTrace(10);

/** After a long pause (hidden tab), continue instead of catching up. */
const LONGEST_CATCH_UP = 0.1;
const SCREEN_INTERVAL = 0.1;
const TRACE_INTERVAL = 0.025;
const NOTICE_MS = 4000;

interface DriveState {
  live: Live;
  /** Why the car refused the last action. */
  notice: string | null;
  start: () => void;
  stop: () => void;
  shift: (to: Selector) => void;
  setThrottle: (value: number) => void;
  setBrake: (value: number) => void;
  setAmbient: (celsius: number) => void;
  setSlope: (percent: number) => void;
  /** -1 full left to 1 full right. */
  setSteer: (value: number) => void;
  toggleBumpy: () => void;
  toggleParkingBrake: () => void;
  toggleLights: () => void;
  toggleAc: () => void;
  /** Cabin fan, 0 to 1. */
  setBlower: (value: number) => void;
  /** 0 cold to 1 hot. */
  setWarmth: (value: number) => void;
  coolDown: () => void;
  skipMinute: () => void;
  /** Breaks a part in the current drive. */
  breakPart: (fault: FaultId) => void;
  fix: (fault: FaultId) => void;
  /** Starts a new drive in which the fault is easy to notice. */
  demonstrate: (fault: FaultId) => void;
}

export const useDrive = create<DriveState>()((set) => {
  let noticeTimer: ReturnType<typeof setTimeout> | undefined;
  const show = (notice: Refusal = null) => {
    clearTimeout(noticeTimer);
    if (notice) noticeTimer = setTimeout(() => set({ notice: null }), NOTICE_MS);
    set({ notice, live: snapshot(car) });
  };
  return {
    live: snapshot(car),
    notice: null,
    start: () => show(startEngine(car)),
    stop: () => {
      const refusal = setIgnition(car, false);
      if (!refusal) car.controls.throttle = 0;
      show(refusal);
    },
    shift: (to) => show(setSelector(car, to)),
    setThrottle: (value) => {
      car.controls.throttle = value;
      if (value > 0) car.controls.brake = 0;
      show();
    },
    setBrake: (value) => {
      car.controls.brake = value;
      if (value > 0) car.controls.throttle = 0;
      show();
    },
    setAmbient: (celsius) => {
      setAmbient(car, celsius);
      show();
    },
    setSlope: (percent) => {
      car.controls.slope = percent;
      show();
    },
    setSteer: (value) => {
      car.controls.steer = value;
      show();
    },
    toggleBumpy: () => {
      car.controls.bumpy = !car.controls.bumpy;
      show();
    },
    toggleParkingBrake: () => {
      car.controls.parkingBrake = !car.controls.parkingBrake;
      show();
    },
    toggleLights: () => {
      car.controls.lights = !car.controls.lights;
      show();
    },
    toggleAc: () => {
      const { controls } = car;
      controls.ac = !controls.ac;
      // Without air the A/C stays off, and that would look like a fault.
      if (controls.ac && controls.blower === 0) controls.blower = 0.5;
      show();
    },
    setBlower: (value) => {
      car.controls.blower = value;
      show();
    },
    setWarmth: (value) => {
      car.controls.warmth = value;
      show();
    },
    coolDown: () => show(coolDown(car)),
    skipMinute: () => {
      advance(car, 60);
      show();
    },
    breakPart: (fault) => {
      car.faults[fault] = 1;
      show();
    },
    fix: (fault) => {
      repair(car, fault);
      show();
    },
    demonstrate: (fault) => {
      runDemo(car, FAULTS[fault].demo, fault);
      show();
    },
  };
});

/** Runs the car in real time. Returns a function that stops it. */
export function runCar(): () => void {
  let frame = 0;
  let last = performance.now();
  let owed = 0;
  let sinceScreen = 0;
  let sinceTrace = 0;
  const tick = (now: number) => {
    owed += Math.min((now - last) / 1000, LONGEST_CATCH_UP);
    last = now;
    while (owed >= DT) {
      step(car);
      owed -= DT;
      sinceScreen += DT;
      sinceTrace += DT;
      if (sinceTrace >= TRACE_INTERVAL) {
        sinceTrace = 0;
        const { frontVolts: front, rearVolts: rear } = car.exhaust;
        sensorTrace.add({ time: car.time, front, rear });
      }
    }
    if (sinceScreen >= SCREEN_INTERVAL) {
      sinceScreen = 0;
      useDrive.setState({ live: snapshot(car) });
    }
    frame = requestAnimationFrame(tick);
  };
  frame = requestAnimationFrame(tick);
  return () => cancelAnimationFrame(frame);
}
