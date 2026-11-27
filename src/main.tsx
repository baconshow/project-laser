import "@fontsource/lilita-one";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./app";
import "./kit.css";
import "./fliperama.css";

const raiz = document.getElementById("raiz");
if (!raiz) throw new Error("index.html sem o #raiz");

createRoot(raiz).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
