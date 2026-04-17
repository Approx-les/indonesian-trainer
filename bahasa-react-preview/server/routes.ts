import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // Get all progress
  app.get("/api/progress", async (_req, res) => {
    const progress = await storage.getAllProgress();
    res.json(progress);
  });

  // Get progress for specific exercise
  app.get("/api/progress/:lessonId/:exerciseId", async (req, res) => {
    const { lessonId, exerciseId } = req.params;
    const progress = await storage.getProgress(Number(lessonId), Number(exerciseId));
    res.json(progress || null);
  });

  // Save/update progress
  app.post("/api/progress", async (req, res) => {
    const data = req.body;
    const progress = await storage.upsertProgress(data);
    res.json(progress);
  });

  // Get stats
  app.get("/api/stats", async (_req, res) => {
    const stats = await storage.getStats();
    res.json(stats);
  });

  // Update stats
  app.post("/api/stats", async (req, res) => {
    const data = req.body;
    const stats = await storage.updateStats(data);
    res.json(stats);
  });

  return httpServer;
}
