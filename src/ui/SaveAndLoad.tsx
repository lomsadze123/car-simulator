import { useRef, useState } from 'react';
import { exportCase, type Case } from '../diagnosis/case';
import { useCases } from '../store/useCases';

function download(saved: Case) {
  const url = URL.createObjectURL(new Blob([exportCase(saved)], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'my-car.json';
  link.click();
  URL.revokeObjectURL(url);
}

/** One file holds everything about my car: symptoms, checks, details and the service log. */
export function SaveAndLoad() {
  const mine = useCases((state) => state.mine);
  const importMine = useCases((state) => state.importMine);
  const picker = useRef<HTMLInputElement>(null);
  const [before, setBefore] = useState<Case | null>(null);
  const [message, setMessage] = useState('');

  const load = async (file: File) => {
    const text = await file.text();
    const loaded = importMine(text);
    setBefore(loaded ? mine : null);
    setMessage(loaded ? 'Loaded.' : 'This is not a file saved from this page.');
  };
  const undo = () => {
    if (before) importMine(exportCase(before));
    setBefore(null);
    setMessage('');
  };
  return (
    <>
      <div className="action-row">
        <button type="button" className="action" onClick={() => download(mine)}>
          Save as file
        </button>
        <button type="button" className="action" onClick={() => picker.current?.click()}>
          Load a file
        </button>
        {before && (
          <button type="button" className="action" onClick={undo}>
            Undo loading
          </button>
        )}
      </div>
      <input
        ref={picker}
        type="file"
        accept="application/json,.json"
        hidden
        onChange={(event) => {
          const file = event.target.files?.[0];
          // Cleared, so that the same file can be picked again.
          event.target.value = '';
          if (file) void load(file);
        }}
      />
      <p role="status">{message}</p>
    </>
  );
}
