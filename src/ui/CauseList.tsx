import { CAUSES, type Urgency } from '../data/diagnosis';
import { FAULTS } from '../data/faults';
import type { Ranked } from '../diagnosis/rank';
import { useDrive } from '../store/drive';
import { useCar } from '../store/useCar';
import { SourceLink } from './SourceLink';
import { useShowFault } from './useShowFault';

const URGENCY: Record<Urgency, string> = {
  stop: 'Do not drive',
  soon: 'Have it checked soon',
  'can-wait': 'Can wait a little',
};

function CauseFold({ ranked: { cause: id, level, reasons } }: { ranked: Ranked }) {
  const { name, part, fault, what, urgency, advice, source } = CAUSES[id];
  const broken = useDrive((state) => fault !== undefined && state.live.faults[fault] > 0);
  const lookAt = useCar((state) => state.lookAt);
  const showFault = useShowFault();
  return (
    <details className="fold">
      <summary>
        {name}
        <span className="level" data-level={level}>
          {level}
        </span>
      </summary>
      <div className="fold-body">
        <p>{what}</p>
        <h4>Why it is {level}</h4>
        <ul className="reasons">
          {reasons.map(({ text, speaksFor }) => (
            <li key={text}>
              <span>{speaksFor ? 'For' : 'Against'}</span>
              <span>{text}</span>
            </li>
          ))}
        </ul>
        {level !== 'ruled out' && (
          <>
            <h4>{URGENCY[urgency]}</h4>
            <p>{advice}</p>
          </>
        )}
        <div className="action-row">
          <button
            type="button"
            className="action"
            onClick={() => (fault ? showFault(fault) : lookAt(part))}
          >
            {fault ? 'Play it on the car' : 'Show the part'}
          </button>
        </div>
        {broken && fault && (
          <p>
            <strong>Playing now.</strong> {FAULTS[fault].demo.watch}
          </p>
        )}
        <small>
          Source: <SourceLink id={source} />
        </small>
      </div>
    </details>
  );
}

const UNLIKELY = ['less likely', 'ruled out'];

export function CauseList({ ranked }: { ranked: readonly Ranked[] }) {
  const open = ranked.filter(({ level }) => !UNLIKELY.includes(level));
  const unlikely = ranked.filter(({ level }) => UNLIKELY.includes(level));
  return (
    <section aria-label="Possible causes">
      <h2>What it could be</h2>
      {open.length === 0 && <p>Every known cause became unlikely. Check the results below.</p>}
      {open.map((cause) => (
        <CauseFold key={cause.cause} ranked={cause} />
      ))}
      {unlikely.length > 0 && (
        <>
          <h3>Probably not</h3>
          {unlikely.map((cause) => (
            <CauseFold key={cause.cause} ranked={cause} />
          ))}
        </>
      )}
    </section>
  );
}
