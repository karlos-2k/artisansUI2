import { useEffect, useMemo, useRef, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { Plus, Mail, X, Package, Heart, CreditCard, Shield, ChevronRight, MapPin, Gift, Crown, Bell, Users, MonitorSmartphone, MessageSquare } from "lucide-react";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useNavigate } from "react-router-dom";
const API_BASE_URL = (import.meta as any).env?.VITE_API_BASE_URL || "";

interface ConsumerProfile {
  id?: number | null;
  name: string;
  username: string;
  email: string;
  bio?: string;
  photoUrl?: string;
  createdAt?: string | null;
}

type ItemCategory = "liked" | "purchased" | "viewed" | "cart";

interface UserItem {
  id: number;
  url: string;
  title?: string | null;
  createdAt: string;
  category: ItemCategory;
}

interface Address {
  id: number;
  name: string;
  line1: string;
  line2?: string | null;
  city: string;
  state: string;
  zip: string;
  country: string;
  phone?: string | null;
  isDefault?: boolean | null;
}

interface PaymentMethod {
  id: number;
  label: string;
  type: "card" | "upi" | "paypal" | "bank";
  last4?: string | null;
}

const LS_KEY = "consumer_profile";
const LS_ITEMS = "consumer_items";
const LS_ADDRESSES = "consumer_addresses";
const LS_PAYMENTS = "consumer_payments";

function loadLocalProfile(): ConsumerProfile {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (raw) return JSON.parse(raw) as ConsumerProfile;
  } catch {}
  return { id: 1, name: "", username: "", email: "", bio: "", photoUrl: "", createdAt: new Date().toISOString() };
}

function saveLocalProfile(p: ConsumerProfile) {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(p));
  } catch {}
}

function loadItems(): UserItem[] {
  try {
    const raw = localStorage.getItem(LS_ITEMS);
    if (raw) return JSON.parse(raw) as UserItem[];
  } catch {}
  return [];
}
function saveItems(list: UserItem[]) {
  try { localStorage.setItem(LS_ITEMS, JSON.stringify(list)); } catch {}
}
function loadAddresses(): Address[] {
  try {
    const raw = localStorage.getItem(LS_ADDRESSES);
    if (raw) return JSON.parse(raw) as Address[];
  } catch {}
  return [];
}
function saveAddresses(list: Address[]) {
  try { localStorage.setItem(LS_ADDRESSES, JSON.stringify(list)); } catch {}
}
function loadPayments(): PaymentMethod[] {
  try {
    const raw = localStorage.getItem(LS_PAYMENTS);
    if (raw) return JSON.parse(raw) as PaymentMethod[];
  } catch {}
  return [];
}
function savePayments(list: PaymentMethod[]) {
  try { localStorage.setItem(LS_PAYMENTS, JSON.stringify(list)); } catch {}
}

function normalizeRole(r: any): "seller" | "customer" {
  const v = String(r || "").toLowerCase();
  if (v === "artisan" || v === "seller") return "seller";
  if (v === "consumer" || v === "customer") return "customer";
  return "customer";
}

export default function UserProfile() {
  const navigate = useNavigate();
  const [profile, setProfile] = useState<ConsumerProfile>(() => loadLocalProfile());
  const [name, setName] = useState(profile.name);
  const [username, setUsername] = useState(profile.username);
  const [email, setEmail] = useState(profile.email);
  const [bio, setBio] = useState(profile.bio || "");
  const [photoUrl, setPhotoUrl] = useState(profile.photoUrl || "");
  const [createdAt] = useState<string | null>(profile.createdAt || null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const [items, setItems] = useState<UserItem[]>(() => loadItems());
  const [addresses, setAddresses] = useState<Address[]>(() => loadAddresses());
  const [payments, setPayments] = useState<PaymentMethod[]>(() => loadPayments());
  const [activeTab, setActiveTab] = useState<ItemCategory>("liked");

  const [addOpen, setAddOpen] = useState(false);
  const [addType, setAddType] = useState<"address" | "payment">("address");
  const [addrName, setAddrName] = useState("");
  const [addrLine1, setAddrLine1] = useState("");
  const [addrLine2, setAddrLine2] = useState("");
  const [addrCity, setAddrCity] = useState("");
  const [addrState, setAddrState] = useState("");
  const [addrZip, setAddrZip] = useState("");
  const [addrCountry, setAddrCountry] = useState("");
  const [addrPhone, setAddrPhone] = useState("");

  const [pmLabel, setPmLabel] = useState("");
  const [pmType, setPmType] = useState<PaymentMethod["type"]>("card");
  const [pmLast4, setPmLast4] = useState("");

  // Communication preferences (local only)
  function loadPrefs(): { email: boolean; sms: boolean } {
    try { const raw = localStorage.getItem("consumer_prefs"); if (raw) return JSON.parse(raw); } catch {}
    return { email: true, sms: false };
  }
  function savePrefs(p: { email: boolean; sms: boolean }) {
    try { localStorage.setItem("consumer_prefs", JSON.stringify(p)); } catch {}
  }
  const [prefs, setPrefs] = useState<{ email: boolean; sms: boolean }>(() => loadPrefs());

  useEffect(() => {
    if (!API_BASE_URL) {
      try {
        const raw = localStorage.getItem("auth_session");
        const s = raw ? JSON.parse(raw) : null;
        if (!s || normalizeRole(s.role) !== "customer") {
          navigate("/login/customer", { replace: true });
          return;
        }
      } catch {
        navigate("/login/customer", { replace: true });
        return;
      }
    }
    setName(profile.name);
    setUsername(profile.username);
    setEmail(profile.email);
    setBio(profile.bio || "");
    setPhotoUrl(profile.photoUrl || "");
  }, [profile, navigate]);

  const changed = useMemo(() => {
    return (
      name !== (profile.name || "") ||
      username !== (profile.username || "") ||
      email !== (profile.email || "") ||
      bio !== (profile.bio || "") ||
      photoUrl !== (profile.photoUrl || "")
    );
  }, [name, username, email, bio, photoUrl, profile]);

  const onPickPhoto = () => fileRef.current?.click();
  const onRemovePhoto = () => setPhotoUrl("");

  const onFileChange: React.ChangeEventHandler<HTMLInputElement> = async (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    try {
      const reader = new FileReader();
      reader.onload = () => {
        setPhotoUrl(String(reader.result || ""));
      };
      reader.readAsDataURL(f);
    } finally {
      e.currentTarget.value = "";
    }
  };

  function logout() {
    try { localStorage.removeItem("auth_session"); } catch {}
    navigate("/login/customer", { replace: true });
  }

  return (
    <div className="mx-auto max-w-3xl">
      <Card className="relative overflow-hidden rounded-xl border border-primary/15 backdrop-blur bg-card/80 shadow-md">
        <CardContent className="p-6">
          <div className="flex flex-col sm:flex-row sm:items-center gap-6">
            <div className="flex flex-col items-center">
              <div className="relative group" role="button" tabIndex={0} onClick={onPickPhoto} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onPickPhoto(); } }} aria-label="Change profile photo">
                <img
                  src={photoUrl || "/placeholder.svg"}
                  alt="Profile"
                  className={cn("h-28 w-28 rounded-full object-cover ring-2 ring-primary/60 shadow-lg", !photoUrl && "opacity-70")}
                  onError={(e) => { (e.currentTarget as HTMLImageElement).src = "/placeholder.svg"; }}
                />
                <div className="absolute inset-0 hidden items-center justify-center rounded-full bg-primary/25 text-xs text-white group-hover:flex">Change</div>
                {photoUrl && (
                  <button type="button" className="absolute -bottom-1 -right-1 flex h-7 w-7 items-center justify-center rounded-full bg-background/90 text-foreground ring-1 ring-border shadow" onClick={(e) => { e.stopPropagation(); onRemovePhoto(); }} aria-label="Remove profile photo">
                    <X className="h-4 w-4" />
                  </button>
                )}
                <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={onFileChange} />
              </div>
            </div>
            <div className="flex-1">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="text-2xl font-bold tracking-tight text-foreground">Your Account</h2>
                  <div className="text-sm text-muted-foreground">Hello, {name || "there"}{email ? ` — ${email}` : ""}</div>
                  {bio && (<p className="mt-1 text-sm text-muted-foreground max-w-prose">{bio}</p>)}
                  {createdAt && (
                    <p className="mt-2 text-xs text-muted-foreground">Joined on {new Date(createdAt).toLocaleDateString()}</p>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {email && (
                    <Button asChild variant="outline" size="sm"><a href={`mailto:${email}`}><Mail className="mr-1 h-3 w-3" />Contact</a></Button>
                  )}
                  <Button asChild variant="outline" size="sm"><a href="#edit-profile">Edit Profile</a></Button>
                  <Button asChild size="sm"><a href="/orders">View Orders</a></Button>
                  <Button asChild size="sm" variant="secondary"><a href="/wishlist">View Wishlist</a></Button>
                  <Button type="button" variant="destructive" size="sm" onClick={logout}>Log out</Button>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <Card className="hover:shadow-md transition">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2"><Package className="h-4 w-4" /> Your Orders</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-3">Track, return, or buy things again.</p>
            <div className="flex items-center justify-between">
              <span className="text-sm"><strong>{items.filter(i => i.category === "purchased").length}</strong> orders</span>
              <Button size="sm" variant="outline" onClick={() => { setActiveTab("purchased"); document.getElementById("items-section")?.scrollIntoView({ behavior: "smooth", block: "start" }); }}>Manage <ChevronRight className="ml-1 h-4 w-4" /></Button>
            </div>
          </CardContent>
        </Card>
        <Card className="hover:shadow-md transition">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2"><Heart className="h-4 w-4" /> Wishlist</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-3">View, move to cart, or share.</p>
            <div className="flex items-center justify-between">
              <span className="text-sm"><strong>{items.filter(i => i.category === "liked").length}</strong> items</span>
              <Button size="sm" variant="outline" onClick={() => { setActiveTab("liked"); document.getElementById("items-section")?.scrollIntoView({ behavior: "smooth", block: "start" }); }}>Open <ChevronRight className="ml-1 h-4 w-4" /></Button>
            </div>
          </CardContent>
        </Card>
        <Card className="hover:shadow-md transition">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2"><MapPin className="h-4 w-4" /> Your Addresses</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-3">Edit, remove, or set default.</p>
            <div className="flex items-center justify-between">
              <span className="text-sm"><strong>{addresses.length}</strong> saved</span>
              <Button size="sm" variant="outline" onClick={() => { document.getElementById("addresses-section")?.scrollIntoView({ behavior: "smooth", block: "start" }); }}>Manage <ChevronRight className="ml-1 h-4 w-4" /></Button>
            </div>
          </CardContent>
        </Card>
        <Card className="hover:shadow-md transition">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2"><CreditCard className="h-4 w-4" /> Payment options</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-3">Cards, UPI, PayPal, bank.</p>
            <div className="flex items-center justify-between">
              <span className="text-sm"><strong>{payments.length}</strong> saved</span>
              <Button size="sm" variant="outline" onClick={() => { document.getElementById("payments-section")?.scrollIntoView({ behavior: "smooth", block: "start" }); }}>Manage <ChevronRight className="ml-1 h-4 w-4" /></Button>
            </div>
          </CardContent>
        </Card>
        <Card className="hover:shadow-md transition">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2"><Shield className="h-4 w-4" /> Login & security</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-3">Manage sign-in and privacy.</p>
            <div className="flex items-center justify-between">
              <span className="text-sm">Signed in as <strong>{username || email || name || "you"}</strong></span>
              <Button size="sm" variant="destructive" onClick={logout}>Log out</Button>
            </div>
          </CardContent>
        </Card>
        <Card className="hover:shadow-md transition">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2"><Crown className="h-4 w-4" /> Your Memberships</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-3">Manage your plans and renewals.</p>
            <div className="flex items-center justify-between">
              <span className="text-sm">No active memberships</span>
              <Button size="sm" variant="outline" onClick={() => { document.getElementById("membership-section")?.scrollIntoView({ behavior: "smooth", block: "start" }); }}>Open <ChevronRight className="ml-1 h-4 w-4" /></Button>
            </div>
          </CardContent>
        </Card>
        <Card className="hover:shadow-md transition">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2"><Gift className="h-4 w-4" /> Gift Cards</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-3">View balance and redeem codes.</p>
            <div className="flex items-center justify-between">
              <span className="text-sm">Balance: <strong>₹0</strong></span>
              <Button size="sm" variant="outline" onClick={() => { document.getElementById("giftcards-section")?.scrollIntoView({ behavior: "smooth", block: "start" }); }}>Manage <ChevronRight className="ml-1 h-4 w-4" /></Button>
            </div>
          </CardContent>
        </Card>
        <Card className="hover:shadow-md transition">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2"><Bell className="h-4 w-4" /> Communication preferences</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-3">Email/SMS alerts and marketing.</p>
            <div className="flex items-center justify-between">
              <span className="text-sm">Preferences</span>
              <Button size="sm" variant="outline" onClick={() => { document.getElementById("contact-section")?.scrollIntoView({ behavior: "smooth", block: "start" }); }}>Edit <ChevronRight className="ml-1 h-4 w-4" /></Button>
            </div>
          </CardContent>
        </Card>
        <Card className="hover:shadow-md transition">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2"><MonitorSmartphone className="h-4 w-4" /> Digital content & devices</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-3">Manage your devices and content.</p>
            <div className="flex items-center justify-between">
              <span className="text-sm">0 devices</span>
              <Button size="sm" variant="outline" onClick={() => { document.getElementById("devices-section")?.scrollIntoView({ behavior: "smooth", block: "start" }); }}>Open <ChevronRight className="ml-1 h-4 w-4" /></Button>
            </div>
          </CardContent>
        </Card>
        <Card className="hover:shadow-md transition">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2"><Users className="h-4 w-4" /> Your Profiles</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-3">Profiles and household.</p>
            <div className="flex items-center justify-between">
              <span className="text-sm">{name || "Your"} profile</span>
              <Button size="sm" variant="outline" onClick={() => { document.getElementById("profiles-section")?.scrollIntoView({ behavior: "smooth", block: "start" }); }}>Manage <ChevronRight className="ml-1 h-4 w-4" /></Button>
            </div>
          </CardContent>
        </Card>
        <Card className="hover:shadow-md transition">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2"><MessageSquare className="h-4 w-4" /> Your Messages</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-3">Notifications and chats.</p>
            <div className="flex items-center justify-between">
              <span className="text-sm">No messages</span>
              <Button size="sm" variant="outline" onClick={() => { document.getElementById("messages-section")?.scrollIntoView({ behavior: "smooth", block: "start" }); }}>Open <ChevronRight className="ml-1 h-4 w-4" /></Button>
            </div>
          </CardContent>
        </Card>
        <Card className="hover:shadow-md transition">
          <CardHeader>
            <CardTitle className="text-base">Profile Settings</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-3">Name, username, photo, bio.</p>
            <div className="flex items-center justify-between">
              <span className="text-sm">Update your details</span>
              <Button size="sm" variant="outline" onClick={() => { document.getElementById("edit-profile")?.scrollIntoView({ behavior: "smooth", block: "start" }); }}>Edit <ChevronRight className="ml-1 h-4 w-4" /></Button>
            </div>
          </CardContent>
        </Card>
      </div>

      <div id="items-section" className="mt-6">
        <Tabs defaultValue="liked" value={activeTab} onValueChange={(v) => setActiveTab(v as ItemCategory)} className="w-full">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="liked">Liked</TabsTrigger>
            <TabsTrigger value="purchased">Purchased</TabsTrigger>
            <TabsTrigger value="viewed">Viewed</TabsTrigger>
            <TabsTrigger value="cart">Cart</TabsTrigger>
          </TabsList>
          {(["liked","purchased","viewed","cart"] as ItemCategory[]).map((cat) => (
            <TabsContent key={cat} value={cat}>
              <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 gap-2 sm:gap-3">
                {items.filter(i => i.category === cat).length === 0 && (
                  <div className="col-span-full rounded-md border p-6 text-center text-sm text-muted-foreground">No items.</div>
                )}
                {items.filter(i => i.category === cat).map((it) => (
                  <div key={it.id} className="relative overflow-hidden rounded-md border bg-card">
                    <img src={it.url} alt={it.title || "Item"} className="aspect-square w-full object-cover" />
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/50 to-transparent p-2 text-xs text-white line-clamp-1">{it.title || ""}</div>
                  </div>
                ))}
              </div>
            </TabsContent>
          ))}
        </Tabs>
      </div>

      <Card className="mt-6 rounded-xl border border-primary/15 bg-card/80 shadow-md" id="edit-profile">
        <CardHeader><CardTitle>Edit profile</CardTitle></CardHeader>
        <CardContent>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label className="mb-1 block text-xs font-medium text-muted-foreground">Name</Label>
              <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g., John Doe" />
            </div>
            <div>
              <Label className="mb-1 block text-xs font-medium text-muted-foreground">Username</Label>
              <Input value={username} onChange={(e) => setUsername(e.target.value)} placeholder="e.g., johnd" />
            </div>
            <div className="sm:col-span-2">
              <Label className="mb-1 block text-xs font-medium text-muted-foreground">Email</Label>
              <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@example.com" />
            </div>
            <div className="sm:col-span-2">
              <Label className="mb-1 block text-xs font-medium text-muted-foreground">Bio</Label>
              <Textarea rows={5} value={bio} onChange={(e) => setBio(e.target.value)} placeholder="Tell others about your interests, preferences, and favorite artisans." />
            </div>
            <div className="sm:col-span-2 flex items-center justify-end gap-2">
              <Button type="button" variant="ghost" onClick={() => { setProfile(loadLocalProfile()); }} disabled={!changed}>Reset</Button>
              <Button type="button" onClick={() => { const next: ConsumerProfile = { ...profile, name, username, email, bio, photoUrl, createdAt: profile.createdAt || new Date().toISOString() }; saveLocalProfile(next); setProfile(next); }}>Save profile</Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="mt-6 rounded-xl border border-primary/15 bg-card/80 shadow-md">
        <CardHeader><CardTitle>Account</CardTitle></CardHeader>
        <CardContent>
          <p className="text-xs text-muted-foreground">Profile data is stored locally for now. We will connect it to your backend later.</p>
        </CardContent>
      </Card>

      <Card id="addresses-section" className="mt-6 rounded-xl border border-primary/15 bg-card/80 shadow-md">
        <CardHeader><CardTitle>Addresses</CardTitle></CardHeader>
        <CardContent>
          <div className="mb-3">
            <Button size="sm" variant="outline" onClick={() => { setAddType("address"); setAddOpen(true); }}>Add Address</Button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {addresses.length === 0 && (
              <div className="col-span-full rounded-md border p-4 text-sm text-muted-foreground">No saved addresses.</div>
            )}
            {addresses.map((a) => (
              <div key={a.id} className="rounded-md border p-3 bg-card">
                <div className="text-sm font-medium">{a.name}</div>
                <div className="text-xs text-muted-foreground">
                  <div>{a.line1}{a.line2 ? `, ${a.line2}` : ""}</div>
                  <div>{a.city}, {a.state} {a.zip}</div>
                  <div>{a.country}</div>
                  {a.phone && (<div>{a.phone}</div>)}
                </div>
                <div className="mt-2 flex items-center gap-2">
                  <Button size="sm" variant="outline" onClick={() => {
                    setAddType("address");
                    setAddrName(a.name); setAddrLine1(a.line1); setAddrLine2(a.line2 || ""); setAddrCity(a.city); setAddrState(a.state); setAddrZip(a.zip); setAddrCountry(a.country); setAddrPhone(a.phone || "");
                    setAddOpen(true);
                    // On save, we will replace by id
                  }}>Edit</Button>
                  <Button size="sm" variant="destructive" onClick={() => {
                    const next = addresses.filter(x => x.id !== a.id);
                    setAddresses(next);
                    saveAddresses(next);
                  }}>Remove</Button>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card id="payments-section" className="mt-6 rounded-xl border border-primary/15 bg-card/80 shadow-md">
        <CardHeader><CardTitle>Payment methods</CardTitle></CardHeader>
        <CardContent>
          <div className="mb-3">
            <Button size="sm" variant="outline" onClick={() => { setAddType("payment"); setAddOpen(true); }}>Add Payment Method</Button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {payments.length === 0 && (
              <div className="col-span-full rounded-md border p-4 text-sm text-muted-foreground">No saved payment methods.</div>
            )}
            {payments.map((p) => (
              <div key={p.id} className="rounded-md border p-3 bg-card">
                <div className="text-sm font-medium">{p.label}</div>
                <div className="text-xs text-muted-foreground capitalize">{p.type}{p.last4 ? ` • • • • ${p.last4}` : ""}</div>
                <div className="mt-2 flex items-center gap-2">
                  <Button size="sm" variant="outline" onClick={() => {
                    setAddType("payment"); setPmLabel(p.label); setPmType(p.type); setPmLast4(p.last4 || ""); setAddOpen(true);
                  }}>Edit</Button>
                  <Button size="sm" variant="destructive" onClick={() => {
                    const next = payments.filter(x => x.id !== p.id);
                    setPayments(next);
                    savePayments(next);
                  }}>Remove</Button>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card id="membership-section" className="mt-6 rounded-xl border border-primary/15 bg-card/80 shadow-md">
        <CardHeader><CardTitle>Memberships & Subscriptions</CardTitle></CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">No active memberships.</p>
        </CardContent>
      </Card>

      <Card id="giftcards-section" className="mt-6 rounded-xl border border-primary/15 bg-card/80 shadow-md">
        <CardHeader><CardTitle>Gift Cards</CardTitle></CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">You have no gift cards saved.</p>
        </CardContent>
      </Card>

      <Card id="contact-section" className="mt-6 rounded-xl border border-primary/15 bg-card/80 shadow-md">
        <CardHeader><CardTitle>Contact Preferences</CardTitle></CardHeader>
        <CardContent>
          <div className="flex items-center justify-between py-2">
            <div>
              <div className="text-sm font-medium">Email notifications</div>
              <div className="text-xs text-muted-foreground">Order updates, recommendations</div>
            </div>
            <div>
              <input type="checkbox" checked={prefs.email} onChange={(e) => { const next = { ...prefs, email: e.target.checked }; setPrefs(next); savePrefs(next); }} aria-label="Email notifications" />
            </div>
          </div>
          <div className="flex items-center justify-between py-2">
            <div>
              <div className="text-sm font-medium">SMS alerts</div>
              <div className="text-xs text-muted-foreground">Delivery status, offers</div>
            </div>
            <div>
              <input type="checkbox" checked={prefs.sms} onChange={(e) => { const next = { ...prefs, sms: e.target.checked }; setPrefs(next); savePrefs(next); }} aria-label="SMS alerts" />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card id="devices-section" className="mt-6 rounded-xl border border-primary/15 bg-card/80 shadow-md">
        <CardHeader><CardTitle>Digital Content & Devices</CardTitle></CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">No devices linked.</p>
        </CardContent>
      </Card>

      <Card id="profiles-section" className="mt-6 rounded-xl border border-primary/15 bg-card/80 shadow-md">
        <CardHeader><CardTitle>Your Profiles</CardTitle></CardHeader>
        <CardContent>
          <div className="text-sm">Primary profile: <strong>{name || "Your profile"}</strong> ({username || email})</div>
          <div className="mt-2"><Button size="sm" variant="outline" onClick={() => { document.getElementById("edit-profile")?.scrollIntoView({ behavior: "smooth", block: "start" }); }}>Edit profile</Button></div>
        </CardContent>
      </Card>

      <Card id="messages-section" className="mt-6 rounded-xl border border-primary/15 bg-card/80 shadow-md">
        <CardHeader><CardTitle>Your Messages</CardTitle></CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">No messages.</p>
        </CardContent>
      </Card>

      <Button type="button" className="fixed bottom-5 right-5 z-40 h-12 w-12 rounded-full shadow-lg p-0 bg-primary text-primary-foreground hover:opacity-90" onClick={() => { setAddType("address"); setAddOpen(true); }} aria-label="Add address or payment">
        <Plus className="h-5 w-5" />
      </Button>

      <Dialog open={addOpen} onOpenChange={(v) => { setAddOpen(v); if (!v) { setAddrName(""); setAddrLine1(""); setAddrLine2(""); setAddrCity(""); setAddrState(""); setAddrZip(""); setAddrCountry(""); setAddrPhone(""); setPmLabel(""); setPmType("card"); setPmLast4(""); } }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{addType === "address" ? "Add Address" : "Add Payment Method"}</DialogTitle>
          </DialogHeader>
          {addType === "address" ? (
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2"><Label className="mb-1 block text-xs">Full name</Label><Input value={addrName} onChange={(e) => setAddrName(e.target.value)} placeholder="e.g., Jane Doe" /></div>
              <div className="sm:col-span-2"><Label className="mb-1 block text-xs">Address line 1</Label><Input value={addrLine1} onChange={(e) => setAddrLine1(e.target.value)} placeholder="House no., street" /></div>
              <div className="sm:col-span-2"><Label className="mb-1 block text-xs">Address line 2</Label><Input value={addrLine2} onChange={(e) => setAddrLine2(e.target.value)} placeholder="Apartment, suite (optional)" /></div>
              <div><Label className="mb-1 block text-xs">City</Label><Input value={addrCity} onChange={(e) => setAddrCity(e.target.value)} placeholder="City" /></div>
              <div><Label className="mb-1 block text-xs">State</Label><Input value={addrState} onChange={(e) => setAddrState(e.target.value)} placeholder="State" /></div>
              <div><Label className="mb-1 block text-xs">ZIP</Label><Input value={addrZip} onChange={(e) => setAddrZip(e.target.value)} placeholder="Postal code" /></div>
              <div><Label className="mb-1 block text-xs">Country</Label><Input value={addrCountry} onChange={(e) => setAddrCountry(e.target.value)} placeholder="Country" /></div>
              <div className="sm:col-span-2"><Label className="mb-1 block text-xs">Phone</Label><Input value={addrPhone} onChange={(e) => setAddrPhone(e.target.value)} placeholder="Phone (optional)" /></div>
          </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2"><Label className="mb-1 block text-xs">Label</Label><Input value={pmLabel} onChange={(e) => setPmLabel(e.target.value)} placeholder="e.g., Visa, UPI, PayPal" /></div>
              <div><Label className="mb-1 block text-xs">Type</Label><Input value={pmType} onChange={(e) => setPmType(e.target.value as PaymentMethod["type"])} placeholder="card | upi | paypal | bank" /></div>
              <div><Label className="mb-1 block text-xs">Last 4 (if card)</Label><Input value={pmLast4} onChange={(e) => setPmLast4(e.target.value)} placeholder="1234" /></div>
            </div>
          )}
          <DialogFooter>
            <div className="mr-auto flex items-center gap-2 text-xs text-muted-foreground">
              <Button type="button" size="sm" variant="outline" onClick={() => setAddType(addType === "address" ? "payment" : "address")}>{addType === "address" ? "Switch to Payment" : "Switch to Address"}</Button>
            </div>
            <Button type="button" variant="ghost" onClick={() => setAddOpen(false)}>Cancel</Button>
            <Button type="button" onClick={() => {
              if (addType === "address") {
                const item: Address = { id: Date.now(), name: addrName, line1: addrLine1, line2: addrLine2, city: addrCity, state: addrState, zip: addrZip, country: addrCountry, phone: addrPhone };
                const next = [item, ...addresses];
                setAddresses(next); saveAddresses(next);
                setAddOpen(false);
              } else {
                const item: PaymentMethod = { id: Date.now(), label: pmLabel, type: pmType, last4: pmLast4 };
                const next = [item, ...payments];
                setPayments(next); savePayments(next);
                setAddOpen(false);
              }
            }}>Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
