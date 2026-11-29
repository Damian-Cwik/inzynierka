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
    expect(
      getApiErrorMessage(
        axiosError(409, { success: false, error: "Ten termin jest już zajęty" }),
      ),
    ).toBe("Ten termin jest już zajęty");
  });

  it("zwraca message zwykłego Error (już opakowany przez serwis)", () => {
    expect(getApiErrorMessage(new Error("Ten termin jest już zajęty"))).toBe(
      "Ten termin jest już zajęty",
    );
  });

  it("dla błędu walidacji 400 w nieznanym formacie zwraca ogólne 'Niepoprawne dane'", () => {
    expect(getApiErrorMessage(axiosError(400, { issues: [] }))).toBe(
      "Niepoprawne dane",
    );
  });

  it("dla nieznanej wartości zwraca komunikat domyślny", () => {
    expect(getApiErrorMessage("x")).toBe("Coś poszło nie tak");
  });
});
