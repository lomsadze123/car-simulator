import { useState } from 'react';
import { getPart, partsInSystem } from '../data/parts';
import { SYSTEMS, type SystemId } from '../data/systems';
import { useCar } from '../store/useCar';

export function SystemList() {
  const selected = useCar((state) => state.selected);
  const reveal = useCar((state) => state.reveal);
  const hover = useCar((state) => state.hover);
  const [open, setOpen] = useState<SystemId | null>('engine');

  // Clicking a part on the car opens its system here, so the list always shows where you are.
  const [lastSelected, setLastSelected] = useState(selected);
  if (selected !== lastSelected) {
    setLastSelected(selected);
    if (selected) setOpen(getPart(selected).system);
  }

  return (
    <nav className="systems" aria-label="Car systems">
      {SYSTEMS.map((system) => {
        const isOpen = open === system.id;
        return (
          <section key={system.id}>
            <h2>
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setOpen(isOpen ? null : system.id)}
              >
                {system.name}
              </button>
            </h2>
            {isOpen && (
              <ul>
                {partsInSystem(system.id).map((part) => (
                  <li key={part.id}>
                    <button
                      type="button"
                      aria-current={selected === part.id || undefined}
                      onClick={() => reveal(part.id)}
                      onPointerEnter={() => hover(part.id)}
                      onPointerLeave={() => hover(null)}
                    >
                      {part.name}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        );
      })}
    </nav>
  );
}
