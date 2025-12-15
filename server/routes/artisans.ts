import express, { type Request, type Response } from "express";
import type { ArtisanPublicProfile, ArtisanUpload, ArtisanStats } from "@shared/api";
import { getProfile as loadProfile } from "../storage/artisanStore";
import { getUploads as loadUploads, getStats as loadStats } from "../storage/artisanStore";

const router = express.Router();

router.get("/:id/profile", async (req: Request, res: Response) => {
  const prof = await loadProfile();
  if (!prof) return res.status(404).json({ message: "Profile not found" });
  const uploads = await loadUploads();
  const pub: ArtisanPublicProfile = { ...prof, totalUploads: uploads.length } as ArtisanPublicProfile;
  res.json(pub);
});

router.get("/:id/uploads", async (_req: Request, res: Response) => {
  const uploads = await loadUploads();
  res.json((uploads as ArtisanUpload[]).filter(u => !u.isProfilePhoto && !u.isCoverPhoto));
});

router.get("/:id/stats", async (_req: Request, res: Response) => {
  const stats: ArtisanStats = await loadStats();
  res.json(stats);
});

router.get("/:id/followers", async (_req: Request, res: Response) => {
  const { getFollowers } = await import("../storage/artisanStore");
  const ids = await getFollowers();
  res.json({ count: ids.length, followerIds: ids });
});

export default router;
