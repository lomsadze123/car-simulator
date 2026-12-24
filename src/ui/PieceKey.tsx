import type { PartId } from '../data/parts';
import { piecesOf } from '../data/pieces';

/** Explains the colours of a part that is made of several moving pieces. */
export function PieceKey({ id }: { id: PartId }) {
  const pieces = piecesOf(id);
  if (pieces.length === 0) return null;
  return (
    <ul className="strokes" aria-label="Colours in the 3D view">
      {pieces.map(({ color, name, text }) => (
        <li key={name}>
          <i style={{ background: color }} />
          <span>
            <strong>{name}</strong>, {text}
          </span>
        </li>
      ))}
    </ul>
  );
}
