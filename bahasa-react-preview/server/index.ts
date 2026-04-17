import express from "express";
import { createServer as createHttpServer } from "http";
import fs from 'node:fs/promises';
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createServer as createViteServer } from "vite";
import { registerRoutes } from "./routes";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, "..");
const clientRoot = path.resolve(projectRoot, "client");
const isProduction = process.env.NODE_ENV === "production";
const port = Number(process.env.PORT || 5000);

async function startServer() {
  const app = express();
  const httpServer = createHttpServer(app);

  app.use(express.json());
  app.use(express.urlencoded({ extended: false }));

  await registerRoutes(httpServer, app);

  if (isProduction) {
    const publicDir = path.resolve(projectRoot, "dist", "public");
    app.use(express.static(publicDir));
    app.use("*", (_req, res) => {
      res.sendFile(path.join(publicDir, "index.html"));
    });
  } else {
    const vite = await createViteServer({
      root: clientRoot,
      appType: "spa",
      server: {
        middlewareMode: true,
      },
    });

    app.use(vite.middlewares);
    app.use("*", async (req, res, next) => {
      try {
        const indexHtmlPath = path.join(clientRoot, "index.html");
        const template = await fs.readFile(indexHtmlPath, "utf-8");
        const html = await vite.transformIndexHtml(req.originalUrl, template);
        res.status(200).set({ "Content-Type": "text/html" }).end(html);
      } catch (error) {
        vite.ssrFixStacktrace(error as Error);
        next(error);
      }
    });
  }

  httpServer.listen(port, "0.0.0.0", () => {
    console.log(`Bahasa Trainer preview running on http://0.0.0.0:${port}`);
  });
}

startServer().catch((error) => {
  console.error("Failed to start server", error);
  process.exit(1);
});
