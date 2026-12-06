import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  // Relative base so the built site works on any free static host (GitHub Pages, Netlify, …).
  base: "./",
  plugins: [react(), tailwindcss()],
});
