import { useFrame } from '@react-three/fiber';
import { Vector3 } from 'three';
import { anchorOf, spread } from './tags';
import { tagElements } from './tagElements';

/** Room for the buttons above and below, in pixels. */
const ROOM = { wide: { top: 124, bottom: 64 }, narrow: { top: 84, bottom: 48 } };
const NARROW = 600;
const EDGE = 12;
const GAP = 6;
const point = new Vector3();

/** Keeps every service tag next to its part while the camera moves. */
export function TagPlacer() {
  useFrame(({ camera, size }) => {
    const tags = [...tagElements].flatMap(([part, { tag, line }]) => {
      const anchor = anchorOf(part);
      if (!anchor) return [];
      point.set(...anchor).project(camera);
      const inSight = point.z < 1 && Math.abs(point.x) < 1 && Math.abs(point.y) < 1;
      tag.style.visibility = line.style.visibility = inSight ? 'visible' : 'hidden';
      if (!inSight) return [];
      const x = ((point.x + 1) / 2) * size.width;
      const y = ((1 - point.y) / 2) * size.height;
      return [{ tag, line, x, y, width: tag.offsetWidth, height: tag.offsetHeight }];
    });
    if (tags.length === 0) return;

    // One column at the right edge, so that the car stays in sight.
    const column = size.width - Math.max(...tags.map(({ width }) => width)) - EDGE;
    const room = size.width < NARROW ? ROOM.narrow : ROOM.wide;
    const tops = spread(
      tags.map(({ y }) => y),
      tags.map(({ height }) => height),
      GAP,
      room.top,
      size.height - room.bottom,
    );
    tags.forEach(({ tag, line, x, y, height }, i) => {
      const top = tops[i] ?? 0;
      tag.style.transform = `translate(${column}px, ${top}px)`;
      line.setAttribute('x1', String(x));
      line.setAttribute('y1', String(y));
      line.setAttribute('x2', String(column));
      line.setAttribute('y2', String(top + height / 2));
    });
  });
  return null;
}
