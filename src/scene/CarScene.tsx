import { ContactShadows, Environment, Lightformer, PerformanceMonitor } from '@react-three/drei';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useEffect, useRef, useState } from 'react';
import { useCar } from '../store/useCar';
import { Body } from './body/Body';
import { Cabin } from './cabin/Cabin';
import { CameraRig } from './CameraRig';
import { Brakes } from './brakes/BrakeParts';
import { Chassis } from './chassis/Chassis';
import { Climate } from './climate/ClimateParts';
import { Cvt } from './cvt/CvtParts';
import { Electric } from './electric/ElectricParts';
import { Engine } from './engine/Engine';
import { Flows } from './flows/Flows';
import { TagPlacer } from './service/TagPlacer';
import { Steering } from './steering/SteeringParts';
import { Bumps, Riding } from './suspension/Riding';
import { Suspension } from './suspension/SuspensionParts';
import { useAwake } from './useAwake';

const BAY = '#93a5a8';

/** Sharpest picture first. A slow device steps down to fewer pixels. */
const SHARPNESS = [2, 1.5, 1] as const;

/** While drawing pauses, hot parts still lose their glow. One picture per second shows that. */
function Heartbeat() {
  const invalidate = useThree((state) => state.invalidate);
  useEffect(() => {
    const timer = setInterval(() => invalidate(), 1000);
    return () => clearInterval(timer);
  }, [invalidate]);
  return null;
}

const SHADOW_INTERVAL = 4;

/** Shadows cost as much as the car itself. Drawn in every fourth picture, they look the same. */
function ShadowPace() {
  const count = useRef(0);
  useFrame(({ gl }) => {
    gl.shadowMap.autoUpdate = false;
    if (count.current++ % SHADOW_INTERVAL === 0) gl.shadowMap.needsUpdate = true;
  });
  return null;
}

export default function CarScene() {
  const awake = useAwake();
  const [level, setLevel] = useState(0);
  const select = useCar((state) => state.select);
  const hovering = useCar((state) => state.hovered !== null);
  return (
    <Canvas
      shadows="percentage"
      // Needed for the cutaway, which stops drawing the front half of the engine.
      gl={{ localClippingEnabled: true, stencil: true }}
      dpr={[1, SHARPNESS[level] ?? 1]}
      frameloop={awake ? 'always' : 'demand'}
      camera={{ fov: 34, near: 0.05, far: 60, position: [4.7, 1.9, 4.3] }}
      style={{ cursor: hovering ? 'pointer' : 'grab' }}
      onPointerMissed={() => select(null)}
      fallback={<p className="no-webgl">This browser can't show 3D. Turn on WebGL to continue.</p>}
    >
      {awake ? (
        <PerformanceMonitor
          onDecline={() => setLevel((now) => Math.min(now + 1, SHARPNESS.length - 1))}
        />
      ) : (
        <Heartbeat />
      )}
      <ShadowPace />
      <color attach="background" args={[BAY]} />
      <fog attach="fog" args={[BAY, 12, 26]} />
      <hemisphereLight args={['#f4f8f8', '#5f6d6e', 0.45]} />
      <directionalLight
        position={[3, 6, 4]}
        intensity={2.4}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-3}
        shadow-camera-right={3}
        shadow-camera-top={3}
        shadow-camera-bottom={-3}
        shadow-normalBias={0.02}
      />
      {/* Weak light from the floor so the underside is readable. */}
      <directionalLight position={[1, -5, 2]} intensity={0.9} />
      {/* Ceiling tubes of a workshop, drawn locally: nothing is downloaded. */}
      <Environment resolution={256} frames={1} environmentIntensity={0.55}>
        <color attach="background" args={['#76868a']} />
        {[-2.4, 0, 2.4].map((z) => (
          <Lightformer
            key={z}
            position={[0, 5, z]}
            rotation={[Math.PI / 2, 0, 0]}
            scale={[9, 0.7, 1]}
            intensity={3}
          />
        ))}
      </Environment>

      <Riding>
        <Engine />
        <Cvt />
        <Body />
        <Chassis />
        <Suspension />
        <Steering />
        <Brakes />
        <Climate />
        <Electric />
        <Cabin />
        <Flows />
      </Riding>
      <Bumps />

      {/* One-sided floor: seen from below it disappears. */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.002, 0]} receiveShadow>
        <circleGeometry args={[24, 64]} />
        <meshStandardMaterial color="#7f9092" roughness={0.95} envMapIntensity={0.6} />
      </mesh>
      <ContactShadows
        position={[0, 0.001, 0]}
        scale={7}
        blur={1.8}
        far={1}
        opacity={0.6}
        frames={30}
      />
      <CameraRig />
      <TagPlacer />
    </Canvas>
  );
}
