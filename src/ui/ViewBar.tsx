import { VIEWS } from '../data/views';
import type { Mode } from '../data/modes';
import { useSound } from '../store/sound';
import { useCar } from '../store/useCar';

const MODES: readonly { id: Mode; name: string }[] = [
  { id: 'solid', name: 'Solid' },
  { id: 'xray', name: 'X-ray' },
  { id: 'explode', name: 'Exploded' },
  { id: 'cut', name: 'Cutaway' },
];

function SoundButton() {
  const { sound, toggleSound } = useSound();
  return (
    <div className="segmented">
      <button
        type="button"
        aria-pressed={sound === 'on'}
        disabled={sound === 'none'}
        onClick={toggleSound}
      >
        {sound === 'none' ? 'No sound here' : 'Sound'}
      </button>
    </div>
  );
}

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
      <div className="view-tools">
        <div className="segmented" role="group" aria-label="Display">
          {MODES.map(({ id, name }) => (
            <button key={id} type="button" aria-pressed={mode === id} onClick={() => setMode(id)}>
              {name}
            </button>
          ))}
        </div>
        <SoundButton />
      </div>
    </div>
  );
}
