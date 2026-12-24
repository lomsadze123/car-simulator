import { FAULTS } from '../data/faults';
import { FAULT_SOUNDS } from '../data/faultSounds';
import type { FaultId } from '../sim/faults';
import { useDrive } from '../store/drive';
import { useSound } from '../store/sound';
import { useShowFault } from './useShowFault';

/** Turns the rest of the car down. A noise that is missing cannot be picked out like this. */
function OnlyThis({ id }: { id: FaultId }) {
  const { sound, only, hearOnly } = useSound();
  if (sound === 'none') return null;
  return (
    <button
      type="button"
      aria-pressed={only === id}
      onClick={() => hearOnly(only === id ? null : id)}
    >
      Only this sound
    </button>
  );
}

/** Break one part, see what happens, and fix it again. */
export function FaultCard({ id }: { id: FaultId }) {
  const broken = useDrive((state) => state.live.faults[id] > 0);
  const { name, what, notice, code, demo } = FAULTS[id];
  const stored = useDrive((state) => code !== undefined && state.live.codes.includes(code));
  const breakPart = useDrive((state) => state.breakPart);
  const fix = useDrive((state) => state.fix);
  const show = useShowFault();
  const heard = FAULT_SOUNDS[id];
  return (
    <section className="fault" data-broken={broken} aria-label={name}>
      <h3>{broken ? `Broken now: ${name}` : name}</h3>
      <p>{what}</p>
      {broken && (
        <dl>
          <dt>What you notice</dt>
          <dd>{notice}</dd>
          {heard && (
            <>
              <dt>What you hear</dt>
              <dd>{heard.hear}</dd>
            </>
          )}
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
        {broken && heard && heard.change !== 'less' && <OnlyThis id={id} />}
      </div>
      <small>
        {broken
          ? 'Fixing it here also clears the codes. On a real car, that is done with a scan tool.'
          : 'Showing it starts a new drive that makes the fault easy to notice.'}
      </small>
    </section>
  );
}
