import { describe, expect, it } from "vitest";
import {
  FLOOR_PLANS,
  getFloorPlan,
  getShapeCenter,
  hasOwnFloorPlan,
} from "../floorGeometry";

function bounds(shape: (typeof FLOOR_PLANS)[string]["shapes"][string]) {
  if (shape.kind === "rect") {
    return {
      minX: shape.x,
      minY: shape.y,
      maxX: shape.x + shape.width,
      maxY: shape.y + shape.height,
    };
  }
  const pts = shape.points.split(/\s+/).map((p) => p.split(",").map(Number));
  const xs = pts.map((p) => p[0] ?? 0);
  const ys = pts.map((p) => p[1] ?? 0);
  return {
    minX: Math.min(...xs),
    minY: Math.min(...ys),
    maxX: Math.max(...xs),
    maxY: Math.max(...ys),
  };
}

describe("floorGeometry", () => {
  it("every plan has an image, viewBox and shapes inside the viewBox", () => {
    for (const plan of Object.values(FLOOR_PLANS)) {
      expect(plan.imageUrl).toBeTruthy();
      for (const shape of Object.values(plan.shapes)) {
        const b = bounds(shape);
        expect(b.minX).toBeGreaterThanOrEqual(0);
        expect(b.minY).toBeGreaterThanOrEqual(0);
        expect(b.maxX).toBeLessThanOrEqual(plan.viewBox.width);
        expect(b.maxY).toBeLessThanOrEqual(plan.viewBox.height);
      }
    }
  });

  it("C-1 has 6 slots and C-2 has 7 slots with a 2660x1230 viewBox", () => {
    expect(Object.keys(FLOOR_PLANS["C-1"]!.shapes)).toHaveLength(6);
    expect(Object.keys(FLOOR_PLANS["C-2"]!.shapes)).toHaveLength(7);
    expect(FLOOR_PLANS["C-2"]!.viewBox).toEqual({ width: 2660, height: 1230 });
  });

  it("falls back to the C-1 plan for floors without their own plan", () => {
    expect(getFloorPlan("C", 2)).toBe(FLOOR_PLANS["C-2"]);
    expect(getFloorPlan("C", 3)).toBe(FLOOR_PLANS["C-3"]);
    expect(Object.keys(FLOOR_PLANS["C-3"]!.shapes)).toHaveLength(7);
    expect(FLOOR_PLANS["C-3"]!.viewBox).toEqual({ width: 2670, height: 1310 });
    expect(getFloorPlan("D", 0)).toBe(FLOOR_PLANS["C-1"]);
    expect(hasOwnFloorPlan("C", 2)).toBe(true);
    expect(hasOwnFloorPlan("D", 1)).toBe(false);
  });

  it("computes the center of a rect shape", () => {
    expect(
      getShapeCenter({ kind: "rect", x: 10, y: 20, width: 100, height: 50 }),
    ).toEqual({ x: 60, y: 45 });
  });
});
