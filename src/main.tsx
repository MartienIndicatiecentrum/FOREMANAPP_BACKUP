import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";

// Service worker is handled automatically by vite-plugin-pwa
// Manual registration removed to prevent dev mode errors

createRoot(document.getElementById("root")!).render(<App />);
