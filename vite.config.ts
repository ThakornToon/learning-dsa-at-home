import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  css: { postcss: { plugins: [] } },
  // Default to 5173 for local dev, but honour PORT so hosts/preview tools can override.
  server: { port: Number(process.env.PORT) || 5173, open: false },
});
