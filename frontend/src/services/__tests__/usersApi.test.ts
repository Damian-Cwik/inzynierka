import { beforeEach, describe, expect, it, vi } from "vitest";

const patch = vi.hoisted(() => vi.fn());
vi.mock("@/lib/api", () => ({ api: { patch } }));

import { changeMyPassword } from "../usersApi";

beforeEach(() => {
  patch.mockReset();
});

describe("changeMyPassword", () => {
  it("wysyła obecne i nowe hasło na /users/me/password", async () => {
    // Arrange
    patch.mockResolvedValue({ data: { success: true, data: null } });
    const input = {
      currentPassword: "stare-haslo1",
      newPassword: "nowe-haslo2",
    };

    // Act
    await changeMyPassword(input);

    // Assert
    expect(patch).toHaveBeenCalledWith("/users/me/password", input);
  });

  it("nie wysyła żądania dla niepoprawnych danych", async () => {
    // Arrange
    const input = { currentPassword: "stare-haslo1", newPassword: "krotkie" };

    // Act
    const result = changeMyPassword(input);

    // Assert
    await expect(result).rejects.toThrow();
    expect(patch).not.toHaveBeenCalled();
  });

  it("przekazuje błąd żądania dalej", async () => {
    // Arrange
    patch.mockRejectedValue(new Error("Obecne hasło jest niepoprawne"));
    const input = { currentPassword: "zle", newPassword: "nowe-haslo2" };

    // Act
    const result = changeMyPassword(input);

    // Assert
    await expect(result).rejects.toThrow("Obecne hasło jest niepoprawne");
  });
});
