import { useEffect, useState } from 'react';
import { NO_POWER, STROKES } from '../data/strokes';
import { burns } from '../sim/engine';
import { cylinderPhase, strokeName } from '../sim/kinematics';
import { useDrive } from '../store/drive';
import { motion } from '../store/motion';

const CYLINDERS = [1, 2, 3, 4];

/** What each cylinder is doing at this moment, in the colours of the 3D view. */
export function StrokeStrip() {
  const [crank, setCrank] = useState(motion.crank);
  const turning = useDrive((state) => state.live.rpm > 0);
  useEffect(() => {
    const timer = setInterval(() => setCrank(motion.crank), 50);
    return () => clearInterval(timer);
  }, []);
  // Changes only when fuel, spark or a fault changes, not ten times per second.
  const dead = useDrive(({ live }) => CYLINDERS.filter((n) => !burns(n, live, live.faults)).join());
  if (!turning) return null;
  return (
    <ol className="strokes" aria-label="Stroke of each cylinder">
      {CYLINDERS.map((cylinder) => {
        const now = strokeName(cylinderPhase(cylinder, crank));
        const stroke = now === 'power' && dead.includes(`${cylinder}`) ? NO_POWER : STROKES[now];
        return (
          <li key={cylinder}>
            <i style={{ background: stroke.color }} />
            <span>
              Cylinder {cylinder}: <strong>{stroke.name}</strong>, {stroke.text}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
