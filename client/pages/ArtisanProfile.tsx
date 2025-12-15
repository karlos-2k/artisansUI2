import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { MapPin, Mail, Phone, Heart, MessageSquare, Plus, X } from "lucide-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArtisanProfile, ArtisanUpload, ArtisanStats } from "@shared/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

const API_BASE_URL = (import.meta as any).env?.VITE_API_BASE_URL || "";

async function getProfile(): Promise<ArtisanProfile | null> {
  const res = await fetch(`${API_BASE_URL}/api/artisan/profile`, {
    headers: { Accept: "application/json" },
    credentials: "include",
  });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Failed to load profile: ${res.status}`);
  return (await res.json()) as ArtisanProfile;
}

async function saveProfile(payload: ArtisanProfile): Promise<ArtisanProfile> {
  const res = await fetch(`${API_BASE_URL}/api/artisan/profile`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error(`Failed to save: ${res.status}`);
  return (await res.json()) as ArtisanProfile;
}

async function getMyUploads(): Promise<ArtisanUpload[]> {
  const res = await fetch(`${API_BASE_URL}/api/artisan/uploads`, {
    headers: { Accept: "application/json" },
    credentials: "include",
  });
  if (res.status === 404) return [];
  if (!res.ok) throw new Error(`Failed to load uploads: ${res.status}`);
  return (await res.json()) as ArtisanUpload[];
}

async function getMyStats(): Promise<ArtisanStats> {
  const res = await fetch(`${API_BASE_URL}/api/artisan/stats`, { headers: { Accept: "application/json" }, credentials: "include" });
  if (res.status === 404) return { posts: 0, followers: 0, following: 0 };
  if (!res.ok) throw new Error(`Failed to load stats: ${res.status}`);
  return (await res.json()) as ArtisanStats;
}

async function uploadPhoto(file: File, opts?: { description?: string; purpose?: "post" | "profile" | "cover" }): Promise<string> {
  const fd = new FormData();
  fd.append("file", file);
  if (opts?.description) fd.append("description", opts.description);
  if (opts?.purpose) fd.append("purpose", opts.purpose);
  const isLocal = typeof window !== "undefined" && (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1");
  if (!API_BASE_URL && !isLocal) {
    throw new Error("Uploads require API configured. Set VITE_API_BASE_URL to your backend.");
  }
  const res = await fetch(`${API_BASE_URL}/api/artisan/uploads`, {
    method: "POST",
    credentials: "include",
    body: fd,
  });
  if (!res.ok) throw new Error(`Upload failed: ${res.status}`);
  const data = await res.json();
  return data.url || data.upload?.url;
}

async function deleteUploadById(id: number) {
  const res = await fetch(`${API_BASE_URL}/api/artisan/uploads/${id}`, {
    method: "DELETE",
    credentials: "include",
  });
  if (!res.ok && res.status !== 204) throw new Error(`Failed to delete: ${res.status}`);
}

async function updateUploadMeta(id: number, patch: { title?: string; description?: string }) {
  const res = await fetch(`${API_BASE_URL}/api/artisan/uploads/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify(patch),
  });
  if (!res.ok) throw new Error(`Failed to update: ${res.status}`);
  return await res.json();
}

function normalizeRole(r: any): "seller" | "customer" {
  const v = String(r || "").toLowerCase();
  if (v === "artisan" || v === "seller") return "seller";
  if (v === "consumer" || v === "customer") return "customer";
  return "customer";
}

export default function ArtisanProfilePage() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ["artisan-profile"], queryFn: getProfile });
  const { data: uploads = [], isLoading: isUploadsLoading } = useQuery({ queryKey: ["artisan-uploads"], queryFn: getMyUploads });
  const { data: stats } = useQuery({ queryKey: ["artisan-stats"], queryFn: getMyStats });

  const [bio, setBio] = useState("");
  const [instagramLink, setInstagramLink] = useState("");
  const [photoUrl, setPhotoUrl] = useState("");
  const [profileName, setProfileName] = useState("");
  const [location, setLocation] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [skills, setSkills] = useState<string[]>([]);
  const [skillsInput, setSkillsInput] = useState("");
  const [postCaption, setPostCaption] = useState("");
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const coverInputRef = useRef<HTMLInputElement | null>(null);
  const photoPostInputRef = useRef<HTMLInputElement | null>(null);
  const reelInputRef = useRef<HTMLInputElement | null>(null);
  const [coverUrl, setCoverUrl] = useState("");
  const apiReady = !!API_BASE_URL || (typeof window !== "undefined" && (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1"));

  const [editing, setEditing] = useState<ArtisanUpload | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editDesc, setEditDesc] = useState("");

  const [createOpen, setCreateOpen] = useState(false);
  const createMediaInputRef = useRef<HTMLInputElement | null>(null);
  const [createFile, setCreateFile] = useState<File | null>(null);
  const [creating, setCreating] = useState(false);
  const [viewing, setViewing] = useState<ArtisanUpload | null>(null);

  // Local like and comment state (client-side only)
  const [liked, setLiked] = useState<Set<number>>(new Set());
  const [commentsMap, setCommentsMap] = useState<Record<number, { id: number; text: string; createdAt: string }[]>>({});
  const [commentText, setCommentText] = useState("");

  useEffect(() => {
    try {
      const ls = localStorage.getItem("ap_likes");
      if (ls) setLiked(new Set<number>(JSON.parse(ls)));
      const cs = localStorage.getItem("ap_comments");
      if (cs) setCommentsMap(JSON.parse(cs));
    } catch {}
  }, []);

  useEffect(() => {
    setCommentText("");
  }, [viewing?.id]);

  const toggleLike = (id: number) => {
    setLiked((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      try {
        localStorage.setItem("ap_likes", JSON.stringify(Array.from(next)));
      } catch {}
      return next;
    });
  };

  const addComment = (postId: number, text: string) => {
    const t = text.trim();
    if (!t) return;
    setCommentsMap((prev) => {
      const arr = [
        ...((prev[postId] as { id: number; text: string; createdAt: string }[]) || []),
        { id: Date.now(), text: t, createdAt: new Date().toISOString() },
      ];
      const next = { ...prev, [postId]: arr } as Record<number, { id: number; text: string; createdAt: string }[]>;
      try {
        localStorage.setItem("ap_comments", JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  const onPickFile = () => { if (!apiReady) { toast.error("Configure API to enable uploads (VITE_API_BASE_URL)"); return; } fileInputRef.current?.click(); };
  const onPickCover = () => { if (!apiReady) { toast.error("Configure API to enable uploads (VITE_API_BASE_URL)"); return; } coverInputRef.current?.click(); };
  const onFileChange: React.ChangeEventHandler<HTMLInputElement> = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const previewUrl = URL.createObjectURL(file);
    setPhotoUrl(previewUrl);
    setUploading(true);
    try {
      const url = await uploadPhoto(file, { purpose: "profile" });
      setPhotoUrl(url);
      // Auto-save profile photo URL
      try {
        const existingUser = data?.user;
        const userObj = typeof existingUser === "number" ? { id: existingUser } : (existingUser || { id: 1 });
        await saveProfile({
          id: data?.id ?? null,
          user: userObj,
          bio,
          instagramLink,
          photoUrl: url,
        });
        await qc.invalidateQueries({ queryKey: ["artisan-profile"] });
        toast.success("Profile photo updated");
      } catch (_) {
        // Silent; manual save still possible
      }
    } catch (err: any) {
      toast.error(err?.message || "Upload failed");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  async function handleRemovePhoto() {
    if (!photoUrl) return;
    const prev = photoUrl;
    setPhotoUrl("");
    try {
      const existingUser = data?.user;
      const userObj = typeof existingUser === "number" ? { id: existingUser } : (existingUser || { id: 1 });
      await saveProfile({
        id: data?.id ?? null,
        user: userObj,
        bio,
        instagramLink,
        photoUrl: "",
        coverUrl,
        location,
        email,
        phone,
        skills: skillsInput.split(",").map((s) => s.trim()).filter(Boolean),
      });
      await qc.invalidateQueries({ queryKey: ["artisan-profile"] });
      toast.success("Profile photo removed");
    } catch (_) {
      setPhotoUrl(prev);
    }
  }

  useEffect(() => {
    if (!API_BASE_URL) {
      try {
        const raw = localStorage.getItem("auth_session");
        const s = raw ? JSON.parse(raw) : null;
        if (!s || normalizeRole(s.role) !== "seller") {
          navigate("/login/seller", { replace: true });
          return;
        }
      } catch {
        navigate("/login/seller", { replace: true });
        return;
      }
    }
    if (data) {
      setBio(data.bio || "");
      setInstagramLink(data.instagramLink || "");
      setPhotoUrl(data.photoUrl || "");
      setCoverUrl(((data as any).coverUrl as string) || "");
      setProfileName(typeof data.user !== "number" ? (data.user?.username || "") : "");
      setLocation((data as any).location || "");
      setEmail((data as any).email || "");
      setPhone((data as any).phone || "");
      setSkills(((data as any).skills as string[] | null) || []);
      setSkillsInput((((data as any).skills as string[] | null) || []).join(", "));
    }
  }, [data]);

  const userId = useMemo(() => {
    const u: any = data?.user;
    if (!u) return null;
    return typeof u === "number" ? u : (u.id ?? null);
  }, [data?.user]);

  const changed = useMemo(() => {
    return (
      (data?.bio ?? "") !== bio ||
      (data?.instagramLink ?? "") !== instagramLink ||
      (data?.photoUrl ?? "") !== photoUrl ||
      ((((data as any)?.coverUrl || "")) !== coverUrl) ||
      ((typeof data?.user !== "number" ? (data?.user?.username || "") : "") !== profileName) ||
      (((data as any)?.location || "") !== location) ||
      (((data as any)?.email || "") !== email) ||
      (((data as any)?.phone || "") !== phone) ||
      ((((data as any)?.skills || []).join(", ")) !== skillsInput)
    );
  }, [data, bio, instagramLink, photoUrl, profileName, location, email, phone, skillsInput]);

  const mutation = useMutation({
    mutationFn: async () => {
      const existingUser = data?.user;
      const userObj = typeof existingUser === "number" ? { id: existingUser } : (existingUser || { id: 1 });
      const payload: ArtisanProfile = {
        id: data?.id ?? null,
        user: { ...userObj, username: profileName },
        bio,
        instagramLink,
        photoUrl,
        coverUrl,
        location,
        email,
        phone,
        skills: skillsInput.split(",").map((s) => s.trim()).filter(Boolean),
      };
      return await saveProfile(payload);
    },
    onSuccess: async () => {
      toast.success("Profile saved");
      await qc.invalidateQueries({ queryKey: ["artisan-profile"] });
    },
    onError: (e: any) => {
      toast.error(e?.message || "Failed to save profile");
    },
  });

  const validInsta = !instagramLink || /^(https?:\/\/)?(www\.)?instagram\.com\//i.test(instagramLink);

  return (
    <div className="mx-auto max-w-4xl">

      <Card className="relative overflow-hidden rounded-xl border border-primary/15 backdrop-blur bg-card/80 shadow-md">
        <div className="absolute right-2 top-2 z-10">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="icon" className="rounded-full border-primary/30 text-foreground hover:bg-primary/5">
                <Plus className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => { if (!apiReady) { toast.error("Configure API to enable uploads (VITE_API_BASE_URL)"); return; } photoPostInputRef.current?.click(); }}>
                Upload Photo
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => { if (!apiReady) { toast.error("Configure API to enable uploads (VITE_API_BASE_URL)"); return; } reelInputRef.current?.click(); }}>
                Upload Video
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setCreateOpen(true)}>
                Create Post
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        <div
          className={cn("relative h-32 w-full cursor-pointer", !coverUrl && "bg-gradient-to-r from-amber-500/40 via-rose-500/40 to-emerald-500/40")}
          style={coverUrl ? { backgroundImage: `url(${coverUrl})`, backgroundSize: "cover", backgroundPosition: "center" } : undefined}
          role="button"
          tabIndex={0}
          onClick={onPickCover}
          onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onPickCover(); } }}
          aria-label="Change cover photo"
        >
          <div className="absolute inset-0 hidden items-center justify-center bg-black/20 text-xs text-white sm:flex">Change cover</div>
        </div>
        <input
          ref={coverInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={async (e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            const previewUrl = URL.createObjectURL(file);
            setCoverUrl(previewUrl);
            setUploading(true);
            try {
              const url = await uploadPhoto(file, { purpose: "cover" });
              setCoverUrl(url);
              try {
                const existingUser = data?.user;
                const userObj = typeof existingUser === "number" ? { id: existingUser } : (existingUser || { id: 1 });
                await saveProfile({
                  id: data?.id ?? null,
                  user: userObj,
                  bio,
                  instagramLink,
                  photoUrl,
                  coverUrl: url,
                });
                await qc.invalidateQueries({ queryKey: ["artisan-profile"] });
                toast.success("Cover photo updated");
              } catch (_) {}
            } catch (err: any) {
              toast.error(err?.message || "Upload failed");
            } finally {
              setUploading(false);
              e.target.value = "";
            }
          }}
        />
        <CardContent className="relative -mt-10 grid gap-6 p-6 sm:grid-cols-3">
          <div className="sm:col-span-1">
            <div className="flex flex-col items-center">
              <div
                className="relative group cursor-pointer"
                role="button"
                tabIndex={0}
                onClick={onPickFile}
                onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onPickFile(); } }}
                aria-label="Change profile photo"
              >
                <img
                  src={photoUrl || "/placeholder.svg"}
                  alt="Profile"
                  className={cn(
                    "h-28 w-28 rounded-full object-cover ring-2 ring-primary/60 shadow-lg",
                    !photoUrl && "opacity-70",
                  )}
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).src = "/placeholder.svg";
                  }}
                />
                <div className="absolute inset-0 hidden items-center justify-center rounded-full bg-primary/25 text-xs text-white group-hover:flex">Change</div>
                {photoUrl && (
                  <button
                    type="button"
                    className="absolute -bottom-1 -right-1 flex h-7 w-7 items-center justify-center rounded-full bg-background/90 text-foreground ring-1 ring-border shadow"
                    onClick={(e) => { e.stopPropagation(); handleRemovePhoto(); }}
                    aria-label="Remove profile photo"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  // @ts-ignore capture is supported by some mobile browsers to hint using camera
                  capture="environment"
                  className="hidden"
                  onChange={onFileChange}
                />
              </div>
            </div>
          </div>
          <div className="sm:col-span-2">
            <div className="grid gap-3">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="text-2xl font-bold tracking-tight text-foreground">{profileName || "Your profile"}</h2>
                  {bio && (<p className="mt-1 text-sm text-muted-foreground max-w-prose">{bio}</p>)}
                  <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                    {location && (<span className="inline-flex items-center gap-1"><MapPin className="h-3 w-3" /> {location}</span>)}
                    {email && (<span className="inline-flex items-center gap-1"><Mail className="h-3 w-3" /> {email}</span>)}
                    {phone && (<span className="inline-flex items-center gap-1"><Phone className="h-3 w-3" /> {phone}</span>)}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  {userId && (<a className="text-sm underline text-primary" href={`/artisan/${userId}`}>View public profile</a>)}
                  <Button asChild variant="outline" size="sm"><a href="#edit-profile">Edit Profile</a></Button>
                  <Button asChild size="sm"><a href="/my-products">My Products</a></Button>
                  <Button asChild size="sm" variant="secondary"><a href="/products/add">Add Product</a></Button>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-6 text-sm">
                <span><strong>{(stats?.posts ?? uploads.length)}</strong> posts</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="mt-6 rounded-xl border border-primary/15 bg-card/80 shadow-md">
        <CardHeader><CardTitle>About</CardTitle></CardHeader>
        <CardContent>
          <p className="text-sm whitespace-pre-line">{bio || "No bio yet."}</p>
          {instagramLink && (
            <p className="mt-3 text-sm"><a className="text-primary underline" href={instagramLink} target="_blank" rel="noreferrer">Instagram</a></p>
          )}
        </CardContent>
      </Card>

      <Card className="mt-4 rounded-xl border border-primary/15 bg-card/80 shadow-md">
        <CardHeader><CardTitle>Dashboard</CardTitle></CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">Open your artisan dashboard to view analytics, manage orders, and handle product listings.</p>
          <div className="mt-3">
            <Button asChild><Link to="/artisan/dashboard">Open Dashboard</Link></Button>
          </div>
        </CardContent>
      </Card>

      <Card id="edit-profile" className="mt-6 rounded-xl border border-primary/15 bg-card/80 shadow-md">
        <CardHeader><CardTitle>Edit profile</CardTitle></CardHeader>
        <CardContent>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-muted-foreground">Artisan name</label>
              <Input value={profileName} onChange={(e) => setProfileName(e.target.value)} placeholder="e.g., Mayuri Jain" />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-muted-foreground">Instagram link</label>
              <Input value={instagramLink} onChange={(e) => setInstagramLink(e.target.value)} placeholder="https://instagram.com/your-handle" />
              {!validInsta && (<p className="mt-1 text-xs text-rose-600">Please enter a valid Instagram URL.</p>)}
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-muted-foreground">Location</label>
              <Input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="City, Country" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-muted-foreground">Email</label>
              <Input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@example.com" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-muted-foreground">Phone</label>
              <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+1 555-555-5555" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-muted-foreground">Skills (comma separated)</label>
              <Input value={skillsInput} onChange={(e) => setSkillsInput(e.target.value)} placeholder="pottery, weaving, painting" />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-muted-foreground">Bio</label>
              <Textarea value={bio} onChange={(e) => setBio(e.target.value)} placeholder="Share your story, techniques, and materials you love to work with..." rows={6} />
            </div>
            <div className="sm:col-span-2 flex items-center justify-end gap-2">
              <Button type="button" variant="ghost" onClick={() => { setBio(data?.bio || ""); setInstagramLink(data?.instagramLink || ""); setPhotoUrl(data?.photoUrl || ""); setProfileName(typeof data?.user !== "number" ? (data?.user?.username || "") : ""); }} disabled={!changed}>Reset</Button>
              <Button type="button" onClick={() => mutation.mutate()} disabled={!changed || !validInsta || mutation.isPending}>{mutation.isPending ? "Saving..." : "Save profile"}</Button>
            </div>
          </div>
        </CardContent>
      </Card>


      <div className="mt-6">
        <Tabs defaultValue="posts" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="posts">Posts</TabsTrigger>
            <TabsTrigger value="videos">Videos</TabsTrigger>
          </TabsList>
          <div className="hidden">
            <input ref={photoPostInputRef} type="file" accept="image/*" className="hidden" onChange={async (e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              try {
                await uploadPhoto(f, { description: "", purpose: "post" });
                setPostCaption("");
                toast.success("Photo post added");
                await qc.invalidateQueries({ queryKey: ["artisan-uploads"] });
                await qc.invalidateQueries({ queryKey: ["artisan-stats"] });
              } catch (err: any) {
                toast.error(err?.message || "Failed to add photo post");
              } finally {
                e.currentTarget.value = "";
              }
            }} />
            <input ref={reelInputRef} type="file" accept="video/*" className="hidden" onChange={async (e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              try {
                await uploadPhoto(f, { description: "", purpose: "post" });
                setPostCaption("");
                toast.success("Reel added");
                await qc.invalidateQueries({ queryKey: ["artisan-uploads"] });
                await qc.invalidateQueries({ queryKey: ["artisan-stats"] });
              } catch (err: any) {
                toast.error(err?.message || "Failed to add reel");
              } finally {
                e.currentTarget.value = "";
              }
            }} />
            <Input value={postCaption} onChange={(e) => setPostCaption(e.target.value)} placeholder="Write a caption..." className="w-full sm:w-auto flex-1" />
            <Button type="button" size="sm" variant="outline" onClick={() => { if (!apiReady) { toast.error("Configure API to enable uploads (VITE_API_BASE_URL)"); return; } photoPostInputRef.current?.click(); }} disabled={!apiReady}>Add photo</Button>
            <Button type="button" size="sm" variant="outline" onClick={() => { if (!apiReady) { toast.error("Configure API to enable uploads (VITE_API_BASE_URL)"); return; } reelInputRef.current?.click(); }} disabled={!apiReady}>Add reel</Button>
          </div>
          <TabsContent value="posts">
            <div className="mt-4 grid grid-cols-3 gap-1 sm:gap-2 md:gap-3">
              {(!isUploadsLoading && uploads.filter(u => u.type === "photo").length === 0) && (
                <div className="col-span-full rounded-md border p-6 text-center text-sm text-muted-foreground">No posts yet.</div>
              )}
              {uploads.filter(u => u.type === "photo" && !u.isProfilePhoto).map((u) => (
                <div key={u.id} className="relative overflow-hidden rounded-md border bg-card">
                  <div className="absolute right-2 top-2 flex gap-2">
                    <button
                      type="button"
                      className="rounded-md bg-background/80 px-2 py-1 text-xs shadow"
                      onClick={() => { setEditing(u); setEditTitle(u.title || ""); setEditDesc(u.description || ""); }}
                    >Edit</button>
                    <button
                      type="button"
                      className="rounded-md bg-destructive/90 px-2 py-1 text-xs text-destructive-foreground shadow"
                      onClick={async () => {
                        if (!confirm("Delete this post?")) return;
                        try {
                          await deleteUploadById(u.id);
                          toast.success("Post deleted");
                          await qc.invalidateQueries({ queryKey: ["artisan-uploads"] });
                          await qc.invalidateQueries({ queryKey: ["artisan-stats"] });
                        } catch (e: any) {
                          toast.error(e?.message || "Failed to delete post");
                        }
                      }}
                    >Delete</button>
                  </div>
                  <img src={u.thumbnailUrl || u.url} alt={u.title || "Post"} className="aspect-square w-full cursor-pointer object-cover" onClick={() => setViewing(u)} />
                  <div className="p-2 flex items-center justify-between text-xs text-muted-foreground">
                    <span className="line-clamp-1">{u.description || u.title || ""}</span>
                    <span className="inline-flex items-center gap-3">
                      <button
                        type="button"
                        className={cn("inline-flex items-center gap-1 hover:text-rose-600", liked.has(u.id) && "text-rose-600")}
                        onClick={() => toggleLike(u.id)}
                        aria-pressed={liked.has(u.id)}
                        aria-label="Like"
                      >
                        <Heart className="h-3 w-3" />
                        <span>{liked.has(u.id) ? 1 : 0}</span>
                      </button>
                      <button
                        type="button"
                        className="inline-flex items-center gap-1 hover:text-primary"
                        onClick={() => setViewing(u)}
                        aria-label="Comments"
                      >
                        <MessageSquare className="h-3 w-3" />
                        <span>{(commentsMap[u.id]?.length ?? 0)}</span>
                      </button>
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </TabsContent>
          <TabsContent value="videos">
            <div className="mt-4 grid grid-cols-3 gap-1 sm:gap-2 md:gap-3">
              {(!isUploadsLoading && uploads.filter(u => u.type === "video").length === 0) && (
                <div className="col-span-full rounded-md border p-6 text-center text-sm text-muted-foreground">No videos yet.</div>
              )}
              {uploads.filter(u => u.type === "video" && !u.isProfilePhoto).map((u) => (
                <div key={u.id} className="relative overflow-hidden rounded-md border bg-card">
                  <div className="absolute right-2 top-2 flex gap-2">
                    <button
                      type="button"
                      className="rounded-md bg-background/80 px-2 py-1 text-xs shadow"
                      onClick={() => { setEditing(u); setEditTitle(u.title || ""); setEditDesc(u.description || ""); }}
                    >Edit</button>
                    <button
                      type="button"
                      className="rounded-md bg-destructive/90 px-2 py-1 text-xs text-destructive-foreground shadow"
                      onClick={async () => {
                        if (!confirm("Delete this reel?")) return;
                        try {
                          await deleteUploadById(u.id);
                          toast.success("Reel deleted");
                          await qc.invalidateQueries({ queryKey: ["artisan-uploads"] });
                          await qc.invalidateQueries({ queryKey: ["artisan-stats"] });
                        } catch (e: any) {
                          toast.error(e?.message || "Failed to delete reel");
                        }
                      }}
                    >Delete</button>
                  </div>
                  <video muted controls preload="metadata" className="aspect-square w-full cursor-pointer object-cover" onClick={() => setViewing(u)}>
                    <source src={u.url} />
                  </video>
                  <div className="p-2 flex items-center justify-between text-xs text-muted-foreground">
                    <span className="line-clamp-1">{u.description || u.title || ""}</span>
                    <span className="inline-flex items-center gap-3">
                      <button
                        type="button"
                        className={cn("inline-flex items-center gap-1 hover:text-rose-600", liked.has(u.id) && "text-rose-600")}
                        onClick={() => toggleLike(u.id)}
                        aria-pressed={liked.has(u.id)}
                        aria-label="Like"
                      >
                        <Heart className="h-3 w-3" />
                        <span>{liked.has(u.id) ? 1 : 0}</span>
                      </button>
                      <button
                        type="button"
                        className="inline-flex items-center gap-1 hover:text-primary"
                        onClick={() => setViewing(u)}
                        aria-label="Comments"
                      >
                        <MessageSquare className="h-3 w-3" />
                        <span>{(commentsMap[u.id]?.length ?? 0)}</span>
                      </button>
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </TabsContent>
        </Tabs>
      </div>

      <Dialog open={createOpen} onOpenChange={(v) => { if (!v) { setCreateOpen(false); setCreateFile(null); } }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create Post</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <Input value={postCaption} onChange={(e) => setPostCaption(e.target.value)} placeholder="Write a caption..." />
            <div className="flex items-center gap-2">
              <input ref={createMediaInputRef} type="file" accept="image/*,video/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0] || null; setCreateFile(f); }} />
              <Button type="button" variant="outline" onClick={() => createMediaInputRef.current?.click()}>{createFile ? "Change Media" : "Choose Media"}</Button>
              {createFile && (<span className="text-xs text-muted-foreground line-clamp-1">{createFile.name}</span>)}
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => { setCreateOpen(false); setCreateFile(null); }}>Cancel</Button>
            <Button type="button" disabled={!createFile || creating || !apiReady} onClick={async () => {
              if (!createFile) return;
              setCreating(true);
              try {
                await uploadPhoto(createFile, { description: postCaption, purpose: "post" });
                setPostCaption("");
                toast.success("Post created");
                setCreateOpen(false);
                setCreateFile(null);
                await qc.invalidateQueries({ queryKey: ["artisan-uploads"] });
                await qc.invalidateQueries({ queryKey: ["artisan-stats"] });
              } catch (err: any) {
                toast.error(err?.message || "Failed to create post");
              } finally {
                setCreating(false);
              }
            }}>{creating ? "Posting..." : "Post"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!viewing} onOpenChange={(v) => { if (!v) setViewing(null); }}>
        <DialogContent className="sm:max-w-3xl">
          {viewing && (
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="aspect-square overflow-hidden rounded-md border">
                {viewing.type === "photo" ? (
                  <img src={viewing.url} alt={viewing.title || "Post"} className="h-full w-full object-cover" />
                ) : (
                  <video controls className="h-full w-full object-cover"><source src={viewing.url} /></video>
                )}
              </div>
              <div className="flex flex-col">
                <div className="mb-2 text-sm text-muted-foreground">{viewing.title || "Post"}</div>
                <div className="text-sm">{viewing.description || postCaption}</div>
                <div className="mt-2 flex items-center gap-4 text-xs text-muted-foreground">
                  <button
                    type="button"
                    className={cn("inline-flex items-center gap-1 hover:text-rose-600", liked.has(viewing.id) && "text-rose-600")}
                    onClick={() => toggleLike(viewing.id)}
                    aria-pressed={liked.has(viewing.id)}
                    aria-label="Like this post"
                  >
                    <Heart className="h-3 w-3" />
                    <span>{liked.has(viewing.id) ? 1 : 0} likes</span>
                  </button>
                  <span className="inline-flex items-center gap-1"><MessageSquare className="h-3 w-3" /> {(commentsMap[viewing.id]?.length ?? 0)} comments</span>
                </div>
                <div className="mt-3 max-h-56 overflow-auto space-y-2">
                  {(commentsMap[viewing.id] ?? []).map((c) => (
                    <div key={c.id} className="rounded-md border p-2">
                      <div className="text-xs text-muted-foreground">{new Date(c.createdAt).toLocaleString()}</div>
                      <div className="text-sm">{c.text}</div>
                    </div>
                  ))}
                </div>
                <div className="mt-3 flex items-center gap-2">
                  <Input value={commentText} onChange={(e) => setCommentText(e.target.value)} placeholder="Add a comment..." className="flex-1" />
                  <Button type="button" onClick={() => { addComment(viewing.id, commentText); setCommentText(""); }}>Post</Button>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Card className="mt-6 rounded-xl border border-primary/15 bg-card/80 shadow-md">
        <CardHeader><CardTitle>Additional details</CardTitle></CardHeader>
        <CardContent>
          <div className="flex flex-wrap items-center gap-2">
            {skills.length > 0 ? skills.map((s, i) => (<span key={`sk-${i}`} className="inline-block rounded-full border px-2 py-0.5 text-xs">{s}</span>)) : (
              <span className="text-xs text-muted-foreground">Add your skills in Edit profile.</span>
            )}
          </div>
        </CardContent>
      </Card>

      {!API_BASE_URL && (
        <p className="mt-4 text-center text-xs text-muted-foreground">
          Set VITE_API_BASE_URL so the profile loads and saves to your backend.
        </p>
      )}
      <Dialog open={!!editing} onOpenChange={(v) => { if (!v) setEditing(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit post</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <Label className="mb-1 block text-xs">Title</Label>
              <Input value={editTitle} onChange={(e) => setEditTitle(e.target.value)} placeholder="e.g., New vase" />
            </div>
            <div>
              <Label className="mb-1 block text-xs">Caption</Label>
              <Textarea value={editDesc} onChange={(e) => setEditDesc(e.target.value)} placeholder="Write a caption..." rows={4} />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => setEditing(null)}>Cancel</Button>
            <Button type="button" onClick={async () => {
              if (!editing) return;
              try {
                await updateUploadMeta(editing.id, { title: editTitle, description: editDesc });
                toast.success("Post updated");
                setEditing(null);
                await qc.invalidateQueries({ queryKey: ["artisan-uploads"] });
              } catch (e: any) {
                toast.error(e?.message || "Failed to update post");
              }
            }}>Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
