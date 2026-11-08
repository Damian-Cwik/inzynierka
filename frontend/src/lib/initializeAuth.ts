import { refreshAccessToken } from "./api";
import { useAuthStore } from "../stores/useAuthStore";

let initializationPromise: Promise<void> | null = null;

export function initializeAuth(): Promise<void> {
  if (initializationPromise === null) {
    initializationPromise = (async (): Promise<void> => {
      const { setInitializing, clearAuth } = useAuthStore.getState();

      setInitializing(true);

      try {
        await refreshAccessToken();
      } catch {
        clearAuth();
      } finally {
        setInitializing(false);
      }
    })();
  }

  return initializationPromise;
}
