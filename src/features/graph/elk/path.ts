import type { ElkPoint } from "./result";

/**
 * Move a routed section's ends with the nodes they attach to. The bends stay
 * where ELK put them, so a dragged block keeps its arrow while the rest of the
 * route is unchanged until the next layout.
 */
export function shiftSectionEnds(
  points: ElkPoint[],
  sourceDelta?: ElkPoint,
  targetDelta?: ElkPoint
): ElkPoint[] {
  if (points.length < 2) {
    return points;
  }
  const shifted = points.slice();
  const first = points[0];
  const last = points[points.length - 1];
  shifted[0] = {
    x: first.x + (sourceDelta?.x ?? 0),
    y: first.y + (sourceDelta?.y ?? 0),
  };
  shifted[shifted.length - 1] = {
    x: last.x + (targetDelta?.x ?? 0),
    y: last.y + (targetDelta?.y ?? 0),
  };
  return shifted;
}

/** SVG path for an orthogonal polyline produced by ELK. */
export function sectionToPath(points: ElkPoint[]): string {
  if (
    points.length < 2 ||
    points.some((point) => !Number.isFinite(point.x) || !Number.isFinite(point.y))
  ) {
    return "";
  }
  const [first, ...rest] = points;
  return `M ${first.x} ${first.y}${rest
    .map((point) => ` L ${point.x} ${point.y}`)
    .join("")}`;
}
