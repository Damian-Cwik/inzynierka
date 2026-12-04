import floorC1Url from "@/assets/budynek-c-pietro-1.png";
import floorC2Url from "@/assets/budynek-c-pietro-2.png";
import floorC3Url from "@/assets/budynek-c-pietro-3.png";
import type { RoomShape } from "@/types/campus";

export interface FloorPlanDefinition {
  imageUrl: string;
  /** Rozmiar naturalny obrazu; kształty są w tym samym układzie współrzędnych. */
  viewBox: { width: number; height: number };
  shapes: Record<string, RoomShape>;
}

/** Szerokość viewBoxu rzutu referencyjnego (C-1); od niej skalujemy obrysy i etykiety. */
export const REFERENCE_VIEWBOX_WIDTH = 2212;

const FLOOR_C1: FloorPlanDefinition = {
  imageUrl: floorC1Url,
  viewBox: { width: 2212, height: 1028 },
  shapes: {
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
  },
};

const FLOOR_C2: FloorPlanDefinition = {
  imageUrl: floorC2Url,
  viewBox: { width: 2660, height: 1230 },
  shapes: {
    "slot-1": { kind: "rect", x: 262, y: 38, width: 766, height: 505 },
    "slot-2": { kind: "rect", x: 1044, y: 42, width: 553, height: 504 },
    "slot-3": { kind: "rect", x: 1042, y: 717, width: 374, height: 370 },
    "slot-4": {
      kind: "polygon",
      points: "1620,715 1876,717 1874,1148 1801,1164 1702,1176 1620,1178",
    },
    "slot-5": { kind: "rect", x: 1886, y: 722, width: 251, height: 388 },
    "slot-6": { kind: "rect", x: 2147, y: 49, width: 462, height: 433 },
    "slot-7": {
      kind: "polygon",
      points:
        "2612,724 2607,1091 2396,1089 2396,1178 2283,1174 2217,1162 2149,1150 2144,724",
    },
  },
};

const FLOOR_C3: FloorPlanDefinition = {
  imageUrl: floorC3Url,
  viewBox: { width: 2670, height: 1310 },
  shapes: {
    "slot-1": { kind: "rect", x: 256, y: 66, width: 792, height: 541 },
    "slot-2": { kind: "rect", x: 1055, y: 71, width: 567, height: 536 },
    "slot-3": { kind: "rect", x: 857, y: 784, width: 385, height: 413 },
    "slot-4": {
      kind: "polygon",
      points: "1730,1253 1834,1237 1902,1223 1895,784 1645,784 1647,1260",
    },
    "slot-5": { kind: "rect", x: 1907, y: 781, width: 243, height: 399 },
    "slot-6": { kind: "rect", x: 2157, y: 73, width: 453, height: 446 },
    "slot-7": {
      kind: "polygon",
      points:
        "2158,782 2610,779 2610,1166 2414,1171 2419,1133 2393,1133 2395,1171 2398,1237 2296,1234 2232,1227 2169,1213",
    },
  },
};

export const FLOOR_PLANS: Record<string, FloorPlanDefinition> = {
  "C-1": FLOOR_C1,
  "C-2": FLOOR_C2,
  "C-3": FLOOR_C3,
};

export const floorPlanKey = (code: string, level: number): string =>
  `${code}-${level}`;

export function hasOwnFloorPlan(code: string, level: number): boolean {
  return floorPlanKey(code, level) in FLOOR_PLANS;
}

/** Rzut dla piętra; gdy brak własnego (C3, D), poglądowo rzut C-1. */
export function getFloorPlan(code: string, level: number): FloorPlanDefinition {
  return FLOOR_PLANS[floorPlanKey(code, level)] ?? FLOOR_C1;
}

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
