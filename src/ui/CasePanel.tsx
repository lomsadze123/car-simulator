import { SYMPTOMS } from '../data/diagnosis';
import { evidenceOf } from '../diagnosis/case';
import { nextChecks, rank } from '../diagnosis/rank';
import { useCases, type CaseName } from '../store/useCases';
import { CarDetails } from './CarDetails';
import { CauseList } from './CauseList';
import { CheckList, DoneChecks } from './CheckList';
import { SymptomPicker } from './SymptomPicker';

const INTRO: Record<CaseName, { title: string; text: string }> = {
  find: {
    title: 'Find a problem',
    text: 'Tick what you notice. You get possible causes and what to check first. Nothing here is saved.',
  },
  mine: {
    title: 'My car',
    text: 'Your symptoms and check results. They stay in this browser and are sent nowhere.',
  },
};

/** From symptoms to checks to causes. Used for your own car and for trying things out. */
export function CasePanel({ name }: { name: CaseName }) {
  const saved = useCases((state) => state[name]);
  const stored = useCases((state) => state.saved);
  const clearFind = useCases((state) => state.clearFind);
  const evidence = evidenceOf(saved);
  const ranked = rank(evidence);
  const alerts = SYMPTOMS.filter(({ id, alert }) => alert && saved.symptoms.includes(id));
  const empty = saved.symptoms.length === 0;
  return (
    <div className="case">
      <h1>{INTRO[name].title}</h1>
      <p>{INTRO[name].text}</p>
      {(alerts.length > 0 || (name === 'mine' && !stored)) && (
        <ul className="alerts" role="alert">
          {alerts.map(({ id, alert }) => (
            <li key={id}>{alert}</li>
          ))}
          {name === 'mine' && !stored && (
            <li>This browser did not save the last change. Use “Save as file” below.</li>
          )}
        </ul>
      )}
      <SymptomPicker name={name} />
      {!empty && (
        <>
          <CheckList name={name} checks={nextChecks(evidence)} />
          <CauseList ranked={ranked} />
          <DoneChecks name={name} />
          <small>
            Rules rank these causes. Nothing was measured on your car, and a workshop can find
            something that is not on this list.
          </small>
        </>
      )}
      {name === 'mine' && <CarDetails />}
      {name === 'find' && !empty && (
        <div className="action-row">
          <button type="button" className="action" onClick={clearFind}>
            Clear everything
          </button>
        </div>
      )}
    </div>
  );
}
