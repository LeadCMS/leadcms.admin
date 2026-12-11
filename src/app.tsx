import { lazy, Suspense } from "react";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { AppProviders, ROUTER_FUTURE } from "@providers/app-providers";
import { AuthProvider } from "@providers/auth-provider";
import { UserProvider } from "@providers/user-provider";
import { ConfigProvider } from "@providers/config-provider";
import { Auth } from "./features/auth/auth";

const AuthenticatedLayout = lazy(() => import("./authenticated-layout"));

export const App = () => {
  return (
    <AppProviders
      ConfigGate={ConfigProvider}
      AuthGate={AuthProvider}
      UserGate={UserProvider}
      toastStyle={{ marginTop: "60px" }}
    >
      <BrowserRouter future={ROUTER_FUTURE}>
        <Routes>
          <Route path="/auth/*" element={<Auth />} />
          <Route
            path="/*"
            element={
              <Suspense fallback={null}>
                <AuthenticatedLayout />
              </Suspense>
            }
          />
        </Routes>
      </BrowserRouter>
    </AppProviders>
  );
};
