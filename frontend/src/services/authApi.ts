import { api } from "../lib/api";
import { useAuthStore } from "../stores/useAuthStore";
import { authSessionResponseSchema } from "../types/auth";
import type { AuthUser, LoginInput, RegisterInput } from "../types/auth";

function storeSession(data: unknown): AuthUser {
  const parsed = authSessionResponseSchema.parse(data);
  const { setAccessToken, setUser } = useAuthStore.getState();

  setAccessToken(parsed.data.accessToken);
  setUser(parsed.data.user);

  return parsed.data.user;
}

export async function login(input: LoginInput): Promise<AuthUser> {
  const response = await api.post<unknown>("/auth/login", input);
  return storeSession(response.data);
}

export async function register(input: RegisterInput): Promise<AuthUser> {
  const response = await api.post<unknown>("/auth/register", input);
  return storeSession(response.data);
}

export async function logout(): Promise<void> {
  try {
    await api.post<unknown>("/auth/logout");
  } finally {
    useAuthStore.getState().clearAuth();
  }
}
