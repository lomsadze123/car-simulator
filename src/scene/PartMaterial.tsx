import {
  AlwaysStencilFunc,
  DoubleSide,
  KeepStencilOp,
  NotEqualStencilFunc,
  Plane,
  ReplaceStencilOp,
  Vector3,
  type WebGLProgramParametersWithUniforms,
} from 'three';
import { isBroken } from '../data/faults';
import { flowRole } from '../data/flows';
import { CUT_X, isCutAway, isFaint, staysClear } from '../data/modes';
import { getPart, type PartId } from '../data/parts';
import { useDrive } from '../store/drive';
import { useCar } from '../store/useCar';

const LAMP = '#f5c400';
const FAULT = '#b3141f';
const XRAY_OPACITY = { shell: 0.1, case: 0.28, open: 1, inside: 1 } as const;
/** In X-ray, everything steps back when one part is selected, so it is easy to spot. */
const FADED_OPACITY = 0.13;
const FAINT_OPACITY = 0.07;
/** Pipes and housings with something flowing through them. */
const CARRIER_OPACITY = 0.28;

const FINISH = {
  plain: { roughness: 0.55, metalness: 0.25 },
  metal: { roughness: 0.32, metalness: 0.75 },
  paint: { roughness: 0.35, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.08 },
  glass: { roughness: 0.08, metalness: 0 },
  tint: { roughness: 0.08, metalness: 0 },
  lens: { roughness: 0.05, metalness: 0 },
} as const;
export type Finish = keyof typeof FINISH;
/** Glass you can see through, from clear to dark. */
const GLASS_OPACITY: Partial<Record<Finish, number>> = { lens: 0.22, glass: 0.42, tint: 0.78 };

/** Keeps what is behind the cylinder line. */
const CUT_PLANES = [new Plane(new Vector3(-1, 0, 0), CUT_X)];

/**
 * Where a closed shape is cut open you look at its inside surface. Painting that surface in one
 * flat colour makes it look like the solid cut face of a workshop drawing.
 */
function paintCutFace(shader: WebGLProgramParametersWithUniforms) {
  shader.fragmentShader = shader.fragmentShader.replace(
    '#include <opaque_fragment>',
    `#include <opaque_fragment>
    if (!gl_FrontFacing) gl_FragColor = vec4(0.70, 0.77, 0.76, 1.0);`,
  );
}
const cutFaceKey = () => 'cut-face';

interface Props {
  id: PartId;
  color: string;
  finish?: Finish | undefined;
  /** One of several pieces with their own colours. It keeps its colour when selected. */
  piece?: boolean;
  /** One of several, and never the one that breaks. */
  spared?: boolean;
  /** How brightly it shines in its own colour, 0 to 1. For lamps. */
  light?: number | undefined;
}

/** Material that knows about view modes, hover and selection. */
export function PartMaterial({
  id,
  color,
  finish = 'plain',
  piece = false,
  spared = false,
  light = 0,
}: Props) {
  const mode = useCar((state) => state.mode);
  const selected = useCar((state) => state.selected === id);
  const hovered = useCar((state) => state.hovered === id);
  const { layer } = getPart(id);
  const broken = useDrive((state) => !spared && isBroken(id, state.live.faults));
  const role = useCar((state) => (state.flows.length > 0 ? flowRole(id, state.flows) : null));
  const faded = useCar((state) => {
    if (selected || broken) return false;
    if (role !== null) return role !== 'actor';
    return state.selected !== null && !staysClear(id, state.selected);
  });

  const xray = mode === 'xray';
  const cut = mode === 'cut' && isCutAway(id);
  const base = GLASS_OPACITY[finish] ?? 1;
  let layerOpacity = 1;
  if (isFaint(id, mode)) layerOpacity = FAINT_OPACITY;
  else if (xray) {
    if (role === 'carrier') layerOpacity = CARRIER_OPACITY;
    else layerOpacity = faded && layer !== 'shell' ? FADED_OPACITY : XRAY_OPACITY[layer];
  }
  // A selected case stays see-through, only a little stronger, so its insides remain visible.
  const marked = selected || broken;
  const opacity = Math.min(base, marked ? Math.max(layerOpacity, 0.45) : layerOpacity);
  const solid = opacity >= 1;
  // The body is too large to glow on hover: half the screen would change colour.
  const calm = xray ? 0.8 : 0.35;
  let glow = 0;
  if (broken) glow = 0.5;
  else if (selected) glow = piece ? 0.3 : calm;
  else if (hovered && layer !== 'shell') glow = 0.22;
  let glowColor = (selected && piece) || light > 0 ? color : LAMP;
  if (broken) glowColor = FAULT;

  // Clear parts mark their pixels, and see-through parts do not paint there. Without this, ten
  // faint layers in front of a part would hide it like fog.
  const focus = useCar((state) => state.selected !== null || state.flows.length > 0);
  const marks = solid && xray && focus;
  const steps = xray && faded && !solid;

  return (
    <meshPhysicalMaterial
      // Three.js compiles a different shader for see-through and for cut materials.
      key={`${solid ? 'solid' : 'clear'}-${cut ? 'cut' : 'whole'}`}
      {...FINISH[finish]}
      color={selected && !piece && !broken ? LAMP : color}
      emissive={glowColor}
      emissiveIntensity={light > 0 ? 2.5 * light : glow}
      transparent={!solid}
      opacity={opacity}
      depthWrite={solid}
      side={DoubleSide}
      stencilWrite={marks || steps}
      stencilRef={1}
      stencilFunc={steps ? NotEqualStencilFunc : AlwaysStencilFunc}
      stencilZPass={marks ? ReplaceStencilOp : KeepStencilOp}
      {...(cut && {
        clippingPlanes: CUT_PLANES,
        clipShadows: true,
        onBeforeCompile: paintCutFace,
        customProgramCacheKey: cutFaceKey,
      })}
    />
  );
}
