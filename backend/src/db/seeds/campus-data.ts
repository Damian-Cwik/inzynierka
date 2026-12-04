import { ROOM_TYPES } from '../schema.js';
import type { RoomType } from '../schema.js';

export type BuildingCode = 'C' | 'D';

export interface BuildingSeed {
  id: string;
  code: BuildingCode;
  name: string;
  levels: readonly number[];
}

export interface RoomTemplate {
  svgId: string;
  numbers: readonly number[];
  name: string;
  roomType: RoomType;
}

export const BUILDING_SEEDS: readonly BuildingSeed[] = [
  { id: 'building-c', code: 'C', name: 'Budynek C', levels: [1, 2, 3] },
  { id: 'building-d', code: 'D', name: 'Budynek D', levels: [0, 1] },
];

/** Domyślny zestaw (placeholdery pięter bez własnego rzutu; C-1 ma ten sam układ). */
const DEFAULT_TEMPLATES: readonly RoomTemplate[] = [
  { svgId: 'slot-1', numbers: [1, 2], name: 'Sala wykładowa', roomType: ROOM_TYPES.LECTURE },
  { svgId: 'slot-2', numbers: [6], name: 'Sala wykładowa', roomType: ROOM_TYPES.LECTURE },
  { svgId: 'slot-3', numbers: [5], name: 'Pracownia komputerowa', roomType: ROOM_TYPES.LAB },
  { svgId: 'slot-4', numbers: [9], name: 'Pracownia komputerowa', roomType: ROOM_TYPES.LAB },
  { svgId: 'slot-5', numbers: [11], name: 'Pracownia komputerowa', roomType: ROOM_TYPES.LAB },
  { svgId: 'slot-6', numbers: [12], name: 'Pracownia komputerowa', roomType: ROOM_TYPES.LAB },
];

const C2_TEMPLATES: readonly RoomTemplate[] = [
  { svgId: 'slot-1', numbers: [1, 2], name: 'Sala wykładowa', roomType: ROOM_TYPES.LECTURE },
  { svgId: 'slot-2', numbers: [4, 6], name: 'Sala wykładowa', roomType: ROOM_TYPES.LECTURE },
  { svgId: 'slot-3', numbers: [5], name: 'Sala ćwiczeń', roomType: ROOM_TYPES.EXERCISE },
  { svgId: 'slot-4', numbers: [9], name: 'Sala ćwiczeń', roomType: ROOM_TYPES.EXERCISE },
  { svgId: 'slot-5', numbers: [10], name: 'Sala ćwiczeń', roomType: ROOM_TYPES.EXERCISE },
  { svgId: 'slot-6', numbers: [12], name: 'Sala ćwiczeń', roomType: ROOM_TYPES.EXERCISE },
  { svgId: 'slot-7', numbers: [13], name: 'Sala ćwiczeń', roomType: ROOM_TYPES.EXERCISE },
];

const C3_TEMPLATES: readonly RoomTemplate[] = [
  { svgId: 'slot-1', numbers: [1, 2], name: 'Sala wykładowa', roomType: ROOM_TYPES.LECTURE },
  { svgId: 'slot-2', numbers: [4, 6], name: 'Sala wykładowa', roomType: ROOM_TYPES.LECTURE },
  { svgId: 'slot-3', numbers: [3], name: 'Sala ćwiczeń', roomType: ROOM_TYPES.EXERCISE },
  { svgId: 'slot-4', numbers: [9], name: 'Sala ćwiczeń', roomType: ROOM_TYPES.EXERCISE },
  { svgId: 'slot-5', numbers: [10], name: 'Sala ćwiczeń', roomType: ROOM_TYPES.EXERCISE },
  { svgId: 'slot-6', numbers: [12], name: 'Sala ćwiczeń', roomType: ROOM_TYPES.EXERCISE },
  { svgId: 'slot-7', numbers: [13], name: 'Sala ćwiczeń', roomType: ROOM_TYPES.EXERCISE },
];

export const ROOM_TEMPLATES_BY_FLOOR: Readonly<Record<string, readonly RoomTemplate[]>> = {
  'C-1': DEFAULT_TEMPLATES,
  'C-2': C2_TEMPLATES,
  'C-3': C3_TEMPLATES,
};

/** Piętra z własnym rzutem, na których sale są rezerwowalne. */
export const BOOKABLE_FLOORS = new Set(['C-1', 'C-2', 'C-3']);

export const floorId = (code: BuildingCode, level: number): string =>
  `floor-${code.toLowerCase()}-${level}`;

export const roomId = (code: BuildingCode, level: number, svgId: string): string =>
  `room-${code.toLowerCase()}-${level}-${svgId}`;

export const signatureOf = (
  code: BuildingCode,
  level: number,
  numbers: readonly number[],
): string =>
  `${code}${numbers.map((n) => `${level}${String(n).padStart(2, '0')}`).join('/')}`;

export function buildCampusRows() {
  const buildingRows = BUILDING_SEEDS.map(({ id, code, name }) => ({ id, code, name }));

  const floorRows = BUILDING_SEEDS.flatMap((building) =>
    building.levels.map((level) => ({
      id: floorId(building.code, level),
      buildingId: building.id,
      level,
    })),
  );

  const roomRows = BUILDING_SEEDS.flatMap((building) =>
    building.levels.flatMap((level) => {
      const key = `${building.code}-${level}`;
      const templates = ROOM_TEMPLATES_BY_FLOOR[key] ?? DEFAULT_TEMPLATES;
      return templates.map((tpl) => ({
        id: roomId(building.code, level, tpl.svgId),
        floorId: floorId(building.code, level),
        signature: signatureOf(building.code, level, tpl.numbers),
        name: tpl.name,
        roomType: tpl.roomType,
        svgId: tpl.svgId,
        isPlaceholder: !BOOKABLE_FLOORS.has(key),
      }));
    }),
  );

  return { buildingRows, floorRows, roomRows };
}
