import { BaseEdge, getSmoothStepPath, type EdgeProps } from "@xyflow/react";
import { sectionToPath, shiftSectionEnds } from "./path";
import type { ElkPoint } from "./result";

export function ElkEdge({
  id,
  sourceX,
  sourceY,
  sourcePosition,
  targetX,
  targetY,
  targetPosition,
  data,
  style,
  markerEnd,
}: EdgeProps) {
  const { points, sourceDelta, targetDelta } = (data ?? {}) as {
    points?: ElkPoint[];
    sourceDelta?: ElkPoint;
    targetDelta?: ElkPoint;
  };
  if (points && points.length >= 2) {
    return (
      <BaseEdge
        id={id}
        path={sectionToPath(shiftSectionEnds(points, sourceDelta, targetDelta))}
        style={style}
        markerEnd={markerEnd}
      />
    );
  }
  const [fallbackPath] = getSmoothStepPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
  });
  return <BaseEdge id={id} path={fallbackPath} style={style} markerEnd={markerEnd} />;
}
