import { PHASES, WARNINGS } from '../data/phases';
import { road } from '../sim/live';
import { BRAKES } from '../sim/params';
import type { Selector } from '../sim/state';
import { useDrive } from '../store/drive';
import { FlowNotes } from './FlowBar';
import { Gauges } from './Gauges';
import { useNarrow } from './useNarrow';

const SELECTORS: readonly { id: Selector; name: string }[] = [
  { id: 'P', name: 'Park' },
  { id: 'R', name: 'Reverse' },
  { id: 'N', name: 'Neutral' },
  { id: 'D', name: 'Drive' },
];

function Slider(props: {
  label: string;
  text: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
}) {
  const { label, text, value, min, max, step, onChange } = props;
  return (
    <label className="slider">
      <span>
        {label} <output>{text}</output>
      </span>
      <input
        type="range"
        {...{ min, max, step, value }}
        aria-valuetext={text}
        onChange={(event) => onChange(event.target.valueAsNumber)}
      />
    </label>
  );
}

function Status() {
  const phase = useDrive((state) => state.live.phase);
  const warnings = useDrive((state) => state.live.warnings);
  const notice = useDrive((state) => state.notice);
  return (
    <div className="status">
      <h2>{PHASES[phase].name}</h2>
      <p role="status" className={notice ? 'notice' : undefined}>
        {notice ?? PHASES[phase].text}
      </p>
      {warnings.length > 0 && (
        <ul aria-label="Warning lights">
          {warnings.map((warning) => (
            <li key={warning} data-warning={warning}>
              {WARNINGS[warning]}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

const steeringText = (steer: number) =>
  steer === 0
    ? 'Straight'
    : `${Math.round(Math.abs(steer) * 100)}% ${steer < 0 ? 'left' : 'right'}`;

function Controls() {
  const { live, ...act } = useDrive();
  const on = live.running || live.cranking;
  const percent = (value: number) => `${Math.round(value * 100)}%`;
  return (
    <div className="controls">
      <button type="button" className="start" onClick={on ? act.stop : act.start}>
        {on ? 'Stop engine' : 'Start engine'}
      </button>
      <div className="segmented" role="group" aria-label="Gear selector">
        {SELECTORS.map(({ id, name }) => (
          <button
            key={id}
            type="button"
            aria-label={name}
            title={name}
            aria-pressed={live.selector === id}
            onClick={() => act.shift(id)}
          >
            {id}
          </button>
        ))}
      </div>
      <Slider
        label="Brake"
        text={percent(live.brake)}
        {...{ min: 0, max: 1, step: 0.05, value: live.brake, onChange: act.setBrake }}
      />
      <Slider
        label="Accelerator"
        text={percent(live.throttle)}
        {...{ min: 0, max: 1, step: 0.05, value: live.throttle, onChange: act.setThrottle }}
      />
      <Slider
        label="Steering"
        text={steeringText(live.steer)}
        {...{ min: -1, max: 1, step: 0.02, value: live.steer, onChange: act.setSteer }}
      />
      <button
        type="button"
        className="quiet"
        aria-pressed={live.parkingBrake}
        onClick={act.toggleParkingBrake}
      >
        Parking brake
      </button>
      <Slider
        label="Road"
        text={road(live.slope)}
        {...{ min: -BRAKES.steepest, max: BRAKES.steepest, step: 1, value: live.slope }}
        onChange={act.setSlope}
      />
      <button type="button" className="quiet" aria-pressed={live.bumpy} onClick={act.toggleBumpy}>
        Bumpy road
      </button>
    </div>
  );
}

function warmthText(warmth: number): string {
  if (warmth === 0) return 'Cold';
  return warmth === 1 ? 'Hot' : `${Math.round(warmth * 100)}% hot`;
}

function ClimateAndLights() {
  const { live, ...act } = useDrive();
  const { cabin, vent, air } = live.climate;
  const degrees = (value: number) => `${Math.round(value)} °C`;
  return (
    <div className="controls" role="group" aria-label="Climate and lights">
      <button type="button" className="quiet" aria-pressed={live.lights} onClick={act.toggleLights}>
        Lights
      </button>
      <button type="button" className="quiet" aria-pressed={live.ac} onClick={act.toggleAc}>
        A/C
      </button>
      <Slider
        label="Cabin fan"
        text={live.blower === 0 ? 'Off' : `${live.blower * 4} of 4`}
        {...{ min: 0, max: 1, step: 0.25, value: live.blower, onChange: act.setBlower }}
      />
      <Slider
        label="Heat"
        text={warmthText(live.warmth)}
        {...{ min: 0, max: 1, step: 0.05, value: live.warmth, onChange: act.setWarmth }}
      />
      <p className="readout">
        Inside {degrees(cabin)}
        {air > 0.01 && `, vents ${degrees(vent)}`}
      </p>
      <Slider
        label="Outside"
        text={`${live.ambient} °C`}
        {...{ min: -25, max: 45, step: 1, value: live.ambient, onChange: act.setAmbient }}
      />
      <button type="button" className="quiet" onClick={act.skipMinute}>
        Skip 1 minute
      </button>
      <button type="button" className="quiet" onClick={act.coolDown}>
        Cool down
      </button>
    </div>
  );
}

export function DriveBar() {
  const narrow = useNarrow();
  return (
    <section className="drive-bar" aria-label="Drive the car">
      <Status />
      <Gauges />
      <Controls />
      <ClimateAndLights />
      {narrow && <FlowNotes />}
    </section>
  );
}
