import type { RoomShape } from "@/types/campus";

export const FLOOR_PLAN_VIEWBOX = { width: 2212, height: 1028 } as const;

export const ROOM_SHAPES = {
  "slot-1": { kind: "rect", x: 201, y: 66, width: 633, height: 419 },
  "slot-2": { kind: "rect", x: 848, y: 68, width: 453, height: 415 },
  "slot-3": { kind: "rect", x: 684, y: 623, width: 471, height: 294 },
  "slot-4": {
    kind: "polygon",
    points:
      "1329,623 1331,995 1415,989 1532,973 1530,911 1546,909 1542,950 1751,940 1749,627",
  },
  "slot-5": { kind: "rect", x: 1755, y: 66, width: 394, height: 352 },
  "slot-6": {
    kind: "polygon",
    points: "1757,621 1761,967 1862,987 1974,993 1970,922 2153,918 2149,618",
  },
} as const satisfies Record<string, RoomShape>;

export type SvgSlotId = keyof typeof ROOM_SHAPES;

export function getShapeCenter(shape: RoomShape): { x: number; y: number } {
  if (shape.kind === "rect") {
    return { x: shape.x + shape.width / 2, y: shape.y + shape.height / 2 };
  }
  const points = shape.points
    .trim()
    .split(/\s+/)
    .map((p) => p.split(",").map(Number));
  const xs = points.map((p) => p[0] ?? 0);
  const ys = points.map((p) => p[1] ?? 0);
  return {
    x: (Math.min(...xs) + Math.max(...xs)) / 2,
    y: (Math.min(...ys) + Math.max(...ys)) / 2,
  };
}
