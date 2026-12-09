import { useNavigate } from "@tanstack/react-router";
import { logout } from "@/services/authApi";

export function useLogout(): () => Promise<void> {
  const navigate = useNavigate();

  return async () => {
    try {
      await logout();
    } catch {
      // clearAuth() wykonuje się w finally w authApi, więc kontynuujemy przekierowanie
    }
    await navigate({ to: "/auth", replace: true });
  };
}
