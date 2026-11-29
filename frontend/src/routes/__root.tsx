import { createRootRoute, Outlet } from "@tanstack/react-router";
import { TanStackRouterDevtools } from "@tanstack/react-router-devtools";
import { AuthBootstrap } from "@/components/AuthBootstrap";
import { guardRoute } from "@/lib/authGuard";
import { Toaster } from "sonner";

const RootLayout = () => (
  <>
    <main className="h-dvh w-full bg-slate-50">
      <div className="m-auto h-full w-95/100">
        <AuthBootstrap>
          <Outlet />
        </AuthBootstrap>
        {/*<TanStackRouterDevtools />*/}
      </div>
    </main>
    <Toaster richColors />
  </>
);

export const Route = createRootRoute({
  beforeLoad: ({ location }) => guardRoute(location.pathname),
  component: RootLayout,
});
