import { hash } from "@node-rs/argon2";
import { sign, verify } from "hono/jwt";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { AppDatabase } from "../../db/index.js";
import { createTestDb } from "../../test/testDb.js";

const ACCESS = "a".repeat(40);
const REFRESH = "r".repeat(40);

const holder = vi.hoisted(() => ({ db: undefined as unknown }));

vi.mock("../../db/index.js", () => ({
  get db() {
    return holder.db;
  },
}));

vi.mock("../../lib/env.js", () => ({
  env: {
    JWT_ACCESS_SECRET: "a".repeat(40),
    JWT_REFRESH_SECRET: "r".repeat(40),
  },
}));

import { logInUser, refreshSession, registerNewUser } from "./auth.service.js";

let db: AppDatabase;

beforeEach(async () => {
  db = createTestDb();
  holder.db = db;
  await db.$client
    .prepare("UPDATE users SET password = ? WHERE id = 'u1'")
    .run(await hash("tajneHaslo1", { algorithm: 2 }));
});

describe("registerNewUser", () => {
  it("tworzy konto STUDENT i zwraca sesję z tokenami", async () => {
    // Arrange
    const input = {
      name: "Nowy",
      email: "nowy@test.pl",
      password: "haslo1234",
    };

    // Act
    const session = await registerNewUser(input);

    // Assert
    expect(session?.user).toMatchObject({ email: "nowy@test.pl", role: "STUDENT" });
    expect(session?.accessToken).toEqual(expect.any(String));
    expect(session?.refreshToken).toEqual(expect.any(String));
  });

  it("zwraca null dla zajętego adresu e-mail", async () => {
    // Arrange
    const input = {
      name: "Dup",
      email: "ala@test.pl",
      password: "haslo1234",
    };

    // Act
    const session = await registerNewUser(input);

    // Assert
    expect(session).toBeNull();
  });
});

describe("logInUser", () => {
  it("zwraca sesję dla poprawnych danych, bez hasła w odpowiedzi", async () => {
    // Arrange
    const credentials = { email: "ala@test.pl", password: "tajneHaslo1" };

    // Act
    const session = await logInUser(credentials);

    // Assert
    expect(session?.user).toMatchObject({ id: "u1", role: "LECTURER" });
    expect(session?.user).not.toHaveProperty("password");
  });

  it("zwraca null dla złego hasła i dla nieznanego e-maila", async () => {
    // Arrange
    const wrongPassword = { email: "ala@test.pl", password: "zleHaslo123" };
    const unknownEmail = { email: "brak@test.pl", password: "tajneHaslo1" };

    // Act
    const wrongPasswordResult = await logInUser(wrongPassword);
    const unknownEmailResult = await logInUser(unknownEmail);

    // Assert
    expect(wrongPasswordResult).toBeNull();
    expect(unknownEmailResult).toBeNull();
  });

  it("access token zawiera id i rolę, a refresh token tylko id", async () => {
    // Arrange
    const credentials = { email: "ala@test.pl", password: "tajneHaslo1" };

    // Act
    const session = await logInUser(credentials);
    const access = await verify(session!.accessToken, ACCESS, "HS256");
    const refresh = await verify(session!.refreshToken, REFRESH, "HS256");

    // Assert
    expect(access).toMatchObject({ sub: "u1", role: "LECTURER" });
    expect(refresh.sub).toBe("u1");
    expect(refresh).not.toHaveProperty("role");
    expect((access.exp as number) - (access.iat as number)).toBe(15 * 60);
    expect((refresh.exp as number) - (refresh.iat as number)).toBe(7 * 24 * 3600);
  });

  it("tokeny są podpisane osobnymi sekretami", async () => {
    // Arrange
    const credentials = { email: "ala@test.pl", password: "tajneHaslo1" };
    const session = await logInUser(credentials);

    // Act
    const accessWithRefreshSecret = verify(session!.accessToken, REFRESH, "HS256");
    const refreshWithAccessSecret = verify(session!.refreshToken, ACCESS, "HS256");

    // Assert
    await expect(accessWithRefreshSecret).rejects.toThrow();
    await expect(refreshWithAccessSecret).rejects.toThrow();
  });
});

describe("refreshSession", () => {
  const refreshFor = (sub: string, secret = REFRESH, ttl = 600) => {
    const now = Math.floor(Date.now() / 1000);
    return sign({ sub, iat: now, exp: now + ttl }, secret, "HS256");
  };

  it("wystawia nową sesję dla poprawnego refresh tokenu", async () => {
    // Arrange
    const token = await refreshFor("u1");

    // Act
    const session = await refreshSession(token);

    // Assert
    expect(session?.user.id).toBe("u1");
  });

  it("odrzuca token podpisany sekretem access", async () => {
    // Arrange
    const token = await refreshFor("u1", ACCESS);

    // Act
    const session = await refreshSession(token);

    // Assert
    expect(session).toBeNull();
  });

  it("odrzuca token wygasły", async () => {
    // Arrange
    const token = await refreshFor("u1", REFRESH, -10);

    // Act
    const session = await refreshSession(token);

    // Assert
    expect(session).toBeNull();
  });

  it("odrzuca token śmieciowy", async () => {
    // Arrange
    const token = "to-nie-jest-jwt";

    // Act
    const session = await refreshSession(token);

    // Assert
    expect(session).toBeNull();
  });

  it("odrzuca token użytkownika, który już nie istnieje", async () => {
    // Arrange
    const token = await refreshFor("usuniety");

    // Act
    const session = await refreshSession(token);

    // Assert
    expect(session).toBeNull();
  });
});
