import type { PartId } from '../data/parts';
import { getServiceItem } from '../data/service';
import { leftText } from '../service/due';
import { useCar } from '../store/useCar';
import { useDue } from '../store/useDue';

/** What the service log says about one part. */
export function ServiceNote({ id }: { id: PartId }) {
  const showPanel = useCar((state) => state.showPanel);
  const here = useDue().filter((due) => getServiceItem(due.id).part === id);
  if (here.length === 0) return null;
  return (
    <section aria-label="Service">
      <h2>Service</h2>
      {here.map((due) => (
        <p key={due.id}>
          {getServiceItem(due.id).name}:{' '}
          {leftText(due) || (due.last ? `last done ${due.last.date}` : 'nothing written down yet')}
        </p>
      ))}
      <div className="action-row">
        <button type="button" className="action" onClick={() => showPanel('service')}>
          Open the service log
        </button>
      </div>
    </section>
  );
}
