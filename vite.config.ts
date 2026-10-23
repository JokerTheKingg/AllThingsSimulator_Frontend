import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "node:path";

// Vite config — https://vitejs.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "./src"),
    },
  },
  server: {
    // PORT дозволяє підняти кілька dev-серверів одночасно (за замовчуванням 8443).
    port: parseInt(process.env.PORT || "8443"),
  },
  preview: {
    port: parseInt(process.env.PORT || "8443"),
  },
});
