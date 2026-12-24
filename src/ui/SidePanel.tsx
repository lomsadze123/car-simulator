import { useEffect, useRef } from 'react';
import { useCar, type Panel } from '../store/useCar';
import { useDue } from '../store/useDue';
import { CasePanel } from './CasePanel';
import { DriveBar } from './DriveBar';
import { PartPanel } from './PartPanel';
import { ServiceLog } from './ServiceLog';
import { useNarrow } from './useNarrow';

const TABS: readonly { id: Panel; name: string }[] = [
  { id: 'parts', name: 'Parts' },
  { id: 'drive', name: 'Drive' },
  { id: 'find', name: 'Find a problem' },
  { id: 'mine', name: 'My car' },
  { id: 'service', name: 'Service' },
];

function Content({ panel }: { panel: Panel }) {
  if (panel === 'drive') return <DriveBar />;
  if (panel === 'parts') return <PartPanel />;
  if (panel === 'service') return <ServiceLog />;
  return <CasePanel name={panel} />;
}

export function SidePanel() {
  const narrow = useNarrow();
  const chosen = useCar((state) => state.panel);
  const part = useCar((state) => state.selected);
  const showPanel = useCar((state) => state.showPanel);
  const due = useDue().filter(({ state }) => state === 'due').length;
  const panel = chosen === 'drive' && !narrow ? 'parts' : chosen;

  // In the narrow layout the whole page scrolls. A new tab or part starts at its top.
  const content = panel === 'parts' ? part : panel;
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [content]);

  // On a phone the row of tabs can be wider than the screen.
  const tabs = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const current = tabs.current?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (tabs.current && current) tabs.current.scrollLeft = current.offsetLeft - 16;
  }, [panel]);

  return (
    // A new element for each tab, so that every tab starts at its top.
    <aside className="panel" key={panel}>
      <div ref={tabs} className="panel-tabs" role="group" aria-label="Panel">
        {TABS.filter(({ id }) => narrow || id !== 'drive').map(({ id, name }) => (
          <button key={id} type="button" aria-pressed={panel === id} onClick={() => showPanel(id)}>
            {name}
            {id === 'service' && due > 0 && (
              <span className="count" aria-label={`${due} due`}>
                {due}
              </span>
            )}
          </button>
        ))}
      </div>
      <Content panel={panel} />
    </aside>
  );
}
