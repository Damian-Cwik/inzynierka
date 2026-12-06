import { describe, expect, it } from "vitest";
import { AxiosError } from "axios";
import type { AxiosResponse } from "axios";
import { getApiErrorMessage } from "@/lib/apiErrors";

const axiosError = (status: number, data: unknown): AxiosError =>
  new AxiosError("fail", undefined, undefined, undefined, {
    status,
    data,
  } as AxiosResponse);

describe("getApiErrorMessage", () => {
  it("zwraca komunikat serwera z AxiosError", () => {
    // Arrange
    const error = axiosError(409, {
      success: false,
      error: "Ten termin jest już zajęty",
    });

    // Act
    const message = getApiErrorMessage(error);

    // Assert
    expect(message).toBe("Ten termin jest już zajęty");
  });

  it("zwraca message zwykłego Error (już opakowany przez serwis)", () => {
    // Arrange
    const error = new Error("Ten termin jest już zajęty");

    // Act
    const message = getApiErrorMessage(error);

    // Assert
    expect(message).toBe("Ten termin jest już zajęty");
  });

  it("dla błędu walidacji 400 w nieznanym formacie zwraca ogólne 'Niepoprawne dane'", () => {
    // Arrange
    const error = axiosError(400, { issues: [] });

    // Act
    const message = getApiErrorMessage(error);

    // Assert
    expect(message).toBe("Niepoprawne dane");
  });

  it("dla nieznanej wartości zwraca komunikat domyślny", () => {
    // Arrange
    const error = "x";

    // Act
    const message = getApiErrorMessage(error);

    // Assert
    expect(message).toBe("Coś poszło nie tak");
  });
});
