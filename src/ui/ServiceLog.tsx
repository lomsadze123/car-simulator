import { useState } from 'react';
import { getServiceItem, SERVICE_ITEMS, type ServiceId } from '../data/service';
import { leftText, type Due, type DueState, type ServiceEntry } from '../service/due';
import { useCar } from '../store/useCar';
import { today, useCases } from '../store/useCases';
import { useDue } from '../store/useDue';
import { SaveAndLoad } from './SaveAndLoad';
import { SourceLink } from './SourceLink';

const LEVEL: Record<DueState, string> = {
  due: 'due',
  soon: 'due soon',
  fine: 'fine',
  'needs miles': 'needs mileage',
  'not logged': 'not logged',
  'no interval': 'no interval',
};

const HINT: Partial<Record<DueState, string>> = {
  'needs miles': 'Fill in the mileage of the car, and of the last time, to see the miles left.',
  'not logged': 'Write down when it was last done. Without that, nobody can say when it is due.',
  'no interval': 'Copy the interval from your maintenance booklet to see when it is due.',
};

const inNumbers = (value: number) => value.toLocaleString('en-US');

function lastText({ date, miles }: ServiceEntry) {
  return miles === null ? date : `${date} at ${inNumbers(miles)} miles`;
}

function WorkForm({ id }: { id: ServiceId }) {
  const miles = useCases((state) => state.mine.miles);
  const written = useCases((state) => state.mine.service.log.length);
  const logService = useCases((state) => state.logService);
  const { once } = getServiceItem(id);
  return (
    <form
      // Starts again with fresh values after something was written down.
      key={`${written}-${miles}`}
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        const text = (name: string) => String(data.get(name) ?? '').trim();
        const at = text('miles');
        logService({
          item: id,
          date: text('date'),
          miles: at === '' ? null : Number(at),
          note: text('note'),
        });
      }}
    >
      <div className="details">
        <label>
          Date
          <input
            type="date"
            name="date"
            required
            min="2014-01-01"
            max={today()}
            defaultValue={today()}
          />
        </label>
        <label>
          Miles
          <input type="number" name="miles" min={0} max={999_999} defaultValue={miles ?? ''} />
        </label>
      </div>
      <div className="details">
        <label>
          {once ? 'What was done' : 'Note (oil type, workshop, price)'}
          <input type="text" name="note" required={once} />
        </label>
      </div>
      <div className="action-row">
        <button type="submit" className="action">
          Write it down
        </button>
      </div>
    </form>
  );
}

function IntervalFields({ id }: { id: ServiceId }) {
  const every = useCases((state) => state.mine.service.intervals[id]);
  const setServiceInterval = useCases((state) => state.setServiceInterval);
  const read = (value: number) => (value >= 1 ? Math.round(value) : null);
  return (
    <div className="details">
      <label>
        Every (miles)
        <input
          type="number"
          min={1}
          value={every?.miles ?? ''}
          onChange={(event) => setServiceInterval(id, { miles: read(event.target.valueAsNumber) })}
        />
      </label>
      <label>
        or every (months)
        <input
          type="number"
          min={1}
          value={every?.months ?? ''}
          onChange={(event) => setServiceInterval(id, { months: read(event.target.valueAsNumber) })}
        />
      </label>
    </div>
  );
}

function ItemFold({ due }: { due: Due }) {
  const lookAt = useCar((state) => state.lookAt);
  const { name, why, note, part, source } = getServiceItem(due.id);
  const left = leftText(due);
  return (
    <details className="fold">
      <summary>
        {name}
        <span className="level" data-level={due.state}>
          {LEVEL[due.state]}
        </span>
      </summary>
      <div className="fold-body">
        {left && (
          <p>
            <strong>{left}.</strong>
          </p>
        )}
        {due.last && <p>Last done {lastText(due.last)}.</p>}
        {HINT[due.state] && <p>{HINT[due.state]}</p>}
        <p>{why}</p>
        {note && (
          <p>
            <strong>Good to know:</strong> {note}
          </p>
        )}
        <h4>Interval</h4>
        <IntervalFields id={due.id} />
        <h4>I had it done</h4>
        <WorkForm id={due.id} />
        {part && (
          <div className="action-row">
            <button type="button" className="action" onClick={() => lookAt(part)}>
              Show the part
            </button>
          </div>
        )}
        <small>
          Source: <SourceLink id={source} />
        </small>
      </div>
    </details>
  );
}

function History() {
  const log = useCases((state) => state.mine.service.log);
  const logService = useCases((state) => state.logService);
  const removeService = useCases((state) => state.removeService);
  const [removed, setRemoved] = useState<ServiceEntry | null>(null);
  return (
    <section aria-label="Done so far">
      <h2>Done so far</h2>
      {log.length === 0 && <p>Nothing written down yet.</p>}
      <ul className="campaigns">
        {log.map((entry, i) => {
          const { name } = getServiceItem(entry.item);
          return (
            <li key={`${entry.date}-${entry.item}-${i}`}>
              <strong>{name}</strong>
              <span>
                {lastText(entry)}
                {entry.note && `. ${entry.note}`}
              </span>
              <div className="action-row">
                <button
                  type="button"
                  className="action"
                  aria-label={`Remove: ${name}, ${entry.date}`}
                  onClick={() => {
                    removeService(entry);
                    setRemoved(entry);
                  }}
                >
                  Remove
                </button>
              </div>
            </li>
          );
        })}
      </ul>
      <div role="status">
        {removed && (
          <p>
            Removed {getServiceItem(removed.item).name}, {removed.date}.{' '}
            <button
              type="button"
              className="action"
              onClick={() => {
                logService(removed);
                setRemoved(null);
              }}
            >
              Put it back
            </button>
          </p>
        )}
      </div>
    </section>
  );
}

function Attention({ list }: { list: readonly Due[] }) {
  const lookAt = useCar((state) => state.lookAt);
  const now = list.filter(({ state }) => state === 'due' || state === 'soon');
  const known = now.length > 0 || list.some(({ state }) => state === 'fine');
  if (!known) return null;
  return (
    <section aria-label="Needs attention">
      <h2>Needs attention</h2>
      {now.length === 0 && <p>Nothing with an interval and a date is due.</p>}
      <ul className="campaigns attention">
        {now.map((due) => {
          const { name, part } = getServiceItem(due.id);
          return (
            <li key={due.id}>
              <strong>{name}</strong>
              <span>{leftText(due)}</span>
              {part && (
                <button
                  type="button"
                  className="action"
                  aria-label={`Show the part: ${name}`}
                  onClick={() => lookAt(part)}
                >
                  Show
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** Work done on the car, and what comes next. */
export function ServiceLog() {
  const list = useDue();
  const miles = useCases((state) => state.mine.miles);
  const saved = useCases((state) => state.saved);
  const setDetails = useCases((state) => state.setDetails);
  return (
    <div className="case">
      <h1>Service</h1>
      <p>Write down work on your car and see what comes next. It stays in this browser.</p>
      {!saved && (
        <ul className="alerts" role="alert">
          <li>This browser did not save the last change. Use “Save as file” below.</li>
        </ul>
      )}
      <div className="details">
        <label>
          Miles on the car now
          <input
            type="number"
            min={0}
            step={1}
            value={miles ?? ''}
            onChange={(event) => {
              const value = event.target.valueAsNumber;
              setDetails({ miles: value >= 0 ? value : null });
            }}
          />
        </label>
      </div>
      <Attention list={list} />
      <h2>Regular work</h2>
      <p>
        The intervals start empty on purpose. Websites disagree, for CVT fluid from 30,000 to 80,000
        miles. Copy them from the maintenance booklet of your car, or ask a dealer.
      </p>
      <div className="service-items">
        {SERVICE_ITEMS.map(({ id }) => {
          // The order stays the same while you type. What is due stands above.
          const due = list.find((other) => other.id === id);
          return due && <ItemFold key={id} due={due} />;
        })}
      </div>
      <h2>Repair or other work</h2>
      <p>{getServiceItem('repair').why}</p>
      <WorkForm id="repair" />
      <History />
      <SaveAndLoad />
      <small>The file also holds your symptoms, checks and details from “My car”.</small>
    </div>
  );
}
