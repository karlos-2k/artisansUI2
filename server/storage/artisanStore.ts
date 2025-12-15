import path from "path";
import fs from "fs/promises";
import type { ArtisanProfile, ArtisanStats, ArtisanUpload } from "@shared/api";

const DATA_DIR = path.resolve(process.cwd(), "server", "data");
const DATA_FILE = path.join(DATA_DIR, "artisan.json");

interface StoreShape {
  profile: ArtisanProfile | null;
  uploads: ArtisanUpload[];
  followers?: number[];
}

async function ensureStore(): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  try {
    await fs.access(DATA_FILE);
  } catch {
    const initial: StoreShape = { profile: null, uploads: [], followers: [] };
    await fs.writeFile(DATA_FILE, JSON.stringify(initial, null, 2), "utf8");
  }
}

async function readStore(): Promise<StoreShape> {
  await ensureStore();
  const raw = await fs.readFile(DATA_FILE, "utf8");
  return JSON.parse(raw) as StoreShape;
}

async function writeStore(next: StoreShape): Promise<void> {
  await ensureStore();
  await fs.writeFile(DATA_FILE, JSON.stringify(next, null, 2), "utf8");
}

export async function getProfile(): Promise<ArtisanProfile | null> {
  const s = await readStore();
  return s.profile ?? null;
}

export async function saveProfile(p: ArtisanProfile): Promise<ArtisanProfile> {
  const s = await readStore();
  const merged: ArtisanProfile = {
    id: p.id ?? (s.profile?.id ?? 1),
    user: p.user ?? s.profile?.user ?? { id: 1, username: "you" },
    bio: p.bio ?? s.profile?.bio ?? "",
    instagramLink: p.instagramLink ?? s.profile?.instagramLink ?? "",
    photoUrl: p.photoUrl ?? s.profile?.photoUrl ?? "",
    coverUrl: p.coverUrl ?? s.profile?.coverUrl ?? null,
    location: p.location ?? s.profile?.location ?? null,
    email: p.email ?? s.profile?.email ?? null,
    phone: p.phone ?? s.profile?.phone ?? null,
    skills: p.skills ?? s.profile?.skills ?? null,
  };
  await writeStore({ ...s, profile: merged });
  return merged;
}

export async function getUploads(): Promise<ArtisanUpload[]> {
  const s = await readStore();
  return s.uploads ?? [];
}

export async function addUpload(u: ArtisanUpload): Promise<ArtisanUpload> {
  const s = await readStore();
  const list = [u, ...(s.uploads ?? [])];
  await writeStore({ ...s, uploads: list });
  return u;
}

export async function updateUpload(
  id: number,
  patch: Partial<Pick<ArtisanUpload, "title" | "description">>,
): Promise<ArtisanUpload | null> {
  const s = await readStore();
  const idx = (s.uploads ?? []).findIndex((u) => u.id === id);
  if (idx === -1) return null;
  const current = s.uploads[idx];
  const next: ArtisanUpload = { ...current, ...patch };
  const list = [...s.uploads];
  list[idx] = next;
  await writeStore({ ...s, uploads: list });
  return next;
}

export async function getFollowers(): Promise<number[]> {
  const s = await readStore();
  return s.followers ?? [];
}

export async function addFollower(id: number): Promise<void> {
  const s = await readStore();
  const set = new Set<number>([...(s.followers ?? [])]);
  set.add(id);
  await writeStore({ ...s, followers: Array.from(set) });
}

export async function removeFollower(id: number): Promise<void> {
  const s = await readStore();
  const list = (s.followers ?? []).filter((x) => x !== id);
  await writeStore({ ...s, followers: list });
}

export async function getStats(): Promise<ArtisanStats> {
  const ups = await getUploads();
  const followers = await getFollowers();
  return {
    posts: ups.filter((x) => x.type === "photo" && !x.isProfilePhoto && !x.isCoverPhoto).length,
    followers: followers.length,
    following: 0,
  };
}

export async function deleteUpload(id: number): Promise<boolean> {
  const s = await readStore();
  const before = (s.uploads ?? []).length;
  const list = (s.uploads ?? []).filter((u) => u.id !== id);
  if (list.length === before) return false;
  await writeStore({ ...s, uploads: list });
  return true;
}
