import type { Request, Response } from "express";
import express from "express";
import multer from "multer";
import path from "path";
import fs from "fs/promises";
import { randomUUID } from "crypto";
import type { ArtisanProfile, ArtisanStats, ArtisanUpload } from "@shared/api";
import { getProfile as loadProfile, saveProfile as persistProfile, getStats as loadStats, getUploads as loadUploads, addUpload as persistUpload, addFollower, removeFollower, getFollowers } from "../storage/artisanStore";

const router = express.Router();

// Ensure upload directory exists
const UPLOAD_DIR = path.resolve(process.cwd(), "public", "uploads");
async function ensureUploadDir() {
  await fs.mkdir(UPLOAD_DIR, { recursive: true });
}

const storage = multer.diskStorage({
  destination: async (_req, _file, cb) => {
    try {
      await ensureUploadDir();
      cb(null, UPLOAD_DIR);
    } catch (e) {
      cb(e as Error, UPLOAD_DIR);
    }
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname) || ".jpg";
    const name = `${Date.now()}-${randomUUID()}${ext}`;
    cb(null, name);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 50 * 1024 * 1024 }, // up to ~50MB
  fileFilter: (_req, file, cb) => {
    const mime = file.mimetype || "";
    if (mime.startsWith("image/") || mime.startsWith("video/")) return cb(null, true);
    cb(new Error("Only image and video uploads are allowed"));
  },
});

// Profile endpoints
router.get("/profile", async (_req: Request, res: Response) => {
  let p = await loadProfile();
  if (!p) {
    p = await persistProfile({ id: 1, user: { id: 1, username: "" }, bio: "", instagramLink: "", photoUrl: "", coverUrl: null, location: null, email: null, phone: null, skills: [] });
  }
  res.json(p);
});

router.put("/profile", express.json(), async (req: Request, res: Response) => {
  const body = req.body as ArtisanProfile;
  const saved = await persistProfile(body);
  res.json(saved);
});

// Stats
router.get("/stats", async (_req: Request, res: Response) => {
  const stats: ArtisanStats = await loadStats();
  res.json(stats);
});

// Followers
router.get("/followers", async (_req: Request, res: Response) => {
  const ids = await getFollowers();
  res.json({ count: ids.length, followerIds: ids });
});

router.post("/follow", async (req: Request, res: Response) => {
  const userId = Number((req.body && (req.body as any).userId) || req.header("x-user-id"));
  if (!Number.isFinite(userId)) return res.status(400).json({ message: "Missing or invalid userId" });
  try {
    await addFollower(userId);
    const ids = await getFollowers();
    const stats: ArtisanStats = await loadStats();
    res.status(201).json({ ok: true, followers: ids.length, stats });
  } catch (e) {
    res.status(500).json({ message: "Failed to follow" });
  }
});

router.delete("/follow/:id", async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  if (!Number.isFinite(id)) return res.status(400).json({ message: "Invalid id" });
  try {
    await removeFollower(id);
    const ids = await getFollowers();
    const stats: ArtisanStats = await loadStats();
    res.json({ ok: true, followers: ids.length, stats });
  } catch (e) {
    res.status(500).json({ message: "Failed to unfollow" });
  }
});

// Upload list
router.get("/uploads", async (_req: Request, res: Response) => {
  const list = await loadUploads();
  res.json(list);
});

// Upload a profile photo or post photo
router.post("/uploads", upload.single("file"), async (req: Request, res: Response) => {
  const file = (req as any).file as any;
  if (!file) return res.status(400).json({ message: "No file uploaded" });

  // Build public URL based on current host
  const publicPath = `/uploads/${file.filename}`;
  const host = req.get("host");
  const protocol = (req.headers["x-forwarded-proto"] as string) || req.protocol;
  const absoluteUrl = host ? `${protocol}://${host}${publicPath}` : publicPath;

  const mime = file.mimetype || "";
  const type = mime.startsWith("video/") ? "video" : "photo";

  const purpose = (req.body?.purpose as string) || "post";
  const item: ArtisanUpload = {
    id: Date.now(),
    type,
    url: absoluteUrl,
    thumbnailUrl: type === "photo" ? absoluteUrl : null,
    createdAt: new Date().toISOString(),
    title: file.originalname,
    description: (req.body?.description as string) || null,
    isProfilePhoto: purpose === "profile",
    isCoverPhoto: purpose === "cover",
  };
  await persistUpload(item);

  res.status(201).json({ url: absoluteUrl, upload: item });
});

// Update an upload's metadata (title/description)
router.put("/uploads/:id", async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  if (!Number.isFinite(id)) return res.status(400).json({ message: "Invalid id" });
  const { title, description } = (req.body || {}) as { title?: string; description?: string };
  const { updateUpload } = await import("../storage/artisanStore");
  const updated = await updateUpload(id, { title, description });
  if (!updated) return res.status(404).json({ message: "Not found" });
  res.json(updated);
});

// Delete an upload
router.delete("/uploads/:id", async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  if (!Number.isFinite(id)) return res.status(400).json({ message: "Invalid id" });
  const { deleteUpload } = await import("../storage/artisanStore");
  const ok = await deleteUpload(id);
  if (!ok) return res.status(404).json({ message: "Not found" });
  res.status(204).send();
});

export default router;
