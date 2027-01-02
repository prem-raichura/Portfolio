import fs from "node:fs";
import { Readable } from "node:stream";

const PAGES = { "/": "/api/front-page", "/detailed": "/api/detailed-page" }; // as in vercel.json

// Runs the functions in api/ inside Vite, so `npm run dev` and `npm run preview`
// serve the whole site. On Vercel, the platform runs the same files itself.
export default function localApi() {
  return {
    name: "local-api",
    configureServer(server) {
      server.middlewares.use(serveApi((file) => server.ssrLoadModule(file.pathname)));
    },
    configurePreviewServer(server) {
      server.middlewares.use((req, res, next) => {
        const [path, search] = req.url.split("?");
        if (PAGES[path]) req.url = [PAGES[path], search].filter(Boolean).join("?");
        next();
      });
      server.middlewares.use(serveApi((file) => import(file.href)));
    },
  };
}

function serveApi(loadModule) {
  return async (req, res, next) => {
    if (!req.url.startsWith("/api/")) return next();

    const url = new URL(req.url, "http://localhost");
    const name = url.pathname.match(/^\/api\/([a-z-]+)$/)?.[1];
    const file = name && new URL(`./api/${name}.js`, import.meta.url);
    if (!file || !fs.existsSync(file)) return send(res, new Response(null, { status: 404 }));

    try {
      const handler = (await loadModule(file))[req.method];
      if (!handler) return send(res, new Response(null, { status: 405 }));

      const hasBody = !["GET", "HEAD"].includes(req.method);
      const request = new Request(url, {
        method: req.method,
        headers: req.headers,
        ...(hasBody && { body: Readable.toWeb(req), duplex: "half" }),
      });
      await send(res, await handler(request));
    } catch (error) {
      next(error);
    }
  };
}

async function send(res, response) {
  res.writeHead(response.status, Object.fromEntries(response.headers));
  res.end(Buffer.from(await response.arrayBuffer()));
}
