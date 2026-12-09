import { beforeEach, describe, expect, it, vi } from "vitest";
import { getFloorPlan } from "@/lib/floorGeometry";

const get = vi.hoisted(() => vi.fn());
vi.mock("@/lib/api", () => ({ api: { get } }));

import { getRooms } from "../campusApi";

const [knownSvgId] = Object.keys(getFloorPlan("C", 1)!.shapes);

const apiRoom = (overrides: Record<string, unknown> = {}) => ({
  id: "room-1",
  signature: "C101",
  name: "Sala A",
  roomType: "LECTURE",
  svgId: knownSvgId,
  reservations: [],
  ...overrides,
});

const respond = (rooms: unknown[]) =>
  get.mockResolvedValue({ data: { success: true, data: { rooms } } });

beforeEach(() => {
  get.mockReset();
});

describe("getRooms", () => {
  it("odpytuje /rooms z budynkiem i piętrem", async () => {
    // Arrange
    respond([]);

    // Act
    await getRooms("C", 1);

    // Assert
    expect(get).toHaveBeenCalledWith("/rooms", {
      params: { building: "C", floor: 1 },
    });
  });

  it("zamienia kody typów sal na polskie etykiety", async () => {
    // Arrange
    const ids = Object.keys(getFloorPlan("C", 1)!.shapes);
    respond([
      apiRoom({ id: "a", svgId: ids[0], roomType: "LECTURE" }),
      apiRoom({ id: "b", svgId: ids[1], roomType: "LAB" }),
      apiRoom({ id: "c", svgId: ids[2], roomType: "EXERCISE" }),
    ]);

    // Act
    const rooms = await getRooms("C", 1);

    // Assert
    expect(rooms.map((r) => r.roomType)).toEqual([
      "Sala wykładowa",
      "Laboratorium",
      "Sala ćwiczeń",
    ]);
  });

  it("pomija sale bez kształtu na planie piętra", async () => {
    // Arrange
    respond([apiRoom(), apiRoom({ id: "x", svgId: "nie-ma-takiego" })]);

    // Act
    const rooms = await getRooms("C", 1);

    // Assert
    expect(rooms.map((r) => r.id)).toEqual(["room-1"]);
  });

  it("przelicza rezerwacje z UTC na czas kampusu", async () => {
    // Arrange
    respond([
      apiRoom({
        reservations: [
          {
            id: "r1",
            startTime: "2026-01-12T09:00:00.000Z",
            endTime: "2026-01-12T10:30:00.000Z",
            title: "Zajęcia",
          },
        ],
      }),
    ]);

    // Act
    const [room] = await getRooms("C", 1);

    // Assert
    expect(room?.bookings).toEqual([
      { id: "r1", date: "2026-01-12", start: "10:00", end: "11:30", title: "Zajęcia" },
    ]);
  });

  it("koniec o północy następnego dnia pokazuje jako 23:59", async () => {
    // Arrange
    respond([
      apiRoom({
        reservations: [
          {
            id: "r1",
            startTime: "2026-01-12T20:00:00.000Z",
            endTime: "2026-01-12T23:00:00.000Z",
            title: "Wieczór",
          },
        ],
      }),
    ]);

    // Act
    const [room] = await getRooms("C", 1);

    // Assert
    expect(room?.bookings[0]).toMatchObject({ start: "21:00", end: "23:59" });
  });

  it("rzuca błąd przy odpowiedzi niezgodnej ze schematem", async () => {
    // Arrange
    get.mockResolvedValue({ data: { success: true, data: { rooms: [{ id: 1 }] } } });

    // Act
    const result = getRooms("C", 1);

    // Assert
    await expect(result).rejects.toThrow();
  });

  it("błąd żądania zamienia na Error z komunikatem", async () => {
    // Arrange
    get.mockRejectedValue(new Error("Brak połączenia"));

    // Act
    const result = getRooms("C", 1);

    // Assert
    await expect(result).rejects.toThrow("Brak połączenia");
  });

  it("zwraca puste dla piętra bez rzutu", async () => {
    // Arrange
    respond([apiRoom()]);

    // Act
    const rooms = await getRooms("D", 0);

    // Assert
    expect(rooms).toEqual([]);
  });
});
