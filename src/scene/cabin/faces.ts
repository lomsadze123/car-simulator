import { CanvasTexture, SRGBColorSpace } from 'three';
import type { Live, Warning } from '../../sim/readings';
import { BAR_COUNT, bars, needleAngle, SPEED_DIAL, TACHO_DIAL, type Dial } from './dials';

/** Size of the instrument face in metres, and how many pixels are drawn for it. */
export const FACE = { width: 0.32, height: 0.116 } as const;
/** Centre of each dial, from the middle of the face. */
export const DIAL_X = 0.103;
const SCALE = 4000;
const RADIUS = 0.052 * SCALE;

const INK = '#eef4f4';
const DIM = '#8fa3a8';
const AMBER = '#f0a024';
const RED = '#ef4a3c';

function canvas(width: number, height: number) {
  const element = document.createElement('canvas');
  element.width = Math.round(width * SCALE);
  element.height = Math.round(height * SCALE);
  const pen = element.getContext('2d');
  const texture = new CanvasTexture(element);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return { element, pen, texture };
}
type Pen = CanvasRenderingContext2D;

function write(pen: Pen, text: string, x: number, y: number, size: number, color = INK) {
  pen.font = `600 ${size}px Barlow, sans-serif`;
  pen.fillStyle = color;
  pen.textAlign = 'center';
  pen.textBaseline = 'middle';
  pen.fillText(text, x, y);
}

function drawDial(pen: Pen, x: number, y: number, dial: Dial, step: number, minor: number) {
  pen.strokeStyle = '#66797f';
  pen.lineWidth = 5;
  pen.beginPath();
  pen.arc(x, y, RADIUS, 0, 2 * Math.PI);
  pen.stroke();
  const count = Math.round(dial.max / minor);
  for (let i = 0; i <= count; i++) {
    const value = i * minor;
    const major = Math.abs(value / step - Math.round(value / step)) < 1e-6;
    const a = needleAngle(dial, value);
    const at = (r: number) => [x + r * Math.cos(a), y - r * Math.sin(a)] as const;
    pen.strokeStyle = dial === TACHO_DIAL && value >= 6.5 ? RED : INK;
    pen.lineWidth = major ? 6 : 3;
    pen.beginPath();
    pen.moveTo(...at(RADIUS * 0.94));
    pen.lineTo(...at(RADIUS * (major ? 0.82 : 0.88)));
    pen.stroke();
    if (major) write(pen, `${value}`, ...at(RADIUS * 0.66), dial === TACHO_DIAL ? 44 : 32);
  }
}

/** Everything on the face that never changes. */
export function faceTexture() {
  const { element, pen, texture } = canvas(FACE.width, FACE.height);
  if (!pen) return texture;
  pen.fillStyle = '#10181b';
  pen.fillRect(0, 0, element.width, element.height);
  const middle = element.width / 2;
  const y = element.height / 2;
  drawDial(pen, middle - DIAL_X * SCALE, y, TACHO_DIAL, 1, 0.25);
  write(pen, '×1000 rpm', middle - DIAL_X * SCALE, y + RADIUS * 0.72, 24, DIM);
  drawDial(pen, middle + DIAL_X * SCALE, y, SPEED_DIAL, 20, 5);
  write(pen, 'mph', middle + DIAL_X * SCALE, y + RADIUS * 0.72, 24, DIM);
  texture.needsUpdate = true;
  return texture;
}

/** Simple drawings of the usual warning lamps, about 40 pixels wide. */
const LAMPS = {
  'check-engine': (pen: Pen) => {
    pen.strokeRect(-14, -9, 26, 20);
    pen.beginPath();
    pen.moveTo(-8, -16);
    pen.lineTo(8, -16);
    pen.moveTo(0, -16);
    pen.lineTo(0, -9);
    pen.moveTo(-20, -6);
    pen.lineTo(-20, 8);
    pen.moveTo(-20, 1);
    pen.lineTo(-14, 1);
    pen.moveTo(12, -4);
    pen.lineTo(20, -4);
    pen.lineTo(20, 9);
    pen.lineTo(12, 9);
    pen.stroke();
  },
  overheating: (pen: Pen) => {
    pen.beginPath();
    pen.moveTo(0, -18);
    pen.lineTo(0, 4);
    pen.moveTo(0, -14);
    pen.lineTo(9, -14);
    pen.moveTo(0, -6);
    pen.lineTo(9, -6);
    pen.moveTo(-18, 15);
    pen.quadraticCurveTo(-9, 8, 0, 15);
    pen.quadraticCurveTo(9, 22, 18, 15);
    pen.stroke();
    pen.beginPath();
    pen.arc(0, 6, 5, 0, 2 * Math.PI);
    pen.fill();
  },
  oil: (pen: Pen) => {
    pen.beginPath();
    pen.moveTo(-18, -6);
    pen.lineTo(-10, 10);
    pen.lineTo(8, 10);
    pen.lineTo(20, -6);
    pen.lineTo(6, 0);
    pen.lineTo(4, -5);
    pen.lineTo(-10, -5);
    pen.closePath();
    pen.moveTo(-4, -5);
    pen.lineTo(-4, -12);
    pen.moveTo(-10, -12);
    pen.lineTo(2, -12);
    pen.stroke();
  },
  battery: (pen: Pen) => {
    pen.strokeRect(-18, -9, 36, 22);
    pen.beginPath();
    pen.moveTo(-11, -9);
    pen.lineTo(-11, -14);
    pen.moveTo(11, -9);
    pen.lineTo(11, -14);
    pen.moveTo(-13, 2);
    pen.lineTo(-5, 2);
    pen.moveTo(5, 2);
    pen.lineTo(13, 2);
    pen.moveTo(9, -2);
    pen.lineTo(9, 6);
    pen.stroke();
  },
  brake: (pen: Pen) => {
    pen.beginPath();
    pen.arc(0, 0, 13, 0, 2 * Math.PI);
    pen.moveTo(0, -7);
    pen.lineTo(0, 2);
    pen.moveTo(0, 5);
    pen.lineTo(0, 7);
    pen.stroke();
    // The two pads around it
    pen.beginPath();
    pen.arc(0, 0, 20, -0.8, 0.8);
    pen.stroke();
    pen.beginPath();
    pen.arc(0, 0, 20, Math.PI - 0.8, Math.PI + 0.8);
    pen.stroke();
  },
  steering: (pen: Pen) => {
    pen.beginPath();
    pen.arc(-5, 0, 14, 0, 2 * Math.PI);
    pen.moveTo(-19, 0);
    pen.lineTo(9, 0);
    pen.moveTo(-5, 0);
    pen.lineTo(-5, 14);
    pen.moveTo(18, -12);
    pen.lineTo(18, 4);
    pen.moveTo(18, 9);
    pen.lineTo(18, 13);
    pen.stroke();
  },
  tire: (pen: Pen) => {
    pen.beginPath();
    pen.moveTo(-10, 14);
    pen.bezierCurveTo(-24, 2, -18, -10, -14, -16);
    pen.moveTo(10, 14);
    pen.bezierCurveTo(24, 2, 18, -10, 14, -16);
    pen.moveTo(-10, 14);
    pen.lineTo(10, 14);
    pen.moveTo(0, -12);
    pen.lineTo(0, 1);
    pen.moveTo(0, 6);
    pen.lineTo(0, 9);
    pen.stroke();
  },
} as const;

export const DISPLAY = { width: 0.078, height: 0.104 } as const;

/** Yellow lamps: have it checked soon. Red ones: stop. */
const AMBER_LAMPS: readonly Warning[] = ['check-engine', 'steering', 'tire'];

/** Screen between the dials: speed in km/h, gear, coolant, warning lamps. */
export function createDisplay() {
  const { element, pen, texture } = canvas(DISPLAY.width, DISPLAY.height);
  let shown = '';
  return {
    texture,
    /** Returns false if the display already shows this. */
    draw(live: Live): boolean {
      const level = bars(live.coolant);
      const kmh = Math.round(Math.abs(live.speed));
      const next = [
        live.ignition,
        live.selector,
        level,
        kmh,
        live.ambient,
        ...live.warnings,
      ].join();
      if (!pen || next === shown) return false;
      shown = next;
      const { width, height } = element;
      pen.fillStyle = '#10181b';
      pen.fillRect(0, 0, width, height);
      if (live.ignition) {
        const apart = Math.min(62, (width - 44) / live.warnings.length);
        live.warnings.forEach((warning, i) => {
          pen.save();
          pen.translate(width / 2 + (i - (live.warnings.length - 1) / 2) * apart, 40);
          pen.lineWidth = 4;
          pen.strokeStyle = pen.fillStyle = AMBER_LAMPS.includes(warning) ? AMBER : RED;
          LAMPS[warning](pen);
          pen.restore();
        });
        write(pen, live.selector, width / 2, 140, 118);
        write(pen, `${kmh} km/h`, width / 2, 228, 40);
        write(pen, `Outside ${Math.round(live.ambient)} °C`, width / 2, 278, 28, DIM);
        const size = (width - 100) / BAR_COUNT;
        write(pen, 'C', 24, 346, 28, DIM);
        write(pen, 'H', width - 24, 346, 28, DIM);
        for (let i = 0; i < BAR_COUNT; i++) {
          const hot = level > 5 ? RED : INK;
          pen.fillStyle = i < level ? hot : '#2c3a3f';
          pen.fillRect(50 + i * size, 332, size - 6, 28);
        }
      }
      texture.needsUpdate = true;
      return true;
    },
  };
}

/** Letters next to the gear selector, P at the front. */
export function gateTexture() {
  const { element, pen, texture } = canvas(0.05, 0.14);
  if (!pen) return texture;
  pen.fillStyle = '#1a2326';
  pen.fillRect(0, 0, element.width, element.height);
  ['P', 'R', 'N', 'D'].forEach((letter, i) => {
    write(pen, letter, element.width / 2, element.height * (0.14 + 0.24 * i), 84);
  });
  texture.needsUpdate = true;
  return texture;
}
