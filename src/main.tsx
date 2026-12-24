import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import App from "@/App";
import { initializeStorage } from "@/services/storage";
import "@/styles/globals.css";

// Before the first render, so data from the original version is there when the app reads it.
initializeStorage();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
