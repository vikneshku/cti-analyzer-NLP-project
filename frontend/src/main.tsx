import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import "./index.css";

// "Magic" click animation: every click anywhere on the page spawns a glowing ripple at the
// cursor. Pure DOM + CSS (see .magic-ripple in index.css), so it works on every screen
// without touching any component's own logic.
window.addEventListener("pointerdown", (e) => {
  const ripple = document.createElement("div");
  ripple.className = "magic-ripple";
  ripple.style.left = `${e.clientX}px`;
  ripple.style.top = `${e.clientY}px`;
  document.body.appendChild(ripple);
  window.setTimeout(() => ripple.remove(), 700);
});

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </React.StrictMode>
);
