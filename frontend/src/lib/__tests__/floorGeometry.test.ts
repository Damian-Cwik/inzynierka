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
    // Arrange
    const plans = Object.values(FLOOR_PLANS);

    // Act
    const shapeBounds = plans.map((plan) =>
      Object.values(plan.shapes).map(bounds),
    );

    // Assert
    plans.forEach((plan, index) => {
      expect(plan.imageUrl).toBeTruthy();
      for (const b of shapeBounds[index] ?? []) {
        expect(b.minX).toBeGreaterThanOrEqual(0);
        expect(b.minY).toBeGreaterThanOrEqual(0);
        expect(b.maxX).toBeLessThanOrEqual(plan.viewBox.width);
        expect(b.maxY).toBeLessThanOrEqual(plan.viewBox.height);
      }
    });
  });

  it("C-1 has 6 slots and C-2 has 7 slots with a 2660x1230 viewBox", () => {
    // Act
    const c1Slots = Object.keys(FLOOR_PLANS["C-1"]!.shapes);
    const c2Slots = Object.keys(FLOOR_PLANS["C-2"]!.shapes);
    const c2ViewBox = FLOOR_PLANS["C-2"]!.viewBox;

    // Assert
    expect(c1Slots).toHaveLength(6);
    expect(c2Slots).toHaveLength(7);
    expect(c2ViewBox).toEqual({ width: 2660, height: 1230 });
  });

  it("falls back to the C-1 plan for floors without their own plan", () => {
    // Act
    const c2Plan = getFloorPlan("C", 2);
    const c3Plan = getFloorPlan("C", 3);
    const dPlan = getFloorPlan("D", 0);

    // Assert
    expect(c2Plan).toBe(FLOOR_PLANS["C-2"]);
    expect(c3Plan).toBe(FLOOR_PLANS["C-3"]);
    expect(Object.keys(FLOOR_PLANS["C-3"]!.shapes)).toHaveLength(7);
    expect(FLOOR_PLANS["C-3"]!.viewBox).toEqual({ width: 2670, height: 1310 });
    expect(dPlan).toBe(FLOOR_PLANS["C-1"]);
    expect(hasOwnFloorPlan("C", 2)).toBe(true);
    expect(hasOwnFloorPlan("D", 1)).toBe(false);
  });

  it("computes the center of a rect shape", () => {
    // Arrange
    const shape = { kind: "rect", x: 10, y: 20, width: 100, height: 50 } as const;

    // Act
    const center = getShapeCenter(shape);

    // Assert
    expect(center).toEqual({ x: 60, y: 45 });
  });
});
