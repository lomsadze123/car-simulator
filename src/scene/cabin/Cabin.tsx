import { RoundedBox } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  BufferAttribute,
  Color,
  MathUtils,
  SphereGeometry,
  type BufferGeometry,
  type Group,
  type MeshBasicMaterial,
} from 'three';
import type { PartId } from '../../data/parts';
import type { Vec3 } from '../../data/views';
import { staysClear } from '../../data/modes';
import type { Live } from '../../sim/readings';
import { car, useDrive } from '../../store/drive';
import { useCar } from '../../store/useCar';
import { bar, merge, sheet, spread, type Surface } from '../body/geometry';
import { curve, lerp, windowBase } from '../body/surface';
import { rod } from '../chassis/shapes';
import { PartGroup } from '../PartGroup';
import { LEAN, STEERING_WHEEL } from '../steering/layout';
import { handAngle } from '../steering/SteeringParts';
import { PartMaterial, type Finish } from '../PartMaterial';
import { needleAngle, SPEED_DIAL, TACHO_DIAL, type Dial } from './dials';
import { createDisplay, DIAL_X, DISPLAY, FACE, faceTexture, gateTexture } from './faces';

const SOFT = '#6c797d';
const DARK = '#39454a';
const FABRIC = '#7d8a8d';
const SILVER = '#b9c2c4';
const DRIVER = -0.36;
const KM_PER_MILE = 1.609344;

function Solid(props: { id: PartId; geometry: BufferGeometry; color: string; finish?: Finish }) {
  return (
    <mesh geometry={props.geometry} castShadow receiveShadow>
      <PartMaterial id={props.id} color={props.color} finish={props.finish} />
    </mesh>
  );
}

/** The canvas text needs the web font, so draw it again when that is ready. */
function useFontReady(): boolean {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let mounted = true;
    void document.fonts.load('600 40px Barlow').then(() => {
      if (mounted) setReady(true);
    });
    return () => {
      mounted = false;
    };
  }, []);
  return ready;
}

/** Where the dashboard meets the windshield. */
const glass = (() => {
  const line = spread(-1, 0, 200).map((q) => windowBase(q));
  return (z: number) => {
    const at = line.find((p) => p[2] >= Math.abs(z)) ?? line.at(-1);
    return { x: (at?.[0] ?? 1) - 0.035, y: (at?.[1] ?? 1) + 0.008 };
  };
})();

const DASH_X = curve([
  [0, 1.3],
  [0.3, 0.92],
  [0.52, 0.7],
  [0.6, 0.645],
  [0.68, 0.625],
  [0.82, 0.66],
  [1, 0.79],
]);
const DASH_Y = curve([
  [0, 1.01],
  [0.3, 1.02],
  [0.52, 1.005],
  [0.6, 0.98],
  [0.68, 0.9],
  [0.82, 0.76],
  [1, 0.63],
]);
/** Its front edge goes up to the glass. Without that, you could look into the engine bay. */
const dash: Surface = (z, t) => {
  const { x, y } = glass(z);
  return [
    Math.min(DASH_X(t), x),
    Math.max(DASH_Y(t), lerp(y, DASH_Y(t), Math.min(1, t / 0.05))),
    z,
  ];
};

function Dashboard() {
  const shapes = useMemo(
    () => ({
      top: sheet(dash, spread(-0.76, 0.76, 50), spread(0, 1, 40)),
      line: bar(
        spread(0.24, 0.74, 10).map((z): Vec3 => [0.632, 0.86, z]),
        0.006,
      ),
    }),
    [],
  );
  const vent = (z: number, y: number, width: number) => (
    <group key={z} position={[0.632, y, z]}>
      <RoundedBox args={[0.03, 0.075, width]} radius={0.012} castShadow>
        <PartMaterial id="body-shell" color={SILVER} finish="metal" />
      </RoundedBox>
      {[-0.018, 0, 0.018].map((dy) => (
        <mesh key={dy} position={[-0.014, dy, 0]}>
          <boxGeometry args={[0.008, 0.012, width - 0.018]} />
          <PartMaterial id="body-shell" color={DARK} />
        </mesh>
      ))}
    </group>
  );
  return (
    <PartGroup id="body-shell">
      <Solid id="body-shell" geometry={shapes.top} color={SOFT} />
      <Solid id="body-shell" geometry={shapes.line} color={SILVER} finish="metal" />
      {/* Housing and sunshade of the instruments */}
      <RoundedBox args={[0.2, 0.16, 0.38]} radius={0.03} position={[0.72, 0.98, DRIVER]} castShadow>
        <PartMaterial id="body-shell" color={DARK} />
      </RoundedBox>
      <RoundedBox
        args={[0.2, 0.02, 0.385]}
        radius={0.01}
        position={[0.675, 1.06, DRIVER]}
        rotation={[0, 0, -0.06]}
        castShadow
      >
        <PartMaterial id="body-shell" color={DARK} />
      </RoundedBox>
      {vent(-0.67, 0.93, 0.1)}
      {vent(-0.135, 0.93, 0.065)}
      {vent(0.135, 0.93, 0.065)}
      {vent(0.67, 0.93, 0.1)}
      {/* Centre: screen, climate knobs, side of the console */}
      <RoundedBox args={[0.07, 0.42, 0.24]} radius={0.02} position={[0.66, 0.74, 0]} castShadow>
        <PartMaterial id="body-shell" color={DARK} />
      </RoundedBox>
      <RoundedBox args={[0.02, 0.105, 0.18]} radius={0.006} position={[0.625, 0.915, 0]}>
        <PartMaterial id="body-shell" color="#141c1f" finish="paint" />
      </RoundedBox>
      {[-0.07, 0, 0.07].map((z) => (
        <mesh key={z} position={[0.615, 0.775, z]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.022, 0.025, 0.03, 28]} />
          <PartMaterial id="body-shell" color={SILVER} finish="metal" />
        </mesh>
      ))}
      {/* Covers of the heater box, and of the cabin fan below the glove box */}
      <RoundedBox args={[0.27, 0.34, 0.36]} radius={0.025} position={[0.835, 0.65, 0.01]}>
        <PartMaterial id="body-shell" color={SOFT} />
      </RoundedBox>
      <RoundedBox args={[0.25, 0.19, 0.54]} radius={0.025} position={[0.86, 0.625, 0.45]}>
        <PartMaterial id="body-shell" color={SOFT} />
      </RoundedBox>
      {/* Console between the seats */}
      <RoundedBox
        args={[0.98, 0.15, 0.2]}
        radius={0.03}
        position={[0.17, 0.555, 0]}
        castShadow
        receiveShadow
      >
        <PartMaterial id="body-shell" color={SOFT} />
      </RoundedBox>
      <RoundedBox args={[0.3, 0.09, 0.19]} radius={0.03} position={[-0.17, 0.665, 0]} castShadow>
        <PartMaterial id="body-shell" color={DARK} />
      </RoundedBox>
      {/* Cup holders, next to the parking brake lever */}
      {[0.12, 0.205].map((x) => (
        <mesh key={x} position={[x, 0.627, 0.045]}>
          <cylinderGeometry args={[0.038, 0.038, 0.012, 32]} />
          <PartMaterial id="body-shell" color={DARK} />
        </mesh>
      ))}
      {/* Mirror */}
      <RoundedBox args={[0.025, 0.06, 0.23]} radius={0.012} position={[0.47, 1.43, 0]} castShadow>
        <PartMaterial id="body-shell" color={DARK} />
      </RoundedBox>
      <mesh position={[0.5, 1.47, 0]} rotation={[0, 0, -0.7]}>
        <cylinderGeometry args={[0.008, 0.008, 0.08, 12]} />
        <PartMaterial id="body-shell" color={DARK} />
      </mesh>
    </PartGroup>
  );
}

/** Printed faces are not see-through, so they disappear when X-ray looks for another part. */
const useFaceShown = (id: PartId) =>
  useCar(
    ({ mode, selected }) =>
      mode !== 'xray' || selected === null || selected === id || staysClear(id, selected),
  );

const LIT = new Color('#ffffff');
const UNLIT = new Color('#59666a');

function Needle({ x, dial, read }: { x: number; dial: Dial; read: () => number }) {
  const needle = useRef<Group>(null);
  useFrame((_, delta) => {
    if (!needle.current) return;
    const { rotation } = needle.current;
    rotation.z = MathUtils.damp(rotation.z, needleAngle(dial, read()), 14, delta);
  });
  return (
    <group position={[x, 0, 0.004]}>
      <group ref={needle} rotation={[0, 0, dial.start]}>
        <mesh position={[0.018, 0, 0]}>
          <boxGeometry args={[0.052, 0.0022, 0.001]} />
          <meshBasicMaterial color="#ff5a3c" toneMapped={false} />
        </mesh>
      </group>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.008, 0.009, 0.005, 24]} />
        <PartMaterial id="instrument-cluster" color={DARK} piece />
      </mesh>
    </group>
  );
}

function Cluster() {
  const fontReady = useFontReady();
  const face = useMemo(() => {
    void fontReady;
    return faceTexture();
  }, [fontReady]);
  const display = useMemo(() => {
    void fontReady;
    return createDisplay();
  }, [fontReady]);
  const shown = useFaceShown('instrument-cluster');
  const glow = useRef<MeshBasicMaterial>(null);
  const ignition = useDrive((state) => state.live.ignition);
  const invalidate = useThree((state) => state.invalidate);
  // Not through React: the readings change ten times per second, the display much less often.
  useEffect(() => {
    const draw = ({ live }: { live: Live }) => {
      if (display.draw(live)) invalidate();
    };
    draw(useDrive.getState());
    return useDrive.subscribe(draw);
  }, [display, invalidate]);
  useEffect(() => {
    glow.current?.color.copy(ignition ? LIT : UNLIT);
  }, [ignition]);
  return (
    <PartGroup id="instrument-cluster">
      <group position={[0.605, 0.985, DRIVER]} rotation={[0, -Math.PI / 2, 0]}>
        <group rotation={[-0.22, 0, 0]}>
          <RoundedBox
            args={[FACE.width + 0.02, FACE.height + 0.014, 0.04]}
            radius={0.016}
            position={[0, 0, -0.022]}
          >
            <PartMaterial id="instrument-cluster" color={DARK} />
          </RoundedBox>
          <mesh visible={shown}>
            <planeGeometry args={[FACE.width, FACE.height]} />
            <meshBasicMaterial ref={glow} map={face} toneMapped={false} />
          </mesh>
          <mesh position={[0, 0, 0.001]} visible={shown}>
            <planeGeometry args={[DISPLAY.width, DISPLAY.height]} />
            <meshBasicMaterial map={display.texture} toneMapped={false} />
          </mesh>
          <group visible={shown}>
            <Needle
              x={-DIAL_X}
              dial={TACHO_DIAL}
              read={() => (car.controls.ignition ? car.engine.rpm / 1000 : 0)}
            />
            <Needle
              x={DIAL_X}
              dial={SPEED_DIAL}
              read={() => Math.abs(useDrive.getState().live.speed) / KM_PER_MILE}
            />
          </group>
        </group>
      </group>
    </PartGroup>
  );
}

function SteeringWheel() {
  const id = 'steering-wheel';
  const turning = useRef<Group>(null);
  useFrame(() => {
    // To the right is clockwise for the driver, who looks at it from the other side of the axis.
    if (turning.current) turning.current.rotation.z = -handAngle();
  });
  return (
    <PartGroup id={id}>
      <group position={[...STEERING_WHEEL]} rotation={[0, -Math.PI / 2, 0]}>
        <group rotation={[-LEAN, 0, 0]}>
          <group ref={turning}>
            <mesh castShadow>
              <torusGeometry args={[0.182, 0.0155, 18, 72]} />
              <PartMaterial id={id} color={DARK} />
            </mesh>
            <mesh position={[0, -0.008, -0.012]} scale={[1, 0.86, 0.36]} castShadow>
              <sphereGeometry args={[0.076, 36, 24]} />
              <PartMaterial id={id} color={SOFT} />
            </mesh>
            {[0.08, Math.PI - 0.08, -Math.PI / 2].map((a) => (
              <group key={a} rotation={[0, 0, a]}>
                <RoundedBox
                  args={[0.12, 0.036, 0.014]}
                  radius={0.006}
                  position={[0.12, 0, -0.012]}
                  castShadow
                >
                  <PartMaterial id={id} color={SILVER} finish="metal" />
                </RoundedBox>
              </group>
            ))}
          </group>
          <mesh position={[0, 0, -0.06]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.035, 0.045, 0.09, 24]} />
            <PartMaterial id={id} color={DARK} />
          </mesh>
        </group>
      </group>
    </PartGroup>
  );
}

/** Lean of the lever, forwards is negative. */
const LEVER = { P: -0.24, R: -0.08, N: 0.08, D: 0.24 } as const;

function Shifter() {
  const id = 'shifter';
  const fontReady = useFontReady();
  const letters = useMemo(() => {
    void fontReady;
    return gateTexture();
  }, [fontReady]);
  const shown = useFaceShown(id);
  const lever = useRef<Group>(null);
  useFrame((_, delta) => {
    if (!lever.current) return;
    const { rotation } = lever.current;
    rotation.z = MathUtils.damp(rotation.z, LEVER[car.controls.selector], 12, delta);
  });
  return (
    <PartGroup id={id}>
      <RoundedBox args={[0.19, 0.014, 0.14]} radius={0.006} position={[0.36, 0.633, 0]}>
        <PartMaterial id={id} color={SILVER} finish="metal" />
      </RoundedBox>
      <mesh
        position={[0.36, 0.6415, -0.046]}
        rotation={[-Math.PI / 2, 0, -Math.PI / 2]}
        visible={shown}
      >
        <planeGeometry args={[0.04, 0.14]} />
        <meshBasicMaterial map={letters} toneMapped={false} />
      </mesh>
      <group position={[0.36, 0.6, 0.012]} ref={lever}>
        <mesh position={[0, 0.075, 0]} castShadow>
          <cylinderGeometry args={[0.007, 0.009, 0.13, 16]} />
          <PartMaterial id={id} color={SILVER} finish="metal" />
        </mesh>
        <mesh position={[0, 0.155, 0]} scale={[0.85, 1.25, 0.8]} castShadow>
          <sphereGeometry args={[0.03, 24, 18]} />
          <PartMaterial id={id} color={DARK} />
        </mesh>
      </group>
    </PartGroup>
  );
}

function Pedals() {
  const id = 'pedals';
  const gas = useRef<Group>(null);
  const brake = useRef<Group>(null);
  const arm = useMemo(() => rod([0, 0, 0], [-0.045, -0.2, 0], 0.008), []);
  useFrame((_, delta) => {
    const press = (pedal: Group | null, down: number) => {
      if (pedal) pedal.rotation.z = MathUtils.damp(pedal.rotation.z, down * 0.28, 12, delta);
    };
    press(gas.current, car.controls.throttle);
    press(brake.current, car.brakes.travel / 0.45);
  });
  return (
    <PartGroup id={id}>
      <group position={[0.88, 0.7, -0.25]} ref={gas}>
        <Solid id={id} geometry={arm} color={SILVER} finish="metal" />
        <RoundedBox
          args={[0.016, 0.14, 0.05]}
          radius={0.005}
          position={[-0.055, -0.2, 0]}
          rotation={[0, 0, -0.45]}
          castShadow
        >
          <PartMaterial id={id} color={DARK} />
        </RoundedBox>
      </group>
      <group position={[0.88, 0.72, -0.38]} ref={brake}>
        <Solid id={id} geometry={arm} color={SILVER} finish="metal" />
        <RoundedBox
          args={[0.016, 0.06, 0.11]}
          radius={0.005}
          position={[-0.055, -0.2, 0]}
          rotation={[0, 0, -0.4]}
          castShadow
        >
          <PartMaterial id={id} color={DARK} />
        </RoundedBox>
      </group>
    </PartGroup>
  );
}

/** Rounded cushion. `hollow` presses the middle in and leaves raised sides that hold you. */
function cushion([hx, hy, hz]: Vec3, hollow = 0): BufferGeometry {
  const geometry = new SphereGeometry(1, 40, 26);
  const position = geometry.getAttribute('position') as BufferAttribute;
  const square = (v: number) => Math.sign(v) * Math.abs(v) ** 0.42;
  for (let i = 0; i < position.count; i++) {
    const [x, y, z] = [
      square(position.getX(i)),
      square(position.getY(i)),
      square(position.getZ(i)),
    ];
    const dip = y > 0 ? hollow * Math.max(0, 1 - (z / 0.72) ** 4) : 0;
    position.setXYZ(i, x * hx, y * hy - dip, z * hz);
  }
  geometry.computeVertexNormals();
  return geometry;
}

function Seats() {
  const id = 'seats';
  const shapes = useMemo(() => {
    const back = (half: Vec3, hollow: number) => cushion(half, hollow).rotateZ(-Math.PI / 2);
    const posts = (z: number) => rod([0, -0.16, z], [0, 0, z], 0.006);
    return {
      base: cushion([0.27, 0.085, 0.255], 0.03),
      back: back([0.33, 0.075, 0.245], 0.035),
      head: cushion([0.05, 0.085, 0.13]),
      posts: merge([posts(-0.05), posts(0.05)]),
      bench: cushion([0.27, 0.085, 0.64], 0),
      benchBack: back([0.33, 0.07, 0.64], 0),
    };
  }, []);
  return (
    <PartGroup id={id}>
      {([-0.37, 0.37] as const).map((z) => (
        <group key={z} position={[0, 0, z]}>
          <mesh position={[-0.02, 0.43, 0]} castShadow>
            <boxGeometry args={[0.42, 0.1, 0.36]} />
            <PartMaterial id={id} color={DARK} />
          </mesh>
          <group position={[-0.02, 0.545, 0]} rotation={[0, 0, 0.1]}>
            <Solid id={id} geometry={shapes.base} color={FABRIC} />
          </group>
          <group position={[-0.32, 0.87, 0]} rotation={[0, 0, 0.2]}>
            <Solid id={id} geometry={shapes.back} color={FABRIC} />
            <group position={[0, 0.43, 0]}>
              <Solid id={id} geometry={shapes.head} color={FABRIC} />
              <Solid id={id} geometry={shapes.posts} color={SILVER} finish="metal" />
            </group>
          </group>
        </group>
      ))}
      <group position={[-0.86, 0.6, 0]} rotation={[0, 0, 0.08]}>
        <Solid id={id} geometry={shapes.bench} color={FABRIC} />
      </group>
      <group position={[-1.18, 0.92, 0]} rotation={[0, 0, 0.33]}>
        <Solid id={id} geometry={shapes.benchBack} color={FABRIC} />
        {[-0.4, 0, 0.4].map((z) => (
          <group key={z} position={[0, 0.39, z]} scale={[0.9, 0.75, 1]}>
            <Solid id={id} geometry={shapes.head} color={FABRIC} />
            <Solid id={id} geometry={shapes.posts} color={SILVER} finish="metal" />
          </group>
        ))}
      </group>
    </PartGroup>
  );
}

export function Cabin() {
  return (
    <>
      {/* Stands in for the daylight that the roof keeps out. */}
      <pointLight position={[-0.15, 1.42, 0]} intensity={1.1} distance={2.4} decay={1.4} />
      <Dashboard />
      <Cluster />
      <SteeringWheel />
      <Shifter />
      <Pedals />
      <Seats />
    </>
  );
}
