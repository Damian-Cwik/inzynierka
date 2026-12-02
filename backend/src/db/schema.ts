import { defineRelations, sql } from "drizzle-orm";
import {
  integer,
  text,
  snakeCase,
  check,
  unique,
  real,
  index,
} from "drizzle-orm/sqlite-core";
import { v7 as uuidv7 } from "uuid";

export const APP_ROLES = {
  STUDENT: "STUDENT",
  LECTURER: "LECTURER",
  ADMIN: "ADMIN",
} as const;

export const ROLE_NAMES = ["STUDENT", "LECTURER", "ADMIN"] as const;

export type AppRole = (typeof APP_ROLES)[keyof typeof APP_ROLES];

export const ROOM_TYPES = {
  LECTURE: "LECTURE",
  LAB: "LAB",
  EXERCISE: "EXERCISE",
} as const;

export const ROOM_TYPE_NAMES = ["LECTURE", "LAB", "EXERCISE"] as const;

export type RoomType = (typeof ROOM_TYPES)[keyof typeof ROOM_TYPES];

export const roles = snakeCase.table("roles", {
  id: text().primaryKey().$defaultFn(uuidv7),
  name: text({ enum: ROLE_NAMES }).notNull().unique(),
});

export const users = snakeCase.table("users", {
  id: text().primaryKey().$defaultFn(uuidv7),
  name: text().notNull(),
  email: text().notNull().unique(),
  password: text().notNull(),
  roleId: text()
    .notNull()
    .references(() => roles.id, { onDelete: "restrict" }),
  createdAt: text()
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
});

export const buildings = snakeCase.table(
  "buildings",
  {
    id: text().primaryKey().$defaultFn(uuidv7),
    code: text().notNull().unique(), // 'C' | 'D'
    name: text().notNull(),
  },
  (t) => [check("buildings_code_check", sql`${t.code} in ('C', 'D')`)],
);

export const floors = snakeCase.table(
  "floors",
  {
    id: text().primaryKey().$defaultFn(uuidv7),
    buildingId: text()
      .notNull()
      .references(() => buildings.id, { onDelete: "cascade" }),
    level: integer().notNull(),
  },
  (t) => [unique("floors_building_level_unique").on(t.buildingId, t.level)],
);

export const rooms = snakeCase.table(
  "rooms",
  {
    id: text().primaryKey().$defaultFn(uuidv7),
    floorId: text()
      .notNull()
      .references(() => floors.id, { onDelete: "cascade" }),
    signature: text().notNull().unique(),
    name: text().notNull(),
    roomType: text({ enum: ROOM_TYPE_NAMES }).notNull(),
    svgId: text().notNull(),
    description: text(),
    isPlaceholder: integer({ mode: "boolean" }).notNull().default(false),
  },
  (t) => [
    unique("rooms_floor_svg_unique").on(t.floorId, t.svgId),
    check(
      "rooms_type_check",
      sql`${t.roomType} in ('LECTURE', 'LAB', 'EXERCISE')`,
    ),
  ],
);



export const reservations = snakeCase.table(
  "reservations",
  {
    id: text().primaryKey().$defaultFn(uuidv7),
    userId: text()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    roomId: text()
      .notNull()
      .references(() => rooms.id, { onDelete: "cascade" }),
    startTime: text().notNull(),
    endTime: text().notNull(),
    title: text().notNull(),
    description: text(),
    createdAt: text()
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [
    index("reservations_room_start_idx").on(t.roomId, t.startTime),
    check("reservations_time_check", sql`${t.endTime} > ${t.startTime}`),
  ],
);

export const relations = defineRelations(
  { users, roles, buildings, floors, rooms, reservations },
  (r) => ({
    roles: {
      users: r.many.users({
        from: r.roles.id,
        to: r.users.roleId,
      }),
    },
    users: {
      role: r.one.roles({
        from: r.users.roleId,
        to: r.roles.id,
      }),
      reservations: r.many.reservations({
        from: r.users.id,
        to: r.reservations.userId,
      }),
    },
    buildings: {
      floors: r.many.floors({
        from: r.buildings.id,
        to: r.floors.buildingId,
      }),
    },
    floors: {
      building: r.one.buildings({
        from: r.floors.buildingId,
        to: r.buildings.id,
      }),
      rooms: r.many.rooms({
        from: r.floors.id,
        to: r.rooms.floorId,
      }),
    },
    rooms: {
      floor: r.one.floors({
        from: r.rooms.floorId,
        to: r.floors.id,
      }),
      reservations: r.many.reservations({
        from: r.rooms.id,
        to: r.reservations.roomId,
      }),
    },
    reservations: {
      user: r.one.users({
        from: r.reservations.userId,
        to: r.users.id,
      }),
      room: r.one.rooms({
        from: r.reservations.roomId,
        to: r.rooms.id,
      }),
    },
  }),
);
