import { useParams, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArtisanPublicProfile, ArtisanUpload } from "@shared/api";
import { MapPin, Mail, Phone, Heart, MessageSquare, ArrowLeft } from "lucide-react";

import { Button } from "@/components/ui/button";

const API_BASE_URL = (import.meta as any).env?.VITE_API_BASE_URL || "";

async function fetchPublicProfile(id: string): Promise<ArtisanPublicProfile> {
  try {
    const res = await fetch(`${API_BASE_URL}/api/artisans/${id}/profile`, { headers: { Accept: "application/json" } });
    if (!res.ok) throw new Error(String(res.status));
    return (await res.json()) as ArtisanPublicProfile;
  } catch {
    const res2 = await fetch(`${API_BASE_URL}/api/artisan/profile`, { headers: { Accept: "application/json" }, credentials: "include" });
    if (!res2.ok) throw new Error(`Failed profile ${res2.status}`);
    const p = (await res2.json()) as ArtisanPublicProfile;
    return p;
  }
}

async function fetchPublicUploads(id: string): Promise<ArtisanUpload[]> {
  try {
    const res = await fetch(`${API_BASE_URL}/api/artisans/${id}/uploads`, { headers: { Accept: "application/json" } });
    if (!res.ok) throw new Error(String(res.status));
    return (await res.json()) as ArtisanUpload[];
  } catch {
    const res2 = await fetch(`${API_BASE_URL}/api/artisan/uploads`, { headers: { Accept: "application/json" }, credentials: "include" });
    if (!res2.ok) throw new Error(`Failed uploads ${res2.status}`);
    return (await res2.json()) as ArtisanUpload[];
  }
}

export default function PublicArtisanProfile() {
  const { id } = useParams();
  const navigate = useNavigate();
  const artisanId = String(id || "");

  const { data: profile } = useQuery({ queryKey: ["public-profile", artisanId], queryFn: () => fetchPublicProfile(artisanId), enabled: !!artisanId });
  const { data: uploads = [] } = useQuery({ queryKey: ["public-uploads", artisanId], queryFn: () => fetchPublicUploads(artisanId), enabled: !!artisanId });

  if (!artisanId) return null;

  const name = profile?.user && typeof profile.user !== "number" ? (profile.user.username || `Artisan #${(profile.user as any).id}`) : `Artisan`;
  const posts = uploads.filter((u) => u.type === "photo" && !u.isProfilePhoto);

  return (
    <div className="mx-auto max-w-5xl">
      <div className="mb-3 flex">
        <Button type="button" variant="outline" size="sm" onClick={() => navigate(-1)}>
          <ArrowLeft className="h-4 w-4" />
          Back
        </Button>
      </div>
      <div
        className={"relative h-32 w-full " + (!profile?.coverUrl ? "bg-gradient-to-r from-amber-500/40 via-rose-500/40 to-emerald-500/40" : "")}
        style={profile?.coverUrl ? { backgroundImage: `url(${profile.coverUrl})`, backgroundSize: "cover", backgroundPosition: "center" } : undefined}
      />
      <div className="rounded-xl border bg-card/70 p-6 shadow-sm">
        <div className="flex items-center gap-4">
          <img src={profile?.photoUrl || "/placeholder.svg"} alt="Profile" className="h-20 w-20 rounded-full object-cover ring-2 ring-background/80" onError={(e) => { (e.currentTarget as HTMLImageElement).src = "/placeholder.svg"; }} />
          <div className="flex-1">
            <h1 className="text-2xl font-bold tracking-tight">{name}</h1>
            {profile?.bio && (<p className="mt-1 text-sm text-muted-foreground max-w-prose">{profile.bio}</p>)}
            <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
              {profile && (profile as any).location && (<span className="inline-flex items-center gap-1"><MapPin className="h-3 w-3" /> {(profile as any).location}</span>)}
              {profile && (profile as any).email && (<span className="inline-flex items-center gap-1"><Mail className="h-3 w-3" /> {(profile as any).email}</span>)}
              {profile && (profile as any).phone && (<span className="inline-flex items-center gap-1"><Phone className="h-3 w-3" /> {(profile as any).phone}</span>)}
            </div>
            <div className="mt-2 flex gap-6 text-sm items-center">
              <span><strong>{posts.length}</strong> posts</span>
            </div>
          </div>
        </div>
        {profile?.instagramLink && (
          <div className="mt-3 text-sm">
            <a className="text-primary underline" href={profile.instagramLink} target="_blank" rel="noreferrer">Instagram</a>
          </div>
        )}
      </div>

      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3">
        {uploads.filter(u => !u.isProfilePhoto).map((u) => (
          <div key={u.id} className="overflow-hidden rounded-lg border bg-card">
            {u.type === "video" ? (
              <video controls preload="metadata" className="aspect-square w-full object-cover">
                <source src={u.url} />
              </video>
            ) : (
              <img src={u.thumbnailUrl || u.url} alt={u.title || "Upload"} className="aspect-square w-full object-cover" />
            )}
            <div className="p-2 flex items-center justify-between text-xs text-muted-foreground">
              <span className="line-clamp-1">{u.description || u.title || ""}</span>
              <span className="inline-flex items-center gap-3">
                <span className="inline-flex items-center gap-1"><Heart className="h-3 w-3" /> 0</span>
                <span className="inline-flex items-center gap-1"><MessageSquare className="h-3 w-3" /> 0</span>
              </span>
            </div>
          </div>
        ))}
      </div>

      {!API_BASE_URL && (
        <p className="mt-4 text-center text-xs text-muted-foreground">Set VITE_API_BASE_URL to load real profile data.</p>
      )}
    </div>
  );
}
