import { ComponentType, Fragment, PropsWithChildren } from "react";
import { ToastContainer } from "react-toastify";
import { LocalizationProvider } from "@mui/x-date-pickers";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import { ThemeProvider } from "providers/theme-provider";
import { RequestProvider } from "@providers/request-provider";
import { ErrorDetailsModalProvider } from "@providers/error-details-modal-provider";
import { GlobalLanguageFilterProvider } from "@providers/global-language-filter-provider";
import { TranslationDraftProvider } from "@providers/translation-draft-provider";
import { LayoutProvider } from "@providers/layout-provider";
import "react-toastify/dist/ReactToastify.css";

/** react-router v7 opt-ins, shared by the app's BrowserRouter and the tests' MemoryRouter. */
export const ROUTER_FUTURE = { v7_startTransition: true, v7_relativeSplatPath: true } as const;

type Wrapper = ComponentType<{ children: React.ReactNode }>;

interface AppProvidersProps extends PropsWithChildren {
  /** Optional gates the real app inserts at fixed points of the tree (tests omit them). */
  ConfigGate?: Wrapper;
  AuthGate?: Wrapper;
  UserGate?: Wrapper;
  toastStyle?: React.CSSProperties;
}

/**
 * Single source of truth for the provider order, shared by src/app.tsx and the test renderer
 * (tests/test-utils.tsx). The router is intentionally left to the caller.
 */
export const AppProviders = ({
  ConfigGate = Fragment,
  AuthGate = Fragment,
  UserGate = Fragment,
  toastStyle,
  children,
}: AppProvidersProps) => (
  <LocalizationProvider dateAdapter={AdapterDayjs}>
    <ConfigGate>
      <GlobalLanguageFilterProvider>
        <TranslationDraftProvider>
          <LayoutProvider>
            <ThemeProvider>
              <AuthGate>
                <RequestProvider>
                  <ToastContainer position="top-right" style={toastStyle} />
                  <UserGate>
                    <ErrorDetailsModalProvider>{children}</ErrorDetailsModalProvider>
                  </UserGate>
                </RequestProvider>
              </AuthGate>
            </ThemeProvider>
          </LayoutProvider>
        </TranslationDraftProvider>
      </GlobalLanguageFilterProvider>
    </ConfigGate>
  </LocalizationProvider>
);
