import { SLOW_MOTION, useCar } from '../store/useCar';

const NAMES = { 1: 'Real speed', 0.1: '10× slower', 0.02: '50× slower' } as const;

/** Slows the visible parts only. Gauges and temperatures keep real time. */
export function SlowMotion() {
  const slow = useCar((state) => state.slow);
  const setSlow = useCar((state) => state.setSlow);
  return (
    <div className="slow-motion segmented" role="group" aria-label="Speed of moving parts">
      {SLOW_MOTION.map((value) => (
        <button
          key={value}
          type="button"
          aria-pressed={slow === value}
          onClick={() => setSlow(value)}
        >
          {NAMES[value]}
        </button>
      ))}
    </div>
  );
}
