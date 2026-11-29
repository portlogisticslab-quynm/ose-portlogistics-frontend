import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource/be-vietnam-pro/400.css";
import "@fontsource/be-vietnam-pro/600.css";
import "@fontsource/ibm-plex-mono/400.css";
import "../styles/index.css";
import AccountApp from "./AccountApp";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <AccountApp />
  </StrictMode>,
);
