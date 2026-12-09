import 'dotenv/config';
import { db } from '../index.js';
import { buildings, floors, rooms } from '../schema.js';
import { buildCampusRows } from './campus-data.js';

const { buildingRows, floorRows, roomRows } = buildCampusRows();

// Kolejność ma znaczenie: buildings -> floors -> rooms (klucze obce).
await db.insert(buildings).values(buildingRows).onConflictDoNothing({ target: buildings.id });
await db.insert(floors).values(floorRows).onConflictDoNothing({ target: floors.id });

await db.insert(rooms).values(roomRows).onConflictDoNothing({ target: rooms.id });

console.log(
  `Zapisano budynki: ${buildingRows.length}, piętra: ${floorRows.length}, sale: ${roomRows.length}`,
);
