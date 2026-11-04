import { describe, it, expect, afterEach } from "vitest";
import { cleanup, render } from "@testing-library/react";
import { ReactFlowProvider, type Node } from "@xyflow/react";

import {
  GraphMinimap,
  MINIMAP_MAX_NODES,
  minimapNodeColor,
  minimapVisible,
} from "./GraphMinimap";

afterEach(cleanup);

function node(id: string, color?: string): Node {
  return { id, type: "scalpel", position: { x: 0, y: 0 }, data: color ? { color } : {} };
}

describe("minimapVisible", () => {
  it("is off for an empty graph and for a graph too big to draw twice", () => {
    expect(minimapVisible(0)).toBe(false);
    expect(minimapVisible(1)).toBe(true);
    expect(minimapVisible(MINIMAP_MAX_NODES)).toBe(true);
    expect(minimapVisible(MINIMAP_MAX_NODES + 1)).toBe(false);
  });
});

describe("minimapNodeColor", () => {
  it("uses the block's own palette colour, and a neutral when it has none", () => {
    expect(minimapNodeColor(node("a", "#3DF0A8"))).toBe("#3DF0A8");
    expect(minimapNodeColor(node("b"))).toBe("#8A93A0");
  });
});

describe("GraphMinimap", () => {
  it("draws the map inside a flow and renders nothing without nodes", () => {
    const { container, unmount } = render(
      <ReactFlowProvider>
        <GraphMinimap nodes={[node("a", "#00F0FF")]} />
      </ReactFlowProvider>
    );
    expect(container.querySelector(".react-flow__minimap")).not.toBeNull();
    unmount();

    const empty = render(
      <ReactFlowProvider>
        <GraphMinimap nodes={[]} />
      </ReactFlowProvider>
    );
    expect(empty.container.querySelector(".react-flow__minimap")).toBeNull();
  });
});
