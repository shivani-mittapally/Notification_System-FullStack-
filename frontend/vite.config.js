import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    port: 3000,
    proxy: {
      // Proxy external evaluation API directly from browser → avoids CORS
      "/evaluation-service": {
        target: "http://4.224.186.213",
        changeOrigin: true,
        secure: false,
      },
      // Proxy local backend API calls
      "/api": {
        target: "http://localhost:5000",
        changeOrigin: true,
      },
    },
  },
});
