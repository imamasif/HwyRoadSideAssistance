import cors from "cors";
import express from "express";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createHwyHelpRouter } from "./router.js";
import { errorHandler } from "./shared/errors.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const frontendDistDir = path.resolve(__dirname, "../../frontend/dist");

export function createApp() {
  const app = express();

  app.use(cors());
  app.use(express.json({ limit: "2mb" }));

  // Mount Feature-Sliced API Router at /api (and /api/hwy-help alias)
  const hwyRouter = createHwyHelpRouter();
  app.use("/api", hwyRouter);
  app.use("/api/hwy-help", hwyRouter);

  // Serve built React + Mantine production frontend when available
  if (fs.existsSync(frontendDistDir)) {
    app.use(express.static(frontendDistDir));
    app.get("*", (req, res, next) => {
      if (req.path.startsWith("/api")) return next();
      return res.sendFile(path.join(frontendDistDir, "index.html"));
    });
  }

  app.use(errorHandler);
  return app;
}
