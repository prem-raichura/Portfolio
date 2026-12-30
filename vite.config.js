import react from "@vitejs/plugin-react-swc";
import { defineConfig, loadEnv } from "vite";
import localApi from "./vite-plugin-local-api.js";

export default defineConfig(({ mode }) => {
  // Gives the api/ functions their key from .env.local. It never reaches the browser:
  // Vite only adds variables that start with VITE_ to the site's code.
  Object.assign(process.env, loadEnv(mode, process.cwd(), "PORTOS_"));

  return {
    plugins: [react(), localApi()],
    // Two pages: the front page, and the detailed portfolio at /detailed.
    build: { rollupOptions: { input: ["index.html", "detailed.html"] } },
    test: { include: ["tests/**/*.test.js"] },
  };
});
