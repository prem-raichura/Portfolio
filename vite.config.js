import react from "@vitejs/plugin-react-swc";
import { defineConfig, loadEnv } from "vite";
import localApi from "./vite-plugin-local-api.js";

// On Vercel, a file named index.html would answer "/" before the server can add the content to it
// (api/front-page.js). So the built page gets another name.
const renameFrontPage = {
  name: "rename-front-page",
  enforce: "post",
  generateBundle(_, files) {
    files["index.html"].fileName = "front.html";
  },
};

export default defineConfig(({ mode }) => {
  // Gives the api/ functions their key from .env.local. It never reaches the browser:
  // Vite only adds variables that start with VITE_ to the site's code.
  Object.assign(process.env, loadEnv(mode, process.cwd(), "PORTOS_"));

  return {
    plugins: [react(), localApi(), renameFrontPage],
    // The front page, the detailed portfolio at /detailed, and the answer to a wrong address
    build: { rollupOptions: { input: ["index.html", "detailed.html", "404.html"] } },
    test: { include: ["tests/**/*.test.js"] },
  };
});
