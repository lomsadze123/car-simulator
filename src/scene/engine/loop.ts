export interface Circle {
  x: number;
  y: number;
  r: number;
}

export interface LoopPoint {
  x: number;
  y: number;
  /** Direction of travel, radians. */
  angle: number;
}

/**
 * The path of a tight chain or belt around the outside of some wheels. Wheels are listed
 * counterclockwise. The path is made of straight runs and arcs.
 */
export function beltLoop(circles: readonly Circle[]) {
  const wheel = (i: number) => circles[(i + circles.length) % circles.length] as Circle;
  const TURN = 2 * Math.PI;

  /** Direction from wheel i's centre to where the run towards wheel i + 1 leaves it. */
  const leave = circles.map((from, i) => {
    const to = wheel(i + 1);
    const distance = Math.hypot(to.x - from.x, to.y - from.y);
    return Math.atan2(to.y - from.y, to.x - from.x) - Math.acos((from.r - to.r) / distance);
  });

  const pieces: { length: number; at: (s: number) => LoopPoint }[] = [];
  circles.forEach((from, i) => {
    const normal = leave[i] as number;
    const to = wheel(i + 1);
    const nx = Math.cos(normal);
    const ny = Math.sin(normal);
    const x0 = from.x + from.r * nx;
    const y0 = from.y + from.r * ny;
    const dx = to.x + to.r * nx - x0;
    const dy = to.y + to.r * ny - y0;
    const run = Math.hypot(dx, dy);
    const angle = Math.atan2(dy, dx);
    pieces.push({
      length: run,
      at: (s) => ({ x: x0 + (dx * s) / run, y: y0 + (dy * s) / run, angle }),
    });

    const next = leave[(i + 1) % circles.length] as number;
    const sweep = (((next - normal) % TURN) + TURN) % TURN;
    pieces.push({
      length: sweep * to.r,
      at: (s) => {
        const a = normal + s / to.r;
        return {
          x: to.x + to.r * Math.cos(a),
          y: to.y + to.r * Math.sin(a),
          angle: a + Math.PI / 2,
        };
      },
    });
  });

  const length = pieces.reduce((sum, piece) => sum + piece.length, 0);
  return {
    length,
    /** Position after travelling `distance` along the loop. Any number is fine. */
    at(distance: number): LoopPoint {
      let s = ((distance % length) + length) % length;
      for (const piece of pieces) {
        if (s <= piece.length) return piece.at(s);
        s -= piece.length;
      }
      return (pieces[0] as (typeof pieces)[number]).at(0);
    },
  };
}
