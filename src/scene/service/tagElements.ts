import type { PartId } from '../../data/parts';

/** Service tags are part of the page, and the 3D scene moves them. This is where they meet. */
export const tagElements = new Map<PartId, { tag: HTMLElement; line: SVGLineElement }>();
