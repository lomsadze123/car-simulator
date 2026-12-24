import { faultsOfPart } from '../data/faults';
import { getPart, type PartId } from '../data/parts';
import { CAR_SUMMARY } from '../data/specs';
import { partReadings } from '../sim/live';
import { useDrive } from '../store/drive';
import { useCar } from '../store/useCar';
import { FaultCard } from './FaultCard';
import { FaultList } from './FaultList';
import { PieceKey } from './PieceKey';
import { SensorChart } from './SensorChart';
import { SpecTable } from './SpecTable';
import { ServiceNote } from './ServiceNote';
import { StrokeStrip } from './StrokeStrip';
import { SystemList } from './SystemList';
import { useNarrow } from './useNarrow';

function CarSummary() {
  const narrow = useNarrow();
  return (
    <>
      <h1>2015 Outlander Sport</h1>
      <p>2.0 front-wheel drive with CVT. Click any part on the car, or pick one from the list.</p>
      {narrow && <SystemList />}
      <FaultList />
      <SpecTable ids={CAR_SUMMARY} />
    </>
  );
}

const WITH_SENSOR_CHART: readonly PartId[] = ['catalyst', 'o2-upstream', 'o2-downstream'];

const WITH_STROKES: readonly PartId[] = [
  'pistons',
  'crankshaft',
  'camshafts',
  'valves',
  'ignition-coils',
];

/** Faults of this part. Broken ones come first in the panel, because they need watching. */
function Faults({ id, broken }: { id: PartId; broken: boolean }) {
  const faults = useDrive((state) => state.live.faults);
  return faultsOfPart(id)
    .filter((fault) => faults[fault] > 0 === broken)
    .map((fault) => <FaultCard key={fault} id={fault} />);
}

function RightNow({ id }: { id: PartId }) {
  const live = useDrive((state) => state.live);
  const readings = partReadings(id, live);
  const strokes = WITH_STROKES.includes(id);
  if (readings.length === 0 && !strokes) return null;
  return (
    <section className="right-now" aria-label="Right now">
      <h2>Right now</h2>
      <dl>
        {readings.map(({ label, value }) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      {strokes && <StrokeStrip />}
      {WITH_SENSOR_CHART.includes(id) && <SensorChart />}
      <small>Simulated with typical values, not read from your car.</small>
    </section>
  );
}

export function PartPanel() {
  const selected = useCar((state) => state.selected);
  const select = useCar((state) => state.select);
  if (!selected) {
    return <CarSummary />;
  }

  const part = getPart(selected);
  return (
    <div className="part">
      <button type="button" className="close" onClick={() => select(null)} aria-label="Close part">
        ×
      </button>
      <h1>{part.name}</h1>
      <p className="lead">{part.does}</p>
      <Faults id={selected} broken />
      <RightNow id={selected} />
      <h2>How it works</h2>
      <p>{part.works}</p>
      <PieceKey id={selected} />
      <h2>When it fails</h2>
      <p>{part.fails}</p>
      <Faults id={selected} broken={false} />
      <h2>How to check</h2>
      <p>{part.check}</p>
      <ServiceNote id={selected} />
      {part.specs && <SpecTable ids={part.specs} />}
    </div>
  );
}
