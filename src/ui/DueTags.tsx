import { useEffect, useRef } from 'react';
import { tagElements } from '../scene/service/tagElements';
import { dueParts, type DuePart } from '../service/due';
import { useCar } from '../store/useCar';
import { useDue } from '../store/useDue';

function DueTag({ part, due, work }: DuePart) {
  const lookAt = useCar((state) => state.lookAt);
  const tag = useRef<HTMLButtonElement>(null);
  const line = useRef<SVGLineElement>(null);
  useEffect(() => {
    if (tag.current && line.current)
      tagElements.set(part, { tag: tag.current, line: line.current });
    return () => void tagElements.delete(part);
  }, [part]);
  return (
    <li>
      <svg aria-hidden="true">
        <line ref={line} markerStart="url(#tag-dot)" />
      </svg>
      <button ref={tag} type="button" data-due={due} onClick={() => lookAt(part)}>
        {work.map((item) => (
          <span key={item.name}>
            {item.name} <small>{item.due ? 'due' : 'due soon'}</small>
          </span>
        ))}
      </button>
    </li>
  );
}

/** Hangs a tag on every part that needs service. Shown while the service log is open. */
export function DueTags() {
  const open = useCar((state) => state.panel === 'service');
  const tags = dueParts(useDue());
  if (!open || tags.length === 0) return null;
  return (
    <>
      <svg width="0" height="0" aria-hidden="true">
        <marker id="tag-dot" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="5" markerHeight="5">
          <circle cx="5" cy="5" r="4" />
        </marker>
      </svg>
      <ul className="due-tags" aria-label="Service due on the car">
        {tags.map((tag) => (
          <DueTag key={tag.part} {...tag} />
        ))}
      </ul>
    </>
  );
}
