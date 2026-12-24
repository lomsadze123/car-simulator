import { CHECK_IDS, CHECKS, type Check, type CheckId } from '../data/diagnosis';
import { useCases, type CaseName } from '../store/useCases';
import { SourceLink } from './SourceLink';

const GROUPS: readonly { cost: Check['cost']; name: string }[] = [
  { cost: 'free', name: 'Free, you can do it yourself' },
  { cost: 'tool', name: 'With a cheap code reader' },
  { cost: 'workshop', name: 'At a workshop or dealer' },
];

function CheckFold({ name, id, first }: { name: CaseName; id: CheckId; first: boolean }) {
  const setResult = useCases((state) => state.setResult);
  const check = CHECKS[id];
  return (
    <details className="fold" open={first}>
      <summary>{check.name}</summary>
      <div className="fold-body">
        <p>{check.how}</p>
        {check.careful && (
          <p>
            <strong>Careful:</strong> {check.careful}
          </p>
        )}
        <h4>What did you find?</h4>
        <div className="action-row">
          {check.outcomes.map((outcome) => (
            <button
              key={outcome.id}
              type="button"
              className="action"
              onClick={() => setResult(name, id, outcome.id)}
            >
              {outcome.name}
            </button>
          ))}
        </div>
        <small>
          Source: <SourceLink id={check.source} />
        </small>
      </div>
    </details>
  );
}

/** Open checks, cheapest first. */
export function CheckList({ name, checks }: { name: CaseName; checks: readonly CheckId[] }) {
  return (
    <section aria-label="Check next">
      <h2>Check next</h2>
      {checks.length === 0 && <p>No check left that would change the picture.</p>}
      {GROUPS.map((group) => {
        const inGroup = checks.filter((id) => CHECKS[id].cost === group.cost);
        if (inGroup.length === 0) return null;
        return (
          <div key={group.cost}>
            <h3>{group.name}</h3>
            {inGroup.map((id) => (
              <CheckFold key={id} name={name} id={id} first={id === checks[0]} />
            ))}
          </div>
        );
      })}
    </section>
  );
}

export function DoneChecks({ name }: { name: CaseName }) {
  const results = useCases((state) => state[name].results);
  const setResult = useCases((state) => state.setResult);
  const done = CHECK_IDS.filter((id) => results[id]);
  if (done.length === 0) return null;
  return (
    <section aria-label="Done">
      <h2>Done</h2>
      <ul className="campaigns">
        {done.map((id) => {
          const outcome = CHECKS[id].outcomes.find((o) => o.id === results[id]?.outcome);
          return (
            <li key={id}>
              <strong>{CHECKS[id].name}</strong>
              <span>
                {outcome?.name}, {results[id]?.date}
              </span>
              <div className="action-row">
                <button
                  type="button"
                  className="action"
                  aria-label={`Undo: ${CHECKS[id].name}`}
                  onClick={() => setResult(name, id, null)}
                >
                  Undo
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
