import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import App from "./App";
import "./index.css";

// If a lazy page chunk fails to load (a redeploy landed while the
// tab was open, or a request died on a weak connection), reload
// once to pick up the fresh build instead of leaving the visitor
// on a page whose links feel dead. Guarded so it can never loop.
function isChunkError(message: string) {
  return /dynamically imported module|Importing a module script failed|ChunkLoadError/i.test(
    message,
  );
}
function recoverOnce(message: string) {
  if (!isChunkError(message)) return;
  try {
    if (sessionStorage.getItem("me-chunk-recovered")) return;
    sessionStorage.setItem("me-chunk-recovered", "1");
  } catch {
    return;
  }
  window.location.reload();
}
window.addEventListener("error", (e) => recoverOnce(e.message ?? ""));
window.addEventListener("unhandledrejection", (e) =>
  recoverOnce(String((e.reason as Error)?.message ?? e.reason ?? "")),
);

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
