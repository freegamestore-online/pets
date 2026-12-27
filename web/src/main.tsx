import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import { settle } from "./game/copy";
import "./index.css";

const moved = location.search.includes("moved");
const { pick } = settle();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App pick={pick} moved={moved} />
  </StrictMode>,
);
