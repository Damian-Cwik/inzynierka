import { describe, expect, it } from "vitest";
import { validatePasswordForm } from "@/lib/passwordForm";

const valid = {
  currentPassword: "stare-haslo1",
  newPassword: "nowe-haslo2",
  confirmPassword: "nowe-haslo2",
};

describe("validatePasswordForm", () => {
  it("zwraca null dla poprawnych danych", () => {
    // Arrange
    const values = valid;

    // Act
    const result = validatePasswordForm(values);

    // Assert
    expect(result).toBeNull();
  });

  it("wymaga obecnego hasła", () => {
    // Arrange
    const values = { ...valid, currentPassword: "" };

    // Act
    const result = validatePasswordForm(values);

    // Assert
    expect(result).toBe("Podaj obecne hasło");
  });

  it("odrzuca zbyt krótkie nowe hasło", () => {
    // Arrange
    const values = {
      ...valid,
      newPassword: "krotkie",
      confirmPassword: "krotkie",
    };

    // Act
    const result = validatePasswordForm(values);

    // Assert
    expect(result).toBe("Hasło musi mieć minimum 8 znaków");
  });

  it("odrzuca nowe hasło takie samo jak obecne", () => {
    // Arrange
    const values = {
      currentPassword: "to-samo-haslo",
      newPassword: "to-samo-haslo",
      confirmPassword: "to-samo-haslo",
    };

    // Act
    const result = validatePasswordForm(values);

    // Assert
    expect(result).toBe("Nowe hasło musi różnić się od obecnego");
  });

  it("odrzuca niezgodne powtórzenie hasła", () => {
    // Arrange
    const values = { ...valid, confirmPassword: "inne-haslo3" };

    // Act
    const result = validatePasswordForm(values);

    // Assert
    expect(result).toBe("Hasła nie są takie same");
  });
});
