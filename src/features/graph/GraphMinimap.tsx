import { MiniMap, type Node } from "@xyflow/react";

/** Above this the minimap paints one rectangle per node and costs more than it gives. */
export const MINIMAP_MAX_NODES = 900;

export function minimapVisible(nodeCount: number): boolean {
  return nodeCount > 0 && nodeCount <= MINIMAP_MAX_NODES;
}

export function minimapNodeColor(node: Node): string {
  const color = (node.data as { color?: unknown } | undefined)?.color;
  return typeof color === "string" && color.length > 0 ? color : "#8A93A0";
}

/** The whole graph in miniature, with the viewport drawn as a framed hole. */
export function GraphMinimap({ nodes }: { nodes: Node[] }) {
  if (!minimapVisible(nodes.length)) {
    return null;
  }
  return (
    <MiniMap
      position="bottom-right"
      pannable
      zoomable
      ariaLabel="Minimap of the whole graph, with the visible area framed"
      bgColor="#161B20"
      nodeColor={minimapNodeColor}
      nodeStrokeColor="#0D1117"
      nodeStrokeWidth={1}
      nodeBorderRadius={2}
      maskColor="rgba(10, 14, 19, 0.72)"
      maskStrokeColor="#00F0FF"
      maskStrokeWidth={2}
      className="scalpel-minimap"
      style={{
        width: 168,
        height: 112,
        border: "1px solid rgba(255, 255, 255, 0.12)",
        borderRadius: 6,
      }}
    />
  );
}
