import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// Internal Back-Office Console proxies ONLY to internal-admin-gateway (:8090).
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 3001,
    proxy: {
      "/internal": {
        target: "http://localhost:8090",
        changeOrigin: true,
      },
    },
  },
});
