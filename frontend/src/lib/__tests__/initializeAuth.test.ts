import { beforeEach, describe, expect, it, vi } from "vitest";

const refreshAccessToken = vi.hoisted(() => vi.fn());
vi.mock("../api", () => ({ refreshAccessToken }));

let useAuthStore: typeof import("../../stores/useAuthStore").useAuthStore;

beforeEach(async () => {
  vi.resetModules();
  refreshAccessToken.mockReset();
  ({ useAuthStore } = await import("../../stores/useAuthStore"));
  useAuthStore.setState({ accessToken: "stary", user: null, isInitializing: true });
});

const load = async () => (await import("../initializeAuth")).initializeAuth;

describe("initializeAuth", () => {
  it("po udanym odświeżeniu kończy inicjalizację i zachowuje sesję", async () => {
    // Arrange
    refreshAccessToken.mockResolvedValue(undefined);
    const initializeAuth = await load();

    // Act
    await initializeAuth();

    // Assert
    expect(useAuthStore.getState().isInitializing).toBe(false);
    expect(useAuthStore.getState().accessToken).toBe("stary");
  });

  it("po nieudanym odświeżeniu czyści sesję i kończy inicjalizację", async () => {
    // Arrange
    refreshAccessToken.mockRejectedValue(new Error("401"));
    const initializeAuth = await load();

    // Act
    await initializeAuth();

    // Assert
    expect(useAuthStore.getState().accessToken).toBeNull();
    expect(useAuthStore.getState().isInitializing).toBe(false);
  });

  it("wielokrotne wywołania współdzielą jedno odświeżenie", async () => {
    // Arrange
    refreshAccessToken.mockResolvedValue(undefined);
    const initializeAuth = await load();

    // Act
    await Promise.all([initializeAuth(), initializeAuth()]);
    await initializeAuth();

    // Assert
    expect(refreshAccessToken).toHaveBeenCalledTimes(1);
  });
});
