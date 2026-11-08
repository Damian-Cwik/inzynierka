import { useState } from "react";
import { getBuilding } from "@/lib/campus";
import type { Building, BuildingCode } from "@/types/campus";

export interface UseCampusSelectionResult {
  building: Building;
  floor: number;
  selectBuilding: (code: BuildingCode) => void;
  selectFloor: (level: number) => void;
}

export function useCampusSelection(
  initialCode: BuildingCode = "C",
  initialFloor: number = 1,
): UseCampusSelectionResult {
  const [buildingCode, setBuildingCode] = useState<BuildingCode>(initialCode);
  const [floor, setFloor] = useState<number>(initialFloor);

  const building = getBuilding(buildingCode);

  const selectBuilding = (code: BuildingCode): void => {
    const next = getBuilding(code);
    setBuildingCode(code);
    setFloor((prev) =>
      next.floors.some((f) => f.level === prev)
        ? prev
        : (next.floors[0]?.level ?? 0),
    );
  };

  const selectFloor = (level: number): void => {
    if (building.floors.some((f) => f.level === level)) setFloor(level);
  };

  return { building, floor, selectBuilding, selectFloor };
}
