import 'dotenv/config';
import { and, eq, inArray, sql } from 'drizzle-orm';
import { db } from '../index.js';
import { buildings, floors, rooms } from '../schema.js';
import { buildCampusRows, floorId } from './campus-data.js';

const { buildingRows, floorRows, roomRows } = buildCampusRows();

// Kolejność ma znaczenie: buildings -> floors -> rooms (klucze obce).
await db.insert(buildings).values(buildingRows).onConflictDoNothing({ target: buildings.id });
await db.insert(floors).values(floorRows).onConflictDoNothing({ target: floors.id });

// Stare placeholdery pięter C2 i C3 (inne sygnatury/sloty) kolidowałyby z unikalnością
// `signature`. Placeholdery nie mają rezerwacji, więc usunięcie jest bezpieczne; ponowne
// uruchomienie nie rusza już rezerwowalnych sal.
await db
  .delete(rooms)
  .where(and(inArray(rooms.floorId, [floorId('C', 2), floorId('C', 3)]), eq(rooms.isPlaceholder, true)));

await db
  .insert(rooms)
  .values(roomRows)
  .onConflictDoUpdate({
    target: rooms.id,
    set: {
      signature: sql`excluded.signature`,
      name: sql`excluded.name`,
      roomType: sql`excluded.room_type`,
      svgId: sql`excluded.svg_id`,
      isPlaceholder: sql`excluded.is_placeholder`,
    },
  });

console.log(
  `Zapisano budynki: ${buildingRows.length}, piętra: ${floorRows.length}, sale: ${roomRows.length}`,
);
