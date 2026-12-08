import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  base: "./",
  plugins: [react(), tailwindcss()],
  build: {
    chunkSizeWarningLimit: 900,
    rollupOptions: {
      output: {
        // Three.js and the R3F renderer change rarely: keep them in their own cacheable chunk.
        manualChunks(id) {
          if (/node_modules\/(three|@react-three|three-stdlib)\//.test(id)) return "three";
          if (/node_modules\/(react|react-dom|scheduler|framer-motion)\//.test(id)) return "react";
        },
      },
    },
  },
  test: {
    environment: "jsdom",
    setupFiles: "./src/test/setup.ts",
  },
});
