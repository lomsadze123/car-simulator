import type { PartId } from './parts';

export interface Piece {
  color: string;
  name: string;
  text: string;
}

/**
 * Parts made of pieces that move in different ways. Each piece has its own colour in 3D, and the
 * panel explains the colours. Copper is always where the power comes in from the converter.
 */
export const PIECES = {
  'torque-converter': {
    engineSide: { color: '#5b86a0', name: 'Engine side', text: 'throws the fluid' },
    cvtSide: { color: '#c07a48', name: 'CVT side', text: 'is pushed by the fluid' },
    stator: { color: '#eef1f0', name: 'Stator', text: 'sends the fluid back and adds pull' },
    lock: { color: '#5f9a7c', name: 'Lock-up clutch', text: 'moves over to join both sides' },
  },
  planetary: {
    sun: { color: '#c07a48', name: 'Sun gear', text: 'turned by the converter' },
    small: { color: '#eef1f0', name: 'Small gears', text: 'reverse the direction in R' },
    carrier: { color: '#5f9a7c', name: 'Carrier', text: 'turns the first pulley' },
    ring: { color: '#5b86a0', name: 'Ring gear', text: 'held still in R' },
  },
  'cvt-pulleys': {
    fixed: { color: '#d5dadb', name: 'Fixed half', text: 'stays in place on its shaft' },
    sliding: { color: '#5b86a0', name: 'Sliding half', text: 'moves in or out' },
    oil: { color: '#1f8a80', name: 'Oil', text: 'pushes the sliding half, darker is stronger' },
    belt: {
      color: '#c07a48',
      name: 'Steel belt',
      text: 'about 170 plates here, held by thin rings',
    },
  },
  differential: {
    first: { color: '#5b86a0', name: 'First pair of gears', text: 'slows down 2.2 times' },
    second: { color: '#c07a48', name: 'Second pair of gears', text: 'slows down 3 times' },
    inside: { color: '#eef1f0', name: 'Differential gears', text: 'share between left and right' },
  },
} as const satisfies Partial<Record<PartId, Record<string, Piece>>>;

export const piecesOf = (id: PartId): readonly Piece[] =>
  Object.values((PIECES as Partial<Record<PartId, Record<string, Piece>>>)[id] ?? {});
