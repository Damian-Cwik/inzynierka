import { verify } from "@node-rs/argon2";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { AppDatabase } from "../../db/index.js";
import { createTestDb } from "../../test/testDb.js";

const holder = vi.hoisted(() => ({ db: undefined as unknown }));

vi.mock("../../db/index.js", () => ({
  get db() {
    return holder.db;
  },
}));

import { userPasswordChangeSchema } from "./users.schema.js";
import {
  changeOwnPassword,
  createUser,
  deleteUser,
  getUserById,
  listUsers,
  updateUser,
} from "./users.service.js";

beforeEach(() => {
  holder.db = createTestDb() as AppDatabase;
});

const query = { limit: 50, offset: 0 };

describe("createUser", () => {
  it("tworzy użytkownika z haszem Argon2id zamiast jawnego hasła", async () => {
    // Arrange
    const input = {
      name: "Nowy",
      email: "nowy@test.pl",
      password: "haslo1234",
      role: "STUDENT" as const,
    };
    const db = holder.db as AppDatabase;

    // Act
    const user = await createUser(input);
    const [row] = await db.query.users.findMany({
      where: { email: "nowy@test.pl" },
    });

    // Assert
    expect(user).toMatchObject({ email: "nowy@test.pl", role: "STUDENT" });
    expect(user).not.toHaveProperty("password");
    expect(row?.password).not.toBe("haslo1234");
    expect(row?.password.startsWith("$argon2id$")).toBe(true);
    expect(await verify(row!.password, "haslo1234")).toBe(true);
  });

  it("zwraca null dla zajętego adresu e-mail", async () => {
    // Arrange
    const input = {
      name: "Duplikat",
      email: "ala@test.pl",
      password: "haslo1234",
      role: "STUDENT" as const,
    };

    // Act
    const result = await createUser(input);

    // Assert
    expect(result).toBeNull();
  });
});

describe("getUserById", () => {
  it("zwraca użytkownika z nazwą roli", async () => {
    // Arrange
    const id = "u1";

    // Act
    const user = await getUserById(id);

    // Assert
    expect(user).toMatchObject({ id: "u1", role: "LECTURER" });
  });

  it("zwraca null dla nieistniejącego id", async () => {
    // Arrange
    const id = "brak";

    // Act
    const user = await getUserById(id);

    // Assert
    expect(user).toBeNull();
  });
});

describe("listUsers", () => {
  it("zwraca wszystkich użytkowników z liczbą rezerwacji", async () => {
    // Arrange
    // Act
    const result = await listUsers(query);

    // Assert
    expect(result.total).toBe(4);
    expect(result.users).toHaveLength(4);
    expect(result.users[0]?.reservationsCount).toBe(0);
  });

  it("filtruje po roli", async () => {
    // Arrange
    const params = { ...query, role: "LECTURER" as const };

    // Act
    const result = await listUsers(params);

    // Assert
    expect(result.total).toBe(2);
    expect(result.users.every((u) => u.role === "LECTURER")).toBe(true);
  });

  it("wyszukuje po nazwie lub e-mailu", async () => {
    // Arrange
    const byName = { ...query, q: "olek" };
    const byEmail = { ...query, q: "admin@" };

    // Act
    const nameResult = await listUsers(byName);
    const emailResult = await listUsers(byEmail);

    // Assert
    expect(nameResult.users.map((u) => u.id)).toEqual(["u2"]);
    expect(emailResult.users.map((u) => u.id)).toEqual(["admin"]);
  });

  it("traktuje znaki % i _ w zapytaniu dosłownie", async () => {
    // Arrange
    const percent = { ...query, q: "%" };
    const underscore = { ...query, q: "_" };

    // Act
    const percentResult = await listUsers(percent);
    const underscoreResult = await listUsers(underscore);

    // Assert
    expect(percentResult.total).toBe(0);
    expect(underscoreResult.total).toBe(0);
  });

  it("stosuje limit i offset, total pozostaje pełny", async () => {
    // Arrange
    const params = { limit: 2, offset: 3 };

    // Act
    const result = await listUsers(params);

    // Assert
    expect(result.users).toHaveLength(1);
    expect(result.total).toBe(4);
  });
});

describe("updateUser", () => {
  it("zmienia nazwę i rolę", async () => {
    // Arrange
    const input = { name: "Nowa", role: "LECTURER" as const };

    // Act
    const result = await updateUser("s1", input);

    // Assert
    expect(result).toMatchObject({ name: "Nowa", role: "LECTURER" });
  });

  it("haszuje nowe hasło", async () => {
    // Arrange
    const db = holder.db as AppDatabase;

    // Act
    await updateUser("s1", { password: "noweHaslo123" });
    const [row] = await db.query.users.findMany({ where: { id: "s1" } });

    // Assert
    expect(await verify(row!.password, "noweHaslo123")).toBe(true);
  });

  it("zwraca EMAIL_TAKEN, gdy adres należy do kogoś innego", async () => {
    // Arrange
    const input = { email: "ala@test.pl" };

    // Act
    const result = await updateUser("s1", input);

    // Assert
    expect(result).toBe("EMAIL_TAKEN");
  });

  it("pozwala zachować własny adres e-mail", async () => {
    // Arrange
    const input = { email: "stasia@test.pl" };

    // Act
    const result = await updateUser("s1", input);

    // Assert
    expect(result).toMatchObject({ email: "stasia@test.pl" });
  });

  it("nie pozwala odebrać roli ostatniemu adminowi", async () => {
    // Arrange
    const input = { role: "STUDENT" as const };

    // Act
    const result = await updateUser("admin", input);

    // Assert
    expect(result).toBe("LAST_ADMIN");
  });

  it("zwraca NOT_FOUND dla nieistniejącego użytkownika", async () => {
    // Arrange
    const input = { name: "X" };

    // Act
    const result = await updateUser("brak", input);

    // Assert
    expect(result).toBe("NOT_FOUND");
  });
});

describe("deleteUser", () => {
  it("usuwa istniejącego użytkownika", async () => {
    // Arrange
    const id = "s1";

    // Act
    const result = await deleteUser(id);
    const user = await getUserById(id);

    // Assert
    expect(result).toBe(true);
    expect(user).toBeNull();
  });

  it("zwraca false dla nieistniejącego", async () => {
    // Arrange
    const id = "brak";

    // Act
    const result = await deleteUser(id);

    // Assert
    expect(result).toBe(false);
  });

  it("nie usuwa ostatniego admina", async () => {
    // Arrange
    const id = "admin";

    // Act
    const result = await deleteUser(id);
    const user = await getUserById(id);

    // Assert
    expect(result).toBe("LAST_ADMIN");
    expect(user).not.toBeNull();
  });
});

describe("changeOwnPassword", () => {
  const setup = async () => {
    const user = await createUser({
      name: "Haslo",
      email: "haslo@test.pl",
      password: "stare-haslo1",
      role: "STUDENT",
    });
    return user.id;
  };

  const storedHash = async (id: string) => {
    const db = holder.db as AppDatabase;
    const row = await db.query.users.findFirst({ where: { id } });
    return row!.password;
  };

  it("zmienia hasło po podaniu poprawnego obecnego", async () => {
    // Arrange
    const id = await setup();

    // Act
    const result = await changeOwnPassword(id, "stare-haslo1", "nowe-haslo2");
    const hash = await storedHash(id);

    // Assert
    expect(result).toBe("OK");
    expect(await verify(hash, "nowe-haslo2")).toBe(true);
    expect(await verify(hash, "stare-haslo1")).toBe(false);
  });

  it("odrzuca błędne obecne hasło i go nie zmienia", async () => {
    // Arrange
    const id = await setup();

    // Act
    const result = await changeOwnPassword(id, "zle-haslo", "nowe-haslo2");
    const hash = await storedHash(id);

    // Assert
    expect(result).toBe("WRONG_PASSWORD");
    expect(await verify(hash, "stare-haslo1")).toBe(true);
  });

  it("zwraca NOT_FOUND dla nieistniejącego użytkownika", async () => {
    // Arrange
    const id = "brak";

    // Act
    const result = await changeOwnPassword(id, "a", "nowe-haslo2");

    // Assert
    expect(result).toBe("NOT_FOUND");
  });
});

describe("userPasswordChangeSchema", () => {
  it("akceptuje poprawne dane", () => {
    // Arrange
    const input = { currentPassword: "stare", newPassword: "nowe-haslo2" };

    // Act
    const result = userPasswordChangeSchema.safeParse(input);

    // Assert
    expect(result.success).toBe(true);
  });

  it("odrzuca zbyt krótkie, takie samo i nadmiarowe pola", () => {
    // Arrange
    const tooShort = { currentPassword: "stare", newPassword: "krotkie" };
    const same = {
      currentPassword: "to-samo-haslo",
      newPassword: "to-samo-haslo",
    };
    const extra = {
      currentPassword: "a",
      newPassword: "nowe-haslo2",
      role: "ADMIN",
    };

    // Act
    const results = [tooShort, same, extra].map(
      (input) => userPasswordChangeSchema.safeParse(input).success,
    );

    // Assert
    expect(results).toEqual([false, false, false]);
  });
});
