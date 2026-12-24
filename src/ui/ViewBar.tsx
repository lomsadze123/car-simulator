import { VIEWS } from '../data/views';
import type { Mode } from '../data/modes';
import { useCar } from '../store/useCar';

const MODES: readonly { id: Mode; name: string }[] = [
  { id: 'solid', name: 'Solid' },
  { id: 'xray', name: 'X-ray' },
  { id: 'explode', name: 'Exploded' },
  { id: 'cut', name: 'Cutaway' },
];

export function ViewBar() {
  const { view, mode, showView, setMode } = useCar();
  return (
    <div className="view-bar">
      <div className="segmented" role="group" aria-label="Camera view">
        {VIEWS.map(({ id, name }) => (
          <button key={id} type="button" aria-pressed={view === id} onClick={() => showView(id)}>
            {name}
          </button>
        ))}
      </div>
      <div className="segmented" role="group" aria-label="Display">
        {MODES.map(({ id, name }) => (
          <button key={id} type="button" aria-pressed={mode === id} onClick={() => setMode(id)}>
            {name}
          </button>
        ))}
      </div>
    </div>
  );
}
