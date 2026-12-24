import { isCharging } from '../sim/live';
import type { Live } from '../sim/readings';
import { CVT, ENGINE, HEAT } from '../sim/params';
import { useDrive } from '../store/drive';

const KM_PER_MILE = 1.609;

interface Gauge {
  name: string;
  value: string;
  note: string;
  /** How far the bar is filled, 0 to 1. */
  fill: number;
  danger?: boolean;
}

function gauges(car: Live): Gauge[] {
  const speed = Math.abs(car.speed);
  return [
    {
      name: 'Engine speed',
      value: `${(Math.round(car.rpm / 10) * 10).toLocaleString('en-US')}`,
      note: 'rpm',
      fill: car.rpm / ENGINE.limiterRpm,
    },
    {
      name: 'Speed',
      value: `${Math.round(speed / KM_PER_MILE)}`,
      note: `mph (${Math.round(speed)} km/h)`,
      fill: speed / 200,
    },
    {
      name: 'CVT ratio',
      value: car.ratio.toFixed(2),
      note: 'to 1',
      // Ratios multiply, so equal steps on the bar are equal factors.
      fill: Math.log(car.ratio / CVT.highRatio) / Math.log(CVT.lowRatio / CVT.highRatio),
    },
    {
      name: 'Coolant',
      value: `${Math.round(car.coolant)}`,
      note: '°C',
      fill: (car.coolant + 25) / 150,
      danger: car.coolant > HEAT.overheat,
    },
    {
      name: 'Catalyst',
      value: `${Math.round(car.catalyst)}`,
      note: car.catalyst < HEAT.catalystLit ? '°C, too cold' : '°C, working',
      fill: car.catalyst / 900,
    },
    {
      name: 'Battery',
      value: car.volts.toFixed(1),
      note: isCharging(car) ? 'V, charging' : 'V',
      fill: (car.volts - 6) / 10,
    },
  ];
}

export function Gauges() {
  const live = useDrive((state) => state.live);
  return (
    <dl className="gauges">
      {gauges(live).map(({ name, value, note, fill, danger }) => (
        <div key={name} className={danger ? 'danger' : undefined}>
          <dt>{name}</dt>
          <dd>
            <strong>{value}</strong> <span>{note}</span>
          </dd>
          <div className="bar" aria-hidden="true">
            <div style={{ transform: `scaleX(${Math.min(1, Math.max(0, fill))})` }} />
          </div>
        </div>
      ))}
    </dl>
  );
}
