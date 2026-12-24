import { SOURCES, type Source } from '../data/sources';
import { formatSpec, SPECS, type Confidence, type Spec, type SpecId } from '../data/specs';

const TRUST: Record<Confidence, string> = {
  bulletin: 'Mitsubishi bulletin',
  published: 'Published',
  approximate: 'Approximate, not confirmed',
};

export function SpecTable({ ids }: { ids: readonly SpecId[] }) {
  return (
    <dl className="specs">
      {ids.map((id) => {
        const spec: Spec = SPECS[id];
        const source: Source = SOURCES[spec.source];
        return (
          <div key={id}>
            <dt>{spec.label}</dt>
            <dd>
              {formatSpec(spec)}
              <small className={spec.confidence}>
                {source.url ? (
                  <a href={source.url} target="_blank" rel="noreferrer" title={source.title}>
                    {TRUST[spec.confidence]}
                  </a>
                ) : (
                  TRUST[spec.confidence]
                )}
              </small>
            </dd>
          </div>
        );
      })}
    </dl>
  );
}
