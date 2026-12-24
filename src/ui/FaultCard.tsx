import { FAULTS } from '../data/faults';
import type { FaultId } from '../sim/faults';
import { useDrive } from '../store/drive';
import { useShowFault } from './useShowFault';

/** Break one part, see what happens, and fix it again. */
export function FaultCard({ id }: { id: FaultId }) {
  const broken = useDrive((state) => state.live.faults[id] > 0);
  const { name, what, notice, code, demo } = FAULTS[id];
  const stored = useDrive((state) => code !== undefined && state.live.codes.includes(code));
  const breakPart = useDrive((state) => state.breakPart);
  const fix = useDrive((state) => state.fix);
  const show = useShowFault();
  return (
    <section className="fault" data-broken={broken} aria-label={name}>
      <h3>{broken ? `Broken now: ${name}` : name}</h3>
      <p>{what}</p>
      {broken && (
        <dl>
          <dt>What you notice</dt>
          <dd>{notice}</dd>
          <dt>Where to look</dt>
          <dd>{demo.watch}</dd>
          {code && (
            <>
              <dt>Code {code}</dt>
              <dd>{stored ? 'Stored. The check engine light is on.' : 'Not stored yet.'}</dd>
            </>
          )}
        </dl>
      )}
      <div className="actions">
        <button type="button" className="main" onClick={() => show(id)}>
          {broken ? 'Show it again' : 'Break it and show me'}
        </button>
        {broken ? (
          <button type="button" onClick={() => fix(id)}>
            Fix it
          </button>
        ) : (
          <button type="button" onClick={() => breakPart(id)}>
            Break it only
          </button>
        )}
      </div>
      <small>
        {broken
          ? 'Fixing it here also clears the codes. On a real car, that is done with a scan tool.'
          : 'Showing it starts a new drive that makes the fault easy to notice.'}
      </small>
    </section>
  );
}
