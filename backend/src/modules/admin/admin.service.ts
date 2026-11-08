import { and, asc, count, desc, eq, gt, gte, lt, sql } from "drizzle-orm";
import type { AppDatabase } from "../../db/index.js";
import {
  APP_ROLES,
  reservations,
  roles,
  rooms,
  users,
} from "../../db/schema.js";
import { campusToday, utcToWall, wallToUtc } from "../../lib/campusTime.js";
import { END_OF_DAY_LABEL } from "../reservations/reservations.time.js";
import type { AdminReservationsQuery } from "./admin.schema.js";

export interface AdminReservationDto {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  roomId: string;
  roomSignature: string;
  roomName: string;
  date: string;
  start: string;
  end: string;
  title: string;
}

function nextDay(date: string): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}

function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, "\\$&");
}

interface ReservationJoinRow {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  roomId: string;
  roomSignature: string;
  roomName: string;
  startTime: string;
  endTime: string;
  title: string;
}

function mapReservation(row: ReservationJoinRow): AdminReservationDto {
  const start = utcToWall(row.startTime);
  const end = utcToWall(row.endTime);
  return {
    id: row.id,
    userId: row.userId,
    userName: row.userName,
    userEmail: row.userEmail,
    roomId: row.roomId,
    roomSignature: row.roomSignature,
    roomName: row.roomName,
    date: start.date,
    start: start.time,
    end: end.date === start.date ? end.time : END_OF_DAY_LABEL,
    title: row.title,
  };
}

function selectReservationRows(database: AppDatabase) {
  return database
    .select({
      id: reservations.id,
      userId: reservations.userId,
      userName: users.name,
      userEmail: users.email,
      roomId: reservations.roomId,
      roomSignature: rooms.signature,
      roomName: rooms.name,
      startTime: reservations.startTime,
      endTime: reservations.endTime,
      title: reservations.title,
    })
    .from(reservations)
    .innerJoin(users, eq(reservations.userId, users.id))
    .innerJoin(rooms, eq(reservations.roomId, rooms.id));
}

export function listAdminReservations(
  database: AppDatabase,
  query: AdminReservationsQuery,
) {
  const fromUtc = query.from ? wallToUtc(query.from, "00:00") : null;
  const toUtc = query.to ? wallToUtc(nextDay(query.to), "00:00") : null;

  const filter = and(
    query.userId ? eq(reservations.userId, query.userId) : undefined,
    query.roomId ? eq(reservations.roomId, query.roomId) : undefined,
    fromUtc ? gte(reservations.startTime, fromUtc) : undefined,
    toUtc ? lt(reservations.startTime, toUtc) : undefined,
    query.q
      ? sql`${reservations.title} like ${`%${escapeLike(query.q)}%`} escape '\\'`
      : undefined,
  );

  const rows = selectReservationRows(database)
    .where(filter)
    .orderBy(desc(reservations.startTime), asc(reservations.id))
    .limit(query.limit)
    .offset(query.offset)
    .all();

  const total =
    database
      .select({ total: count() })
      .from(reservations)
      .where(filter)
      .get()?.total ?? 0;

  const data = rows.map(mapReservation);

  return {
    reservations: data,
    total,
    limit: query.limit,
    offset: query.offset,
  };
}

export function listAdminRooms(database: AppDatabase) {
  return database
    .select({ id: rooms.id, signature: rooms.signature, name: rooms.name })
    .from(rooms)
    .where(eq(rooms.isPlaceholder, false))
    .orderBy(asc(rooms.signature))
    .all();
}

export const STATS_DAYS_BACK = 7;
export const STATS_DAYS_AHEAD = 7;
const TODAY_UPCOMING_LIMIT = 6;
const RECENT_LIMIT = 5;

function addDays(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function utcRange(fromDate: string, toDateExclusive: string) {
  const from = wallToUtc(fromDate, "00:00");
  const to = wallToUtc(toDateExclusive, "00:00");
  if (!from || !to) throw new Error("Niepoprawny zakres dat statystyk");
  return { from, to };
}

export function getAdminStats(database: AppDatabase, now: Date = new Date()) {
  const nowIso = now.toISOString();
  const total = (query: { total: number } | undefined) => query?.total ?? 0;

  const usersTotal = total(
    database.select({ total: count() }).from(users).get(),
  );
  const adminsTotal = total(
    database
      .select({ total: count() })
      .from(users)
      .innerJoin(roles, eq(users.roleId, roles.id))
      .where(eq(roles.name, APP_ROLES.ADMIN))
      .get(),
  );
  const reservationsTotal = total(
    database.select({ total: count() }).from(reservations).get(),
  );
  const upcomingReservations = total(
    database
      .select({ total: count() })
      .from(reservations)
      .where(gt(reservations.endTime, nowIso))
      .get(),
  );

  const today = campusToday(now);

  // Rezerwacje w czasie: okno [dziś - 7, dziś + 7), dni bez rezerwacji = 0.
  const firstDay = addDays(today, -STATS_DAYS_BACK);
  const days = Array.from(
    { length: STATS_DAYS_BACK + STATS_DAYS_AHEAD },
    (_, i) => addDays(firstDay, i),
  );
  const chartRange = utcRange(firstDay, addDays(firstDay, days.length));
  const counts = new Map<string, number>(days.map((day) => [day, 0]));
  const chartRows = database
    .select({ startTime: reservations.startTime })
    .from(reservations)
    .where(
      and(
        gte(reservations.startTime, chartRange.from),
        lt(reservations.startTime, chartRange.to),
      ),
    )
    .all();
  for (const row of chartRows) {
    const date = utcToWall(row.startTime).date;
    counts.set(date, (counts.get(date) ?? 0) + 1);
  }
  const reservationsByDay = days.map((date) => ({
    date,
    count: counts.get(date) ?? 0,
  }));

  // Dzisiaj w kampusie
  const todayRange = utcRange(today, addDays(today, 1));
  const todayRows = selectReservationRows(database)
    .where(
      and(
        gte(reservations.startTime, todayRange.from),
        lt(reservations.startTime, todayRange.to),
      ),
    )
    .orderBy(asc(reservations.startTime), asc(reservations.id))
    .all();
  const roomsOccupiedNow = new Set(
    todayRows
      .filter((row) => row.startTime <= nowIso && row.endTime > nowIso)
      .map((row) => row.roomId),
  ).size;

  const recentUsers = database
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      role: roles.name,
      createdAt: users.createdAt,
    })
    .from(users)
    .innerJoin(roles, eq(users.roleId, roles.id))
    .orderBy(desc(users.createdAt), desc(users.id))
    .limit(RECENT_LIMIT)
    .all();

  const recentReservations = selectReservationRows(database)
    .orderBy(desc(reservations.createdAt), desc(reservations.id))
    .limit(RECENT_LIMIT)
    .all()
    .map(mapReservation);

  return {
    usersTotal,
    adminsTotal,
    reservationsTotal,
    upcomingReservations,
    reservationsByDay,
    today: {
      date: today,
      reservationsCount: todayRows.length,
      roomsOccupiedNow,
      upcoming: todayRows
        .filter((row) => row.endTime > nowIso)
        .slice(0, TODAY_UPCOMING_LIMIT)
        .map(mapReservation),
    },
    recentUsers,
    recentReservations,
  };
}
