import "dotenv/config";
import express from "express";
import cors from "cors";
import path from "path";
import { handleDemo } from "./routes/demo";
import artisanRouter from "./routes/artisan";
import artisansPublicRouter from "./routes/artisans";

export function createServer() {
  const app = express();

  // Middleware
  app.use(cors());
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  // Serve uploaded files
  app.use("/uploads", express.static(path.resolve(process.cwd(), "public", "uploads")));

  // Example API routes
  app.get("/api/ping", (_req, res) => {
    const ping = process.env.PING_MESSAGE ?? "ping";
    res.json({ message: ping });
  });

  app.get("/api/demo", handleDemo);

  // Artisan API
  app.use("/api/artisan", artisanRouter);
  // Public Artisans API
  app.use("/api/artisans", artisansPublicRouter);

  return app;
}
