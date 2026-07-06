import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Vite config — frontend ke liye. Backend (server.js) alag chalta hai port 5000 par.
export default defineConfig({
  plugins: [react()],
  root: ".",
  server: {
    host: true,
    port: 5173,
    strictPort: false,
    allowedHosts: true,
  },
  preview: {
    host: true,
    port: 5173,
    allowedHosts: true,
  },
});
