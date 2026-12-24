import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import {
  CatmullRomCurve3,
  Color,
  ConeGeometry,
  InstancedMesh,
  MathUtils,
  Matrix4,
  Quaternion,
  SphereGeometry,
  TubeGeometry,
  Vector3,
  type BufferGeometry,
} from 'three';
import {
  CLEANED,
  FLOWS,
  HIGH_PRESSURE,
  HOT_COOLANT,
  LOW_PRESSURE,
  type Flow,
} from '../../data/flows';
import { MISSING_CYLINDER } from '../../sim/engine';
import { flowRates, type FlowId, type FlowRates } from '../../sim/flows';
import { clamp } from '../../sim/math';
import { snapshot, type Live } from '../../sim/readings';
import { car } from '../../store/drive';
import { motion } from '../../store/motion';
import { useCar, type SlowMotion } from '../../store/useCar';
import type { Vec3 } from '../../data/views';
import { createBender } from '../suspension/bend';
import { gate, LANES, type Lane } from './lanes';

/** Speed of the markers at full flow, m/s. Slower with slow motion, but never frozen. */
const FULL_SPEED: Record<SlowMotion, number> = { 1: 1.1, 0.1: 0.6, 0.02: 0.22 };
/** Distance between markers, m. */
const SPACING: Record<FlowId, number> = {
  air: 0.045,
  fuel: 0.05,
  exhaust: 0.05,
  coolant: 0.045,
  oil: 0.04,
  power: 0.07,
  brake: 0.045,
  refrigerant: 0.04,
  'cabin-air': 0.04,
  current: 0.05,
};
/** Markers grow from nothing over this distance at both ends of a lane, m. */
const FADE = 0.03;
const SAMPLES_PER_METRE = 120;

/** Gas has pointed markers, liquid has drops, power has large arrows. All point along +y. */
const MARKERS: Record<'gas' | 'liquid' | 'power', BufferGeometry> = {
  gas: new ConeGeometry(0.0075, 0.023, 10),
  liquid: new SphereGeometry(0.0065, 12, 8).scale(1, 1.6, 1),
  power: new ConeGeometry(0.0115, 0.034, 16),
};
const GASES: readonly FlowId[] = ['air', 'exhaust', 'cabin-air', 'current'];
const markerOf = (flow: FlowId) =>
  flow === 'power' ? 'power' : GASES.includes(flow) ? 'gas' : 'liquid';

const UP = new Vector3(0, 1, 0);
const ENGINE_BAY = new Vector3(1.4, 0.5, 0);

interface Track extends Lane {
  curve: CatmullRomCurve3;
  length: number;
  points3: Vector3[];
  turns: Quaternion[];
  count: number;
  /** Index of its first marker in the shared mesh. */
  start: number;
  /** Fraction of the lane that the first marker has travelled. */
  offset: number;
  rateNow: number;
}

function buildTracks(flow: FlowId): Track[] {
  let start = 0;
  return LANES.filter((lane) => lane.flow === flow).map((lane) => {
    const curve = new CatmullRomCurve3(lane.points.map((p) => new Vector3(...p)));
    curve.arcLengthDivisions = 400;
    const length = curve.getLength();
    const samples = Math.max(20, Math.round(length * SAMPLES_PER_METRE));
    const at = Array.from({ length: samples + 1 }, (_, i) => i / samples);
    const count = Math.max(2, Math.round(length / SPACING[flow]));
    const track: Track = {
      ...lane,
      curve,
      length,
      points3: at.map((t) => curve.getPointAt(t)),
      turns: at.map((t) => new Quaternion().setFromUnitVectors(UP, curve.getTangentAt(t))),
      count,
      start,
      offset: 0,
      rateNow: 0,
    };
    start += count;
    return track;
  });
}

const colors = {
  air: new Color(FLOWS[0]?.color),
  fuel: new Color(FLOWS[1]?.color),
  exhaust: new Color(FLOWS[2]?.color),
  coolant: new Color(FLOWS[3]?.color),
  power: new Color(FLOWS[5]?.color),
  cleaned: new Color(CLEANED),
  hot: new Color(HOT_COOLANT),
  lost: new Color('#b3141f'),
  high: new Color(HIGH_PRESSURE),
  low: new Color(LOW_PRESSURE),
};

/** Coolant colour by temperature. */
const warmth = (celsius: number) => clamp((celsius - 20) / 70, 0, 1);

/** Air for the cabin, from a cold day to a hot heater. */
const warmAir = (celsius: number) => clamp((celsius - 8) / 45, 0, 1);

function paint(out: Color, own: Color, track: Track, index: number, t: number, state: State) {
  const { live, rates } = state;
  const atRadiator = MathUtils.lerp(live.ambient, live.coolant, live.thermostat > 0.05 ? 1 : 0.1);
  // The real difference is smaller. It is drawn larger so that you can see the cooling.
  const cooled = MathUtils.lerp(live.ambient, atRadiator, 0.45);
  switch (track.look) {
    case 'plain':
      return out.copy(own);
    case 'burned': {
      const unburned =
        live.faults.misfire > 0 && track.pulse?.cylinder === MISSING_CYLINDER && index % 3 !== 0;
      return out.copy(unburned ? colors.fuel : colors.exhaust);
    }
    case 'cleaned':
      return out.lerpColors(colors.exhaust, colors.cleaned, rates.cleaned);
    case 'outside-air':
      return out.copy(colors.air);
    case 'lost':
      return out.lerpColors(colors.power, colors.lost, Math.min(1, t * 3));
    case 'coolant-engine':
      return out.lerpColors(colors.coolant, colors.hot, warmth(live.coolant));
    case 'coolant-out':
      return out.lerpColors(colors.coolant, colors.hot, warmth(atRadiator));
    case 'coolant-radiator':
      return out.lerpColors(
        colors.coolant,
        colors.hot,
        warmth(MathUtils.lerp(atRadiator, cooled, t)),
      );
    case 'high-pressure':
      return out.copy(colors.high);
    case 'low-pressure':
      return out.copy(colors.low);
    case 'air-outside':
      return out.lerpColors(own, colors.hot, warmAir(live.ambient));
    case 'air-cooled':
      return out.lerpColors(own, colors.hot, warmAir(live.climate.evaporator));
    case 'air-vent':
      return out.lerpColors(own, colors.hot, warmAir(live.climate.vent));
    case 'coolant-back':
      return out.lerpColors(colors.coolant, colors.hot, warmth(cooled));
  }
}

interface State {
  live: Live;
  rates: FlowRates;
}

/** The drive shafts tilt from their inner to their outer joint. */
const shaftShare = ([, , z]: Vec3) => clamp((Math.abs(z) - 0.2) / 0.42, 0, 1);

const matrix = new Matrix4();
const place = new Vector3();
const flipped = new Quaternion();
const HALF_TURN = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), Math.PI);
const size = new Vector3();
const color = new Color();

/** Moves the markers of one flow along their lanes. */
function Markers({ flow }: { flow: Flow }) {
  const mesh = useRef<InstancedMesh>(null);
  // Positions live here and change every frame, so they stay out of React's sight.
  const tracks = useRef<Track[] | null>(null);
  const benders = useRef<Record<'hose' | 'shaft', ReturnType<typeof createBender>> | null>(null);
  const count = useMemo(() => buildTracks(flow.id).reduce((sum, t) => sum + t.count, 0), [flow]);
  const own = useMemo(() => new Color(flow.color), [flow]);

  useFrame(({ camera }, delta) => {
    if (!mesh.current) return;
    tracks.current ??= buildTracks(flow.id);
    benders.current ??= { hose: createBender(), shaft: createBender(shaftShare) };
    benders.current.hose.update(car, motion.wheel);
    benders.current.shaft.update(car, motion.wheel);
    const seconds = Math.min(delta, 0.1);
    const { slow } = useCar.getState();
    const live = snapshot(car);
    const state: State = { live, rates: flowRates(live) };
    // From far away, markers of true size would be single pixels.
    const zoom = clamp(camera.position.distanceTo(ENGINE_BAY) / 2, 0.8, 2.2);

    for (const track of tracks.current) {
      track.rateNow = MathUtils.damp(track.rateNow, state.rates[track.rate], 6, seconds);
      const pulse = track.pulse ? gate(track.pulse, motion.crank, slow) : 1;
      const travelled = track.rateNow * pulse * FULL_SPEED[slow] * seconds;
      track.offset = MathUtils.euclideanModulo(track.offset + travelled / track.length, 1);
      const filled = track.filled ? state.rates[track.filled] : 1;
      const present = track.vanishes ? clamp(Math.abs(track.rateNow) / 0.06, 0, 1) : filled;

      for (let i = 0; i < track.count; i++) {
        const t = (i / track.count + track.offset) % 1;
        const edge = clamp((Math.min(t, 1 - t) * track.length) / FADE, 0, 1);
        const sample = Math.round(t * (track.points3.length - 1));
        const point = track.points3[sample];
        const turn = track.turns[sample];
        if (!point || !turn) continue;
        const backwards = track.rateNow < 0;
        size.setScalar(Math.max(1e-4, present * edge * zoom));
        place.copy(point);
        if (track.follows) benders.current[track.follows].apply(place);
        matrix.compose(
          place,
          backwards ? flipped.multiplyQuaternions(turn, HALF_TURN) : turn,
          size,
        );
        mesh.current.setMatrixAt(track.start + i, matrix);
        mesh.current.setColorAt(track.start + i, paint(color, own, track, i, t, state));
      }
    }
    mesh.current.instanceMatrix.needsUpdate = true;
    if (mesh.current.instanceColor) mesh.current.instanceColor.needsUpdate = true;
  });

  return (
    <instancedMesh
      ref={mesh}
      args={[MARKERS[markerOf(flow.id)], undefined, count]}
      frustumCulled={false}
      renderOrder={10}
      raycast={() => null}
    >
      {/* Drawn last and through everything, like arrows on a workshop drawing. */}
      <meshBasicMaterial transparent depthTest={false} depthWrite={false} toneMapped={false} />
    </instancedMesh>
  );
}

/** Thin channels where the car model has no pipe of its own. */
function Channels({ flow }: { flow: Flow }) {
  const shapes = useMemo(
    () =>
      LANES.filter((lane) => lane.flow === flow.id && lane.channel).map((lane) => {
        const curve = new CatmullRomCurve3(lane.points.map((p) => new Vector3(...p)));
        return new TubeGeometry(curve, lane.points.length * 10, 0.0085, 8);
      }),
    [flow],
  );
  return shapes.map((shape) => (
    <mesh key={shape.uuid} geometry={shape} renderOrder={9} raycast={() => null}>
      <meshBasicMaterial
        color={flow.color}
        transparent
        opacity={0.16}
        depthTest={false}
        depthWrite={false}
        toneMapped={false}
      />
    </mesh>
  ));
}

export function Flows() {
  const flows = useCar((state) => state.flows);
  return FLOWS.filter(({ id }) => flows.includes(id)).map((flow) => (
    <group key={flow.id}>
      <Channels flow={flow} />
      <Markers flow={flow} />
    </group>
  ));
}
