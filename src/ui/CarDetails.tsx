import { campaignsFor } from '../diagnosis/case';
import { useCases } from '../store/useCases';
import { SaveAndLoad } from './SaveAndLoad';
import { SourceLink } from './SourceLink';

const COVERS = {
  yes: 'Covers your build month. Ask a dealer if it was done.',
  maybe: 'May cover your car.',
  no: 'Does not cover your build month.',
};

/** Facts about this one car, and which Mitsubishi campaigns they point to. */
export function CarDetails() {
  const { built, miles, notes } = useCases((state) => state.mine);
  const setDetails = useCases((state) => state.setDetails);
  return (
    <section aria-label="Car details">
      <h2>Details</h2>
      <div className="details">
        <label>
          Built (door sticker)
          <input
            type="month"
            placeholder="2015-03"
            min="2014-01"
            max="2015-12"
            value={built ?? ''}
            onChange={(event) => setDetails({ built: event.target.value || null })}
          />
        </label>
        <label>
          Miles
          <input
            type="number"
            min={0}
            step={1000}
            value={miles ?? ''}
            onChange={(event) => {
              const value = event.target.valueAsNumber;
              setDetails({ miles: value >= 0 ? value : null });
            }}
          />
        </label>
      </div>
      <ul className="campaigns">
        {campaignsFor(built).map(({ id, name, covers, only, source }) => (
          <li key={id}>
            <strong>{name}</strong>
            <span>
              {COVERS[covers]} {covers !== 'no' && only} <SourceLink id={source} />
            </span>
          </li>
        ))}
      </ul>
      <h2>Notes</h2>
      <textarea
        aria-label="Notes"
        placeholder="When does it happen? Cold or warm, speed, rpm."
        value={notes}
        onChange={(event) => setDetails({ notes: event.target.value })}
      />
      <SaveAndLoad />
    </section>
  );
}
