import { drizzle } from "drizzle-orm/better-sqlite3";
import Database from "better-sqlite3";
import { relations } from "./schema.js";

const sqlite = new Database(process.env.DATABASE_URL);
// WAL + synchronous=NORMAL: szybkie zapisy; przy awarii zasilania można stracić
// ostatnie commity, ale baza nie ulega korupcji (akceptowalne dla rezerwacji sal).
sqlite.pragma("journal_mode = WAL");
sqlite.pragma("synchronous = NORMAL");
sqlite.pragma("foreign_keys = ON");

const db = drizzle({ client: sqlite, relations });

export type AppDatabase = typeof db;

export { db };
