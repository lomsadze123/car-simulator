import { useEffect, useRef, useState } from 'react';
import { sensorTrace } from '../store/drive';
import { nearestPoint, type TracePoint } from '../store/trace';

const WIDTH = 280;
const HEIGHT = 120;
const LEFT = 26;
const BOTTOM = 18;
const SECONDS = 10;
const PLOT_WIDTH = WIDTH - LEFT;
const PLOT_HEIGHT = HEIGHT - BOTTOM - 6;

const SERIES = [
  { key: 'front', name: 'Front sensor', color: '#0072b2' },
  { key: 'rear', name: 'Rear sensor', color: '#b4552d' },
] as const;

const y = (volts: number) => 6 + (1 - volts) * PLOT_HEIGHT;
const x = (time: number, now: number) => LEFT + (1 - (now - time) / SECONDS) * PLOT_WIDTH;

const path = (points: readonly TracePoint[], key: 'front' | 'rear', now: number) =>
  points
    .map(
      (point, i) => `${i ? 'L' : 'M'}${x(point.time, now).toFixed(1)} ${y(point[key]).toFixed(1)}`,
    )
    .join('');

/** Both oxygen sensors over the last ten seconds. Pointing at it holds the picture still. */
export function SensorChart() {
  const [points, setPoints] = useState<readonly TracePoint[]>([]);
  const [picked, setPicked] = useState<TracePoint | null>(null);
  const holding = useRef(false);

  useEffect(() => {
    const timer = setInterval(() => {
      if (!holding.current) setPoints([...sensorTrace.points()]);
    }, 50);
    return () => clearInterval(timer);
  }, []);

  const now = points.at(-1)?.time ?? 0;
  const shown = picked ?? points.at(-1);

  const pick = (event: React.PointerEvent<SVGSVGElement>) => {
    holding.current = true;
    const box = event.currentTarget.getBoundingClientRect();
    const px = ((event.clientX - box.left) / box.width) * WIDTH;
    const time = now - (1 - (px - LEFT) / PLOT_WIDTH) * SECONDS;
    setPicked(nearestPoint(points, time));
  };
  const release = () => {
    holding.current = false;
    setPicked(null);
  };

  return (
    <figure className="sensor-chart">
      <figcaption>Oxygen sensor signals, simulated</figcaption>
      <ul>
        {SERIES.map(({ key, name, color }) => (
          <li key={key}>
            <svg width="16" height="4" aria-hidden="true">
              <rect width="16" height="2" y="1" rx="1" fill={color} />
            </svg>
            {name} <strong>{shown ? `${shown[key].toFixed(2)} V` : 'no signal'}</strong>
          </li>
        ))}
      </ul>
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        role="img"
        aria-label="Voltage of the front and rear oxygen sensor during the last 10 seconds"
        onPointerMove={pick}
        onPointerLeave={release}
      >
        {[0, 0.5, 1].map((volts) => (
          <g key={volts}>
            <line className="grid" x1={LEFT} x2={WIDTH} y1={y(volts)} y2={y(volts)} />
            <text x={LEFT - 6} y={y(volts) + 4} textAnchor="end">
              {volts}
            </text>
          </g>
        ))}
        <text x={LEFT} y={HEIGHT - 2}>
          10 s ago
        </text>
        <text x={WIDTH} y={HEIGHT - 2} textAnchor="end">
          now
        </text>
        {SERIES.map(({ key, color }) => (
          <path key={key} d={path(points, key, now)} stroke={color} />
        ))}
        {picked && (
          <line
            className="crosshair"
            x1={x(picked.time, now)}
            x2={x(picked.time, now)}
            y1={y(1)}
            y2={y(0)}
          />
        )}
      </svg>
    </figure>
  );
}
