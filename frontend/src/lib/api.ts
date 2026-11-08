import axios from "axios";
import type { InternalAxiosRequestConfig } from "axios";
import { useAuthStore } from "../stores/useAuthStore";
import { authSessionResponseSchema } from "../types/auth";

export const API_URL: string =
  import.meta.env.VITE_API_URL ?? "http://localhost:3000/api";
const LOGIN_PATH = "/auth";

interface RetriableRequestConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

export const api = axios.create({
  baseURL: API_URL,
  withCredentials: true,
});

const refreshClient = axios.create({
  baseURL: API_URL,
  withCredentials: true,
});

const NO_REFRESH_PATHS = ["/auth/login", "/auth/register", "/auth/refresh"];

function isNoRefreshPath(url: string | undefined): boolean {
  if (!url) {
    return false;
  }
  return NO_REFRESH_PATHS.some((path) => url.includes(path));
}

async function requestNewSession(): Promise<string> {
  const response = await refreshClient.post<unknown>("/auth/refresh");
  const parsed = authSessionResponseSchema.parse(response.data);

  const { setAccessToken, setUser } = useAuthStore.getState();
  setAccessToken(parsed.data.accessToken);
  setUser(parsed.data.user);

  return parsed.data.accessToken;
}

let refreshPromise: Promise<string> | null = null;

export function refreshAccessToken(): Promise<string> {
  if (refreshPromise === null) {
    refreshPromise = requestNewSession().finally(() => {
      refreshPromise = null;
    });
  }
  return refreshPromise;
}

function redirectToLogin(): void {
  if (window.location.pathname !== LOGIN_PATH) {
    window.location.assign(LOGIN_PATH);
  }
}

api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().accessToken;
  if (token) {
    config.headers.set("Authorization", `Bearer ${token}`);
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error: unknown) => {
    if (
      !axios.isAxiosError(error) ||
      error.response?.status !== 401 ||
      !error.config
    ) {
      return Promise.reject(error);
    }

    const original = error.config as RetriableRequestConfig;

    if (original._retry || isNoRefreshPath(original.url)) {
      return Promise.reject(error);
    }

    original._retry = true;

    try {
      const newToken = await refreshAccessToken();
      original.headers.set("Authorization", `Bearer ${newToken}`);
      return await api(original);
    } catch (refreshError: unknown) {
      useAuthStore.getState().clearAuth();
      redirectToLogin();
      return Promise.reject(refreshError);
    }
  },
);
