import { useEffect } from "react";
import type { ReactNode } from "react";
import { initializeAuth } from "../lib/initializeAuth";
import { useAuthStore } from "../stores/useAuthStore";

interface AuthBootstrapProps {
  children: ReactNode;
}

export function AuthBootstrap({ children }: AuthBootstrapProps) {
  const isInitializing = useAuthStore((state) => state.isInitializing);

  useEffect(() => {
    void initializeAuth();
  }, []);

  if (isInitializing) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        Ładowanie...
      </div>
    );
  }

  return <>{children}</>;
}
