import { beforeEach, describe, expect, it } from "vitest";
import { useAuthStore } from "../useAuthStore";

const user = {
  id: "u1",
  name: "Ala",
  email: "ala@test.pl",
  role: "LECTURER",
  createdAt: "2026-01-01T00:00:00.000Z",
} as never;

beforeEach(() => {
  useAuthStore.setState({ accessToken: null, user: null, isInitializing: true });
});

describe("useAuthStore", () => {
  it("startuje bez sesji i w stanie inicjalizacji", () => {
    // Act
    const state = useAuthStore.getState();

    // Assert
    expect(state.accessToken).toBeNull();
    expect(state.user).toBeNull();
    expect(state.isInitializing).toBe(true);
  });

  it("zapisuje token i użytkownika", () => {
    // Arrange
    const { setAccessToken, setUser } = useAuthStore.getState();

    // Act
    setAccessToken("tok");
    setUser(user);

    // Assert
    expect(useAuthStore.getState().accessToken).toBe("tok");
    expect(useAuthStore.getState().user).toBe(user);
  });

  it("clearAuth czyści sesję, ale nie zmienia flagi inicjalizacji", () => {
    // Arrange
    const { setAccessToken, setUser, setInitializing, clearAuth } =
      useAuthStore.getState();
    setAccessToken("tok");
    setUser(user);
    setInitializing(false);

    // Act
    clearAuth();

    // Assert
    const state = useAuthStore.getState();
    expect(state.accessToken).toBeNull();
    expect(state.user).toBeNull();
    expect(state.isInitializing).toBe(false);
  });
});
