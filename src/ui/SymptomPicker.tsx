import { useState } from 'react';
import { SYMPTOM_GROUPS, SYMPTOMS } from '../data/diagnosis';
import { useCases, type CaseName } from '../store/useCases';

export function SymptomPicker({ name }: { name: CaseName }) {
  const chosen = useCases((state) => state[name].symptoms);
  const toggle = useCases((state) => state.toggleSymptom);
  const [unfolded, setOpen] = useState(chosen.length === 0);
  // With nothing ticked, a closed list would be an empty page.
  const open = unfolded || chosen.length === 0;
  return (
    <section className="symptoms" aria-label="Symptoms">
      <h2>What you notice</h2>
      {open ? (
        SYMPTOM_GROUPS.map((group) => (
          <fieldset key={group.id}>
            <legend>{group.name}</legend>
            {SYMPTOMS.filter((symptom) => symptom.group === group.id).map((symptom) => (
              <label key={symptom.id}>
                <input
                  type="checkbox"
                  checked={chosen.includes(symptom.id)}
                  onChange={() => {
                    setOpen(true);
                    toggle(name, symptom.id);
                  }}
                />
                {symptom.name}
              </label>
            ))}
          </fieldset>
        ))
      ) : (
        <ul className="chosen">
          {SYMPTOMS.filter(({ id }) => chosen.includes(id)).map((symptom) => (
            <li key={symptom.id}>{symptom.name}</li>
          ))}
        </ul>
      )}
      {chosen.length > 0 && (
        <div className="action-row">
          <button
            type="button"
            className="action"
            aria-expanded={open}
            onClick={() => setOpen(!open)}
          >
            {open ? 'Show only what I ticked' : 'Change symptoms'}
          </button>
        </div>
      )}
    </section>
  );
}
