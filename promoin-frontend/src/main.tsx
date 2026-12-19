import "@fontsource-variable/plus-jakarta-sans";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router";
import { App } from "./App";
import { AuthProvider } from "./auth/AuthContext";
import { CompareProvider } from "./compare/CompareContext";
import { ToastProvider } from "./components/Toast";
import { NotificationProvider } from "./notifications/NotificationContext";
import { SavedProvider } from "./saved/SavedContext";
import "./styles/global.css";
import "./styles/layout.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <SavedProvider>
          <NotificationProvider>
            <CompareProvider>
              <ToastProvider>
                <App />
              </ToastProvider>
            </CompareProvider>
          </NotificationProvider>
        </SavedProvider>
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
);
