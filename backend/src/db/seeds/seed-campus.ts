import 'dotenv/config';
import { db } from '../index.js';
import { buildings, floors, rooms, ROOM_TYPES } from '../schema.js';
import type { RoomType } from '../schema.js';

type BuildingCode = 'C' | 'D';

interface BuildingSeed {
  id: string;
  code: BuildingCode;
  name: string;
  levels: readonly number[];
}

interface RoomTemplate {
  svgId: string;
  numbers: readonly number[];
  name: string;
  roomType: RoomType;
}

const BUILDING_SEEDS: readonly BuildingSeed[] = [
  { id: 'building-c', code: 'C', name: 'Budynek C', levels: [1, 2, 3] },
  { id: 'building-d', code: 'D', name: 'Budynek D', levels: [0, 1] },
];


const ROOM_TEMPLATES: readonly RoomTemplate[] = [
  { svgId: 'slot-1', numbers: [1, 2], name: 'Aula wykładowa', roomType: ROOM_TYPES.LECTURE },
  { svgId: 'slot-2', numbers: [6], name: 'Laboratorium komputerowe', roomType: ROOM_TYPES.LAB },
  { svgId: 'slot-3', numbers: [5], name: 'Sala ćwiczeniowa', roomType: ROOM_TYPES.EXERCISE },
  { svgId: 'slot-4', numbers: [9], name: 'Pracownia projektowa', roomType: ROOM_TYPES.LAB },
  { svgId: 'slot-5', numbers: [11], name: 'Gabinet / Sala seminaryjna', roomType: ROOM_TYPES.EXERCISE },
  { svgId: 'slot-6', numbers: [12], name: 'Sala ćwiczeniowa', roomType: ROOM_TYPES.EXERCISE },
];

const floorId = (code: BuildingCode, level: number): string =>
  `floor-${code.toLowerCase()}-${level}`;

const roomId = (code: BuildingCode, level: number, svgId: string): string =>
  `room-${code.toLowerCase()}-${level}-${svgId}`;

const signatureOf = (code: BuildingCode, level: number, numbers: readonly number[]): string =>
  `${code}${numbers.map((n) => `${level}${String(n).padStart(2, '0')}`).join('/')}`;

const buildingRows = BUILDING_SEEDS.map(({ id, code, name }) => ({ id, code, name }));

const floorRows = BUILDING_SEEDS.flatMap((building) =>
  building.levels.map((level) => ({
    id: floorId(building.code, level),
    buildingId: building.id,
    level,
  })),
);

const roomRows = BUILDING_SEEDS.flatMap((building) =>
  building.levels.flatMap((level) =>
    ROOM_TEMPLATES.map((tpl) => ({
      id: roomId(building.code, level, tpl.svgId),
      floorId: floorId(building.code, level),
      signature: signatureOf(building.code, level, tpl.numbers),
      name: tpl.name,
      roomType: tpl.roomType,
      svgId: tpl.svgId,
      isPlaceholder: !(building.code === 'C' && level === 1),
    })),
  ),
);

// Kolejność ma znaczenie: buildings -> floors -> rooms (klucze obce).
await db.insert(buildings).values(buildingRows).onConflictDoNothing({ target: buildings.id });
await db.insert(floors).values(floorRows).onConflictDoNothing({ target: floors.id });
await db.insert(rooms).values(roomRows).onConflictDoNothing({ target: rooms.id });

console.log(
  `Zapisano budynki: ${buildingRows.length}, piętra: ${floorRows.length}, sale: ${roomRows.length}`,
);
