import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import type { AppDatabase } from "../db/index.js";
import { relations } from "../db/schema.js";

const DDL = `
CREATE TABLE roles (id text PRIMARY KEY, name text NOT NULL UNIQUE);
CREATE TABLE users (
  id text PRIMARY KEY, name text NOT NULL, email text NOT NULL UNIQUE,
  password text NOT NULL, role_id text NOT NULL REFERENCES roles(id),
  created_at text NOT NULL
);
CREATE TABLE buildings (id text PRIMARY KEY, code text NOT NULL UNIQUE, name text NOT NULL);
CREATE TABLE floors (
  id text PRIMARY KEY, building_id text NOT NULL REFERENCES buildings(id) ON DELETE CASCADE,
  level integer NOT NULL, UNIQUE (building_id, level)
);
CREATE TABLE rooms (
  id text PRIMARY KEY, floor_id text NOT NULL REFERENCES floors(id) ON DELETE CASCADE,
  signature text NOT NULL UNIQUE, name text NOT NULL, room_type text NOT NULL,
  svg_id text NOT NULL, description text, is_active integer NOT NULL DEFAULT 1
);
CREATE TABLE reservations (
  id text PRIMARY KEY, user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  room_id text NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
  start_time text NOT NULL, end_time text NOT NULL, title text NOT NULL,
  description text, created_at text NOT NULL,
  CHECK (end_time > start_time)
);
`;

/** Baza w pamięci z minimalnym zestawem danych: 2 wykładowców, studenta i admina, dwie sale aktywne i jedna nieaktywna. */
export function createTestDb(): AppDatabase {
  const sqlite = new Database(":memory:");
  sqlite.pragma("foreign_keys = ON");
  sqlite.exec(DDL);

  const now = new Date().toISOString();
  sqlite.exec(`
    INSERT INTO roles (id, name) VALUES ('role-student', 'STUDENT'), ('role-lecturer', 'LECTURER'), ('role-admin', 'ADMIN');
    INSERT INTO users (id, name, email, password, role_id, created_at) VALUES
      ('u1', 'Ala', 'ala@test.pl', 'x', 'role-lecturer', '${now}'),
      ('u2', 'Olek', 'olek@test.pl', 'x', 'role-lecturer', '${now}'),
      ('s1', 'Stasia', 'stasia@test.pl', 'x', 'role-student', '${now}'),
      ('admin', 'Admin', 'admin@test.pl', 'x', 'role-admin', '${now}');
    INSERT INTO buildings (id, code, name) VALUES ('building-c', 'C', 'Budynek C');
    INSERT INTO floors (id, building_id, level) VALUES ('floor-c-1', 'building-c', 1);
    INSERT INTO rooms (id, floor_id, signature, name, room_type, svg_id, is_active) VALUES
      ('room-a', 'floor-c-1', 'C101', 'Sala A', 'LECTURE', 'slot-1', 1),
      ('room-b', 'floor-c-1', 'C102', 'Sala B', 'LAB', 'slot-2', 1),
      ('room-p', 'floor-c-1', 'C103', 'Sala nieaktywna', 'LAB', 'slot-3', 0);
  `);

  return drizzle({ client: sqlite, relations }) as unknown as AppDatabase;
}
