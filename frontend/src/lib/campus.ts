import * as z from "zod";
import type { Building, BuildingCode, Floor } from "@/types/campus";

export const floorLabel = (level: number): string =>
  level === 0 ? "Parter" : `Piętro ${level}`;

const makeFloors = (levels: readonly number[]): Floor[] =>
  levels.map((level) => ({ level, label: floorLabel(level) }));

export const BUILDINGS: readonly Building[] = [
  {
    id: "building-c",
    code: "C",
    name: "Budynek C",
    numberOfFloors: 3,
    floors: makeFloors([1, 2, 3]),
  },
  {
    id: "building-d",
    code: "D",
    name: "Budynek D",
    numberOfFloors: 2,
    floors: makeFloors([0, 1]),
  },
];

export function getBuilding(code: BuildingCode): Building {
  const building = BUILDINGS.find((b) => b.code === code);
  if (!building) throw new Error(`Nieznany budynek: ${code}`);
  return building;
}

export const roomMetaSchema = z.object({
  signature: z.string(),
  capacity: z.number().int(),
  area: z.string(),
  svgId: z.string(),
  placeholder: z.boolean(),
});
export type RoomMeta = z.infer<typeof roomMetaSchema>;
