import { redirect } from "@tanstack/react-router";
import { initializeAuth } from "./initializeAuth";
import { useAuthStore } from "../stores/useAuthStore";

const LOGIN_PATH = "/auth";
const PUBLIC_PATHS: readonly string[] = [LOGIN_PATH];

function isPublicPath(pathname: string): boolean {
  return PUBLIC_PATHS.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`),
  );
}

export async function guardRoute(pathname: string): Promise<void> {
  await initializeAuth();

  const isAuthenticated = useAuthStore.getState().accessToken !== null;

  if (!isAuthenticated && !isPublicPath(pathname)) {
    throw redirect({ to: "/auth", replace: true });
  }

  if (isAuthenticated && pathname === LOGIN_PATH) {
    throw redirect({ to: "/", replace: true });
  }
}
