import { describe, it, expect } from "vitest";
import { sectionToPath, shiftSectionEnds } from "./path";

describe("sectionToPath", () => {
  it("returns an empty path for too few points", () => {
    expect(sectionToPath([])).toBe("");
    expect(sectionToPath([{ x: 1, y: 2 }])).toBe("");
  });

  it("draws a straight two-point section", () => {
    expect(sectionToPath([{ x: 10, y: 20 }, { x: 10, y: 90 }])).toBe(
      "M 10 20 L 10 90"
    );
  });

  it("draws an L-shaped section through its bend", () => {
    expect(
      sectionToPath([
        { x: 0, y: 0 },
        { x: 0, y: 40 },
        { x: 80, y: 40 },
      ])
    ).toBe("M 0 0 L 0 40 L 80 40");
  });

  it("draws every bend", () => {
    const path = sectionToPath([
      { x: 0, y: 0 },
      { x: 0, y: 10 },
      { x: 10, y: 10 },
      { x: 10, y: 20 },
    ]);
    expect(path).toBe("M 0 0 L 0 10 L 10 10 L 10 20");
  });

  it("returns an empty path for non-finite points", () => {
    expect(sectionToPath([{ x: Number.NaN, y: 0 }, { x: 10, y: 10 }])).toBe("");
  });
});

describe("shiftSectionEnds", () => {
  const points = [
    { x: 0, y: 0 },
    { x: 0, y: 40 },
    { x: 80, y: 40 },
  ];

  it("moves only the end whose node moved, leaving the bends alone", () => {
    expect(shiftSectionEnds(points, { x: 10, y: 5 })).toEqual([
      { x: 10, y: 5 },
      { x: 0, y: 40 },
      { x: 80, y: 40 },
    ]);
  });

  it("moves both ends when both nodes moved", () => {
    expect(shiftSectionEnds(points, { x: 10, y: 5 }, { x: -10, y: 0 })).toEqual([
      { x: 10, y: 5 },
      { x: 0, y: 40 },
      { x: 70, y: 40 },
    ]);
  });

  it("leaves a section untouched when nothing moved", () => {
    expect(shiftSectionEnds(points)).toEqual(points);
    expect(shiftSectionEnds(points, { x: 0, y: 0 }, { x: 0, y: 0 })).toEqual(points);
  });

  it("ignores a section too short to have two ends", () => {
    expect(shiftSectionEnds([{ x: 1, y: 2 }], { x: 9, y: 9 })).toEqual([{ x: 1, y: 2 }]);
  });
});
