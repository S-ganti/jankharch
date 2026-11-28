import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { HashRouter } from "react-router-dom";
import App from "./App";
import "./index.css";
import { DataProvider } from "./data/store";
import { AppStateProvider } from "./state/AppState";

// HashRouter keeps every shared deep link (e.g. #/work/2025-26-123) working
// on static hosts like GitHub Pages, with no server-side rewrite needed.
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <HashRouter>
      <DataProvider>
        <AppStateProvider>
          <App />
        </AppStateProvider>
      </DataProvider>
    </HashRouter>
  </StrictMode>,
);
