import { beforeEach, describe, expect, it, vi } from "vitest";
import { useAuthStore } from "../../stores/useAuthStore";

vi.mock("../initializeAuth", () => ({
  initializeAuth: vi.fn().mockResolvedValue(undefined),
}));

import { guardRoute } from "../authGuard";

const redirectTarget = async (pathname: string) => {
  try {
    await guardRoute(pathname);
    return null;
  } catch (error) {
    return (error as { options?: { to?: string } }).options?.to ?? "unknown";
  }
};

beforeEach(() => {
  useAuthStore.setState({ accessToken: null, user: null });
});

describe("guardRoute", () => {
  it("niezalogowanego z chronionej trasy przekierowuje na /auth", async () => {
    // Arrange
    const paths = ["/", "/admin/users"];

    // Act
    const targets = await Promise.all(paths.map(redirectTarget));

    // Assert
    expect(targets).toEqual(["/auth", "/auth"]);
  });

  it("niezalogowanemu pozwala wejść na /auth", async () => {
    // Arrange
    const path = "/auth";

    // Act
    const target = await redirectTarget(path);

    // Assert
    expect(target).toBeNull();
  });

  it("zalogowanego z /auth przekierowuje na pulpit", async () => {
    // Arrange
    useAuthStore.setState({ accessToken: "tok" });

    // Act
    const target = await redirectTarget("/auth");

    // Assert
    expect(target).toBe("/");
  });

  it("zalogowanemu pozwala wejść na chronioną trasę", async () => {
    // Arrange
    useAuthStore.setState({ accessToken: "tok" });

    // Act
    const target = await redirectTarget("/");

    // Assert
    expect(target).toBeNull();
  });
});
