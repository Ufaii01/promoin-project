import "./lib/zod-locale";
import cors from "cors";
import express from "express";
import { errorHandler, notFoundHandler } from "./common/middlewares/error-handler";
import { env } from "./lib/env";
import { router } from "./routes";

export function createApp() {
  const app = express();

  app.disable("x-powered-by");
  app.use(cors({ origin: env().CORS_ORIGIN.split(",").map((o) => o.trim()) }));
  app.use(express.json({ limit: "100kb" }));

  app.use(router);

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
