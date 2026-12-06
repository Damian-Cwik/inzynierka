import { describe, expect, it } from "vitest";
import { wallToUtc } from "../../lib/campusTime.js";
import { createTestDb } from "../../test/testDb.js";
import { createReservation } from "../reservations/reservations.service.js";
import {
  busyForDate,
  buildAssistantContext,
  findFreeWindows,
  listBookableRooms,
} from "./assistant.context.js";
import {
  findRoom,
  normalizeTime,
  runAssistantQuery,
  validateProposals,
} from "./assistant.service.js";

const NOW = new Date("2026-10-20T08:00:00.000Z");
const DAY = "2026-10-28";

const utc = (date: string, time: string): string => {
  const value = wallToUtc(date, time);
  if (!value) throw new Error("bad time");
  return value;
};

const book = (
  db: ReturnType<typeof createTestDb>,
  roomId: string,
  start: string,
  end: string,
  userId = "u1",
) =>
  createReservation(db, {
    userId,
    roomId,
    startTime: utc(DAY, start),
    endTime: end === "24:00" ? utc("2026-10-29", "00:00") : utc(DAY, end),
    title: "Zajęcia",
  });

describe("findFreeWindows", () => {
  it("zwraca całą dobę przy braku rezerwacji", () => {
    // Arrange
    const busy: { start: number; end: number }[] = [];

    // Act
    const windows = findFreeWindows(busy);

    // Assert
    expect(windows).toEqual([{ start: 0, end: 1440 }]);
  });

  it("wycina zajęte przedziały i łączy zachodzące", () => {
    // Arrange
    const busy = [
      { start: 600, end: 660 },
      { start: 630, end: 720 },
    ];

    // Act
    const windows = findFreeWindows(busy);

    // Assert
    expect(windows).toEqual([
      { start: 0, end: 600 },
      { start: 720, end: 1440 },
    ]);
  });

  it("zaokrągla fromMinute do kwadransa i odrzuca za krótkie okna", () => {
    // Arrange
    const busy = [{ start: 600, end: 1440 }];

    // Act
    const tooShort = findFreeWindows(busy, { fromMinute: 551, minDuration: 60 });
    const rounded = findFreeWindows(busy, { fromMinute: 551 });

    // Assert
    expect(tooShort).toEqual([]);
    expect(rounded).toEqual([{ start: 555, end: 600 }]);
  });
});

describe("busyForDate", () => {
  it("przycina rezerwację do doby, koniec o północy = koniec doby", () => {
    // Arrange
    const rows = [
      { startTime: utc(DAY, "22:00"), endTime: utc("2026-10-29", "00:00") },
    ];

    // Act
    const sameDay = busyForDate(rows, DAY);
    const nextDay = busyForDate(rows, "2026-10-29");

    // Assert
    expect(sameDay).toEqual([{ start: 1320, end: 1440 }]);
    expect(nextDay).toEqual([]);
  });
});

describe("buildAssistantContext", () => {
  it("zawiera typ sali, wolne okna i własne rezerwacje, bez placeholderów", () => {
    // Arrange
    const db = createTestDb();
    book(db, "room-a", "10:00", "12:00");
    book(db, "room-b", "09:00", "10:00", "u2");

    // Act
    const ctx = buildAssistantContext(db, {
      userId: "u1",
      ui: { roomId: "room-a", date: DAY, start: "10:00", end: "11:00" },
      now: NOW,
    });
    const data = JSON.parse(ctx.text);

    // Assert
    const signatures = data.rooms.map((r: { signature: string }) => r.signature);
    expect(signatures).toEqual(["C101", "C102"]);
    const a = data.rooms.find((r: { signature: string }) => r.signature === "C101");
    expect(a.roomType).toBe("LECTURE");
    expect(a.freeWindows[DAY]).toEqual(["00:00-10:00", "12:00-23:59"]);
    expect(data.myReservations).toHaveLength(1);
    expect(data.myReservations[0].room).toBe("C101");
    expect(data.uiSelection.room).toBe("C101");
    expect(ctx.text).not.toContain("Olek");
    expect(listBookableRooms(db)).toHaveLength(2);
  });
});

describe("validateProposals", () => {
  const baseCtx = (db: ReturnType<typeof createTestDb>, userId = "u1") => ({
    rooms: listBookableRooms(db),
    actor: { userId, role: "LECTURER" as const },
    now: NOW,
  });
  const proposal = {
    kind: "create" as const,
    roomSignature: "C101",
    date: DAY,
    start: "14:00",
    end: "15:00",
    reason: "pasuje",
  };

  it("przepuszcza poprawną propozycję", () => {
    // Arrange
    const db = createTestDb();

    // Act
    const cards = validateProposals(db, [proposal], baseCtx(db));

    // Assert
    expect(cards).toHaveLength(1);
    expect(cards[0]).toMatchObject({
      kind: "create",
      roomId: "room-a",
      roomType: "Sala wykładowa",
    });
  });

  it("odrzuca kolizję, placeholder, nieistniejącą salę i przeszłość", () => {
    // Arrange
    const db = createTestDb();
    book(db, "room-a", "14:00", "15:00", "u2");

    // Act
    const cards = validateProposals(
      db,
      [
        proposal,
        { ...proposal, roomSignature: "C103" },
        { ...proposal, roomSignature: "ZZZ" },
        { ...proposal, roomSignature: "C102", date: "2026-10-01" },
      ],
      baseCtx(db),
    );

    // Assert
    expect(cards).toEqual([]);
  });

  it("zmiana: pomija własną rezerwację przy kolizji i podaje stary termin", () => {
    // Arrange
    const db = createTestDb();
    const created = book(db, "room-a", "14:00", "15:00");
    if (typeof created !== "object" || "length" in created) throw new Error();

    // Act
    const cards = validateProposals(
      db,
      [
        {
          ...proposal,
          kind: "modify",
          start: "14:30",
          end: "15:30",
          reservationId: created.id,
        },
      ],
      baseCtx(db),
    );

    // Assert
    expect(cards).toHaveLength(1);
    expect(cards[0]?.previous).toMatchObject({
      roomSignature: "C101",
      start: "14:00",
      end: "15:00",
    });
  });

  it("zmiana cudzej rezerwacji jest odrzucana (ADMIN może)", () => {
    // Arrange
    const db = createTestDb();
    const created = book(db, "room-a", "14:00", "15:00", "u2");
    if (typeof created !== "object" || "length" in created) throw new Error();
    const modify = {
      ...proposal,
      kind: "modify" as const,
      start: "16:00",
      end: "17:00",
      reservationId: created.id,
    };

    // Act
    const byOtherUser = validateProposals(db, [modify], baseCtx(db, "u1"));
    const byAdmin = validateProposals(db, [modify], {
      ...baseCtx(db, "admin"),
      actor: { userId: "admin", role: "ADMIN" },
    });

    // Assert
    expect(byOtherUser).toEqual([]);
    expect(byAdmin).toHaveLength(1);
  });

  it("zmiana bez reservationId jest odrzucana", () => {
    // Arrange
    const db = createTestDb();

    // Act
    const cards = validateProposals(
      db,
      [{ ...proposal, kind: "modify" }],
      baseCtx(db),
    );

    // Assert
    expect(cards).toEqual([]);
  });
});

describe("validateProposals - seria", () => {
  const ctxFor = (db: ReturnType<typeof createTestDb>, notes?: string[]) => ({
    rooms: listBookableRooms(db),
    actor: { userId: "u1", role: "LECTURER" as const },
    now: NOW,
    notes,
  });
  const series = {
    kind: "create_series" as const,
    roomSignature: "C101",
    date: "",
    start: "",
    end: "",
    reason: "seria",
    title: "Zajęcia",
    slots: [
      { date: "2026-10-28", start: "10:00", end: "11:00" },
      { date: "2026-10-29", start: "08:00", end: "12:00" },
      { date: "2026-10-30", start: "20:00", end: "23:59" },
    ],
  };

  it("przepuszcza serię z różnymi godzinami w każdym dniu", () => {
    // Arrange
    const db = createTestDb();

    // Act
    const cards = validateProposals(db, [series], ctxFor(db));

    // Assert
    expect(cards).toHaveLength(1);
    expect(cards[0]).toMatchObject({
      kind: "create_series",
      title: "Zajęcia",
      date: "2026-10-28",
    });
    expect(cards[0]?.slots).toHaveLength(3);
  });

  it("odrzuca całą serię, gdy jeden termin koliduje, i podaje powód", () => {
    // Arrange
    const db = createTestDb();
    book(db, "room-a", "08:30", "09:00", "u2");
    const dayTwo = createReservation(db, {
      userId: "u2",
      roomId: "room-a",
      startTime: utc("2026-10-29", "09:00"),
      endTime: utc("2026-10-29", "10:00"),
      title: "Cudza",
    });
    const notes: string[] = [];

    // Act
    const cards = validateProposals(db, [series], ctxFor(db, notes));

    // Assert
    expect(typeof dayTwo).toBe("object");
    expect(cards).toEqual([]);
    expect(notes[0]).toContain("2026-10-29");
  });

  it("odrzuca serię z nakładającymi się terminami lub bez slotów", () => {
    // Arrange
    const db = createTestDb();
    const overlapping = {
      ...series,
      slots: [
        { date: "2026-10-28", start: "10:00", end: "12:00" },
        { date: "2026-10-28", start: "11:00", end: "13:00" },
      ],
    };

    // Act
    const overlappingCards = validateProposals(db, [overlapping], ctxFor(db));
    const emptyCards = validateProposals(db, [{ ...series, slots: [] }], ctxFor(db));

    // Assert
    expect(overlappingCards).toEqual([]);
    expect(emptyCards).toEqual([]);
  });
});

describe("runAssistantQuery (zmockowany Gemini)", () => {
  const geminiReply = (payload: unknown): typeof fetch =>
    (async () =>
      new Response(
        JSON.stringify({
          candidates: [
            { content: { parts: [{ text: JSON.stringify(payload) }] } },
          ],
        }),
        { status: 200 },
      )) as typeof fetch;

  const input = {
    query: "Potrzebuję laboratorium jutro po południu",
    roomId: null,
    date: DAY,
    start: "10:00",
    end: "11:00",
  };

  it("zwraca tekst i zwalidowane karty, wysyła klucz i kontekst", async () => {
    // Arrange
    const db = createTestDb();
    let captured: { url: string; init: RequestInit } | undefined;
    const fetchImpl = (async (url: string, init: RequestInit) => {
      captured = { url, init };
      return geminiReply({
        text: "Proponuję C102.",
        intent: "recommend",
        proposals: [
          {
            kind: "create",
            roomSignature: "C102",
            date: DAY,
            start: "14:00",
            end: "16:00",
            reason: "Laboratorium wolne",
          },
          {
            kind: "create",
            roomSignature: "NIEMA",
            date: DAY,
            start: "14:00",
            end: "16:00",
            reason: "halucynacja",
          },
        ],
      })();
    }) as unknown as typeof fetch;

    // Act
    const result = await runAssistantQuery(
      db,
      { apiKey: "klucz-testowy", model: "gemini-test", fetchImpl, now: NOW },
      { userId: "u1", role: "LECTURER" },
      input,
    );

    // Assert
    expect(result.text).toBe("Proponuję C102.");
    expect(result.actionCards).toHaveLength(1);
    expect(result.actionCards[0]?.roomSignature).toBe("C102");
    expect(captured?.url).toContain("gemini-test:generateContent");
    expect(
      (captured?.init.headers as Record<string, string>)["x-goog-api-key"],
    ).toBe("klucz-testowy");
    const body = JSON.parse(captured?.init.body as string);
    expect(body.systemInstruction.parts[0].text).toContain("C102");
    expect(body.contents.at(-1).parts[0].text).toBe(input.query);
  });

  it("gdy żadna propozycja nie przechodzi walidacji, podmienia tekst", async () => {
    // Arrange
    const db = createTestDb();
    const fetchImpl = geminiReply({
      text: "Mam salę!",
      intent: "recommend",
      proposals: [
        {
          kind: "create",
          roomSignature: "C103",
          date: DAY,
          start: "14:00",
          end: "15:00",
          reason: "x",
        },
      ],
    });

    // Act
    const result = await runAssistantQuery(
      db,
      { apiKey: "k", model: "m", now: NOW, fetchImpl },
      { userId: "u1", role: "LECTURER" },
      input,
    );

    // Assert
    expect(result.actionCards).toEqual([]);
    expect(result.text).toContain("Nie znalazłem");
  });

  it("rzuca GeminiError przy błędzie HTTP i niepoprawnym JSON", async () => {
    // Arrange
    const db = createTestDb();
    const deps = { apiKey: "k", model: "m", now: NOW };
    const actor = { userId: "u1", role: "LECTURER" as const };
    const httpFailure = (async () =>
      new Response("nope", { status: 500 })) as typeof fetch;

    // Act
    const httpError = await runAssistantQuery(
      db,
      { ...deps, fetchImpl: httpFailure },
      actor,
      input,
    ).catch((error: Error) => error);
    const formatError = await runAssistantQuery(
      db,
      { ...deps, fetchImpl: geminiReply("to nie jest obiekt") },
      actor,
      input,
    ).catch((error: Error) => error);

    // Assert
    expect((httpError as Error).message).toContain("Model zwrócił błąd");
    expect((formatError as Error).message).toContain("niepoprawny format");
  });
});

describe("normalizeTime i findRoom", () => {
  it("normalizuje popularne zapisy godzin", () => {
    // Arrange
    const inputs = ["18", "8:00", "18.30", "24:00", "18:00", "wieczorem"];

    // Act
    const results = inputs.map(normalizeTime);

    // Assert
    expect(results).toEqual([
      "18:00",
      "08:00",
      "18:30",
      "23:59",
      "18:00",
      "wieczorem",
    ]);
  });

  it("dopasowuje salę niezależnie od zapisu, tylko gdy jednoznacznie", () => {
    // Arrange
    const rooms = listBookableRooms(createTestDb());
    const queries = ["C101", "c101", "c 101", "101c", "101C"];

    // Act
    const matches = queries.map((query) => findRoom(rooms, query));
    const missing = findRoom(rooms, "109c");

    // Assert
    for (const match of matches) {
      expect(match).toMatchObject({ room: { signature: "C101" } });
    }
    expect("error" in missing && missing.error).toContain("dostępne: C101, C102");
  });
});

describe("rozszerzone walidowanie propozycji", () => {
  const ctxFor = (db: ReturnType<typeof createTestDb>, notes: string[] = []) => ({
    rooms: listBookableRooms(db),
    actor: { userId: "u1", role: "LECTURER" as const },
    now: NOW,
    notes,
  });
  const base = {
    kind: "create" as const,
    roomSignature: "c101",
    date: DAY,
    start: "18",
    end: "20",
    reason: "pasuje",
  };

  it("poprawia zapis sali i godzin w karcie", () => {
    // Arrange
    const db = createTestDb();

    // Act
    const cards = validateProposals(db, [base], ctxFor(db));

    // Assert
    expect(cards[0]).toMatchObject({
      roomSignature: "C101",
      start: "18:00",
      end: "20:00",
    });
  });

  it("zmiana rezerwacji z niedokładną sygnaturą sali", () => {
    // Arrange
    const db = createTestDb();
    const created = book(db, "room-a", "08:15", "11:30");
    if (typeof created !== "object" || "length" in created) throw new Error();

    // Act
    const cards = validateProposals(
      db,
      [
        {
          ...base,
          kind: "modify",
          roomSignature: "101c",
          date: "2026-10-29",
          start: "08:15",
          end: "11:30",
          reservationId: created.id,
        },
      ],
      ctxFor(db),
    );

    // Assert
    expect(cards).toHaveLength(1);
    expect(cards[0]?.previous).toMatchObject({ date: DAY, start: "08:15" });
  });

  it("podaje powody odrzucenia każdej propozycji", () => {
    // Arrange
    const db = createTestDb();
    book(db, "room-a", "18:00", "20:00", "u2");
    const notes: string[] = [];

    // Act
    validateProposals(
      db,
      [base, { ...base, roomSignature: "109c" }, { ...base, kind: "modify" }],
      ctxFor(db, notes),
    );

    // Assert
    expect(notes).toHaveLength(3);
    expect(notes[0]).toContain("zajęta");
    expect(notes[1]).toContain("nie istnieje");
    expect(notes[2]).toContain("reservationId");
  });

  it("przepuszcza ciągły blok wielodniowy jako przylegające sloty", () => {
    // Arrange
    const db = createTestDb();
    const block = {
      ...base,
      kind: "create_series" as const,
      date: "",
      start: "",
      end: "",
      title: "Blok",
      slots: [
        { date: "2026-10-28", start: "18:00", end: "23:59" },
        { date: "2026-10-29", start: "00:00", end: "23:59" },
        { date: "2026-10-30", start: "00:00", end: "19:00" },
      ],
    };

    // Act
    const cards = validateProposals(db, [block], ctxFor(db));

    // Assert
    expect(cards).toHaveLength(1);
    expect(cards[0]?.slots).toHaveLength(3);
  });
});

describe("runAssistantQuery - pętla naprawcza", () => {
  const reply = (payload: unknown) =>
    new Response(
      JSON.stringify({
        candidates: [{ content: { parts: [{ text: JSON.stringify(payload) }] } }],
      }),
      { status: 200 },
    );
  const proposal = (roomSignature: string) => ({
    kind: "create",
    roomSignature,
    date: DAY,
    start: "18:00",
    end: "20:00",
    reason: "wolna",
  });
  const input = {
    query: "zarezerwuj losową salę na jutro 18-20",
    roomId: null,
    date: DAY,
    start: "10:00",
    end: "11:00",
  };

  it("odsyła modelowi błędy i przyjmuje poprawioną propozycję", async () => {
    // Arrange
    const db = createTestDb();
    const bodies: { contents: { role: string; parts: { text: string }[] }[] }[] = [];
    const replies = [
      { text: "Proponuję", intent: "recommend", proposals: [proposal("losowa")] },
      { text: "Poprawiono", intent: "recommend", proposals: [proposal("C102")] },
    ];
    const fetchImpl = (async (_url: string, init: RequestInit) => {
      bodies.push(JSON.parse(init.body as string));
      return reply(replies[bodies.length - 1]);
    }) as unknown as typeof fetch;

    // Act
    const result = await runAssistantQuery(
      db,
      { apiKey: "k", model: "m", fetchImpl, now: NOW },
      { userId: "u1", role: "LECTURER" },
      input,
    );

    // Assert
    expect(bodies).toHaveLength(2);
    const repairTurn = bodies[1]?.contents.at(-1);
    expect(repairTurn?.role).toBe("user");
    expect(repairTurn?.parts[0]?.text).toContain("nie istnieje");
    expect(result.text).toBe("Poprawiono");
    expect(result.actionCards[0]?.roomSignature).toBe("C102");
  });

  it("po wyczerpaniu prób zwraca konkretną przyczynę", async () => {
    // Arrange
    const db = createTestDb();
    let calls = 0;
    const fetchImpl = (async () => {
      calls++;
      return reply({ text: "x", intent: "recommend", proposals: [proposal("109c")] });
    }) as unknown as typeof fetch;

    // Act
    const result = await runAssistantQuery(
      db,
      { apiKey: "k", model: "m", fetchImpl, now: NOW },
      { userId: "u1", role: "LECTURER" },
      input,
    );

    // Assert
    expect(calls).toBe(3);
    expect(result.actionCards).toEqual([]);
    expect(result.text).toContain("nie istnieje");
  });
});

describe("runAssistantQuery - student (tylko odczyt)", () => {
  it("czyści propozycje i dopisuje tryb tylko do odczytu do promptu", async () => {
    // Arrange
    const db = createTestDb();
    const bodies: { systemInstruction: { parts: { text: string }[] } }[] = [];
    const fetchImpl = (async (_url: string, init: RequestInit) => {
      bodies.push(JSON.parse(init.body as string));
      return new Response(
        JSON.stringify({
          candidates: [
            {
              content: {
                parts: [
                  {
                    text: JSON.stringify({
                      text: "Wolna jest C102",
                      intent: "recommend",
                      proposals: [
                        {
                          kind: "create",
                          roomSignature: "C102",
                          date: DAY,
                          start: "18:00",
                          end: "20:00",
                          reason: "wolna",
                          slots: [],
                        },
                      ],
                    }),
                  },
                ],
              },
            },
          ],
        }),
        { status: 200 },
      );
    }) as unknown as typeof fetch;

    // Act
    const result = await runAssistantQuery(
      db,
      { apiKey: "k", model: "m", fetchImpl, now: NOW },
      { userId: "s1", role: "STUDENT" },
      { query: "co jest wolne jutro?", roomId: null, date: DAY, start: "10:00", end: "11:00" },
    );

    // Assert
    expect(bodies).toHaveLength(1);
    expect(bodies[0]?.systemInstruction.parts[0]?.text).toContain("TRYB TYLKO DO ODCZYTU");
    expect(result.actionCards).toEqual([]);
    expect(result.text).toBe("Wolna jest C102");
  });
});

describe("zmiana rezerwacji z pominiętymi polami", () => {
  const ctxFor = (db: ReturnType<typeof createTestDb>, notes: string[] = []) => ({
    rooms: listBookableRooms(db),
    actor: { userId: "u1", role: "LECTURER" as const },
    now: NOW,
    notes,
  });
  const modify = (reservationId: string, extra = {}) => ({
    kind: "modify" as const,
    roomSignature: "C101",
    date: "",
    start: "",
    end: "",
    reason: "przeniesienie",
    reservationId,
    ...extra,
  });

  it("uzupełnia godziny ze starej rezerwacji przy 'tej samej godzinie'", () => {
    // Arrange
    const db = createTestDb();
    const created = book(db, "room-a", "08:15", "11:30");
    if (typeof created !== "object" || "length" in created) throw new Error();

    // Act
    const cards = validateProposals(
      db,
      [modify(created.id, { date: "2026-10-29" })],
      ctxFor(db),
    );

    // Assert
    expect(cards).toHaveLength(1);
    expect(cards[0]).toMatchObject({
      date: "2026-10-29",
      start: "08:15",
      end: "11:30",
    });
  });

  it("odrzuca zmianę, która nie zmienia terminu, z konkretnym powodem", () => {
    // Arrange
    const db = createTestDb();
    const created = book(db, "room-a", "08:15", "11:30");
    if (typeof created !== "object" || "length" in created) throw new Error();
    const notes: string[] = [];

    // Act
    const cards = validateProposals(db, [modify(created.id)], ctxFor(db, notes));

    // Assert
    expect(cards).toEqual([]);
    expect(notes[0]).toContain("taki sam jak obecny");
  });
});
