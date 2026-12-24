import { FLOWS } from '../data/flows';
import { flowNote, type FlowId } from '../sim/flows';
import { useDrive } from '../store/drive';
import { useCar } from '../store/useCar';
import { useNarrow } from './useNarrow';

function FlowNote({ id }: { id: FlowId }) {
  return useDrive((state) => flowNote(id, state.live));
}

/** Says what each visible flow is doing now. */
export function FlowNotes() {
  const flows = useCar((state) => state.flows);
  const shown = FLOWS.filter(({ id }) => flows.includes(id));
  if (shown.length === 0) return null;
  return (
    <div className="flow-notes">
      <ul>
        {shown.map(({ id, name, color }) => (
          <li key={id}>
            <i className="swatch" style={{ background: color }} />
            <span>
              <strong>{name}.</strong> <FlowNote id={id} />
            </span>
          </li>
        ))}
      </ul>
      <small>Markers show direction and more or less flow, not the real speed.</small>
    </div>
  );
}

/** Turns moving air, fuel and so on on and off. */
export function FlowBar() {
  const flows = useCar((state) => state.flows);
  const xray = useCar((state) => state.mode === 'xray');
  const toggleFlow = useCar((state) => state.toggleFlow);
  // Flows exist only in X-ray. A small picture has no room for buttons that wait for it.
  if (useNarrow() && !xray) return null;
  return (
    <div className="flow-bar segmented" role="group" aria-label="Show what flows">
      {FLOWS.map(({ id, name, color }) => (
        <button
          key={id}
          type="button"
          aria-pressed={flows.includes(id)}
          onClick={() => toggleFlow(id)}
        >
          <i className="swatch" style={{ background: color }} />
          {name}
        </button>
      ))}
    </div>
  );
}
