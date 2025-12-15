import { useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Eye, EyeOff } from "lucide-react";
import { Logo } from "@/components/layout/Logo";

const TITLE: Record<string, string> = {
  customer: "Consumer Login",
  seller: "Artisan Login",
};

const API_BASE_URL = (import.meta as any).env?.VITE_API_BASE_URL || "";

const USERS_KEY = "auth_users";
const SESSION_KEY = "auth_session";
function loadUsers(): any[] {
  try { const raw = localStorage.getItem(USERS_KEY); return raw ? JSON.parse(raw) : []; } catch { return []; }
}
function saveUsers(list: any[]) {
  try { localStorage.setItem(USERS_KEY, JSON.stringify(list)); } catch {}
}
function setSession(u: any) {
  try { localStorage.setItem(SESSION_KEY, JSON.stringify({ id: u.id, role: u.role, username: u.username, email: u.email, name: u.name })); } catch {}
  try { window.dispatchEvent(new CustomEvent("session_updated")); } catch {}
}
function normalizeRole(r: any): "seller" | "customer" {
  const v = String(r || "").toLowerCase();
  if (v === "artisan" || v === "seller") return "seller";
  if (v === "consumer" || v === "customer") return "customer";
  return "customer";
}

export default function RoleLogin() {
  const { role } = useParams();
  const navigate = useNavigate();

  const heading = useMemo(() => (role && TITLE[role] ? TITLE[role] : null), [role]);

  if (!heading) {
    navigate("/", { replace: true });
    return null;
  }


  const [tab, setTab] = useState<"login" | "signup">("login");
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [showSignupPassword, setShowSignupPassword] = useState(false);
  const [showSignupConfirm, setShowSignupConfirm] = useState(false);

  return (
    <div className="mx-auto max-w-md">
      <Card className="overflow-hidden border backdrop-blur bg-card/65">
        <div className="h-1 w-full bg-gradient-to-r from-amber-500 via-rose-500 to-emerald-500" />
        <CardHeader className="text-center space-y-2">
          <div className="flex justify-center"><Logo showTagline /></div>
          <CardTitle className="text-base text-muted-foreground">{heading}</CardTitle>
        </CardHeader>
        <CardContent>
          <Tabs value={tab} onValueChange={(v) => setTab(v as any)} className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="login">Log in</TabsTrigger>
              <TabsTrigger value="signup">Sign up</TabsTrigger>
            </TabsList>
            <TabsContent value="login">
              <form
                className="mt-4 space-y-4"
                onSubmit={(e) => {
                  e.preventDefault();
                  const fd = new FormData(e.currentTarget as HTMLFormElement);
                  const identifier = String(fd.get("identifier") || "").trim();
                  const password = String(fd.get("password") || "").trim();

                  if (API_BASE_URL) {
                    const user = { id: Date.now(), name: identifier, username: identifier, email: identifier.includes("@") ? identifier : `${identifier}@example.com`, role: role === "seller" ? "seller" : "customer" };
                    setSession(user);
                    // Redirect to cosmos-den home page
                  // Redirect to cosmos-den home page
                  window.location.href = "/client/App.tsx";
                    return;
                  }

                  const users = loadUsers();
                  const user = users.find((u) => u && (String(u.username || "").toLowerCase() === identifier.toLowerCase() || String(u.email || "").toLowerCase() === identifier.toLowerCase()));
                  if (!user) {
                    toast.error("Account not found. Please sign up.");
                    setTab("signup");
                    return;
                  }
                  if (user.password !== password) {
                    toast.error("Incorrect password");
                    return;
                  }
                  const r = normalizeRole(user.role);
                  setSession({ ...user, role: r });
                  // Redirect to cosmos-den home page
                    window.location.href = "/client/App.tsx";
                }}
              >
                <div>
                  <label className="mb-1 block text-xs font-medium text-muted-foreground">Username or Email</label>
                  <Input name="identifier" type="text" required placeholder="yourname or you@example.com" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-muted-foreground">Password</label>
                  <div className="relative">
                    <Input name="password" type={showLoginPassword ? "text" : "password"} required placeholder="••••••••" className="pr-10" />
                    <button
                      type="button"
                      className="absolute inset-y-0 right-0 flex items-center px-2 text-muted-foreground hover:text-foreground"
                      onClick={() => setShowLoginPassword((v) => !v)}
                      aria-label={showLoginPassword ? "Hide password" : "Show password"}
                    >
                      {showLoginPassword ? (<EyeOff className="h-4 w-4" />) : (<Eye className="h-4 w-4" />)}
                    </button>
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <label className="inline-flex items-center gap-2 text-xs text-muted-foreground">
                    <input type="checkbox" name="remember" className="h-4 w-4 accent-[hsl(var(--primary))]" />
                    Remember me
                  </label>
                  <a href="#" className="text-xs text-primary underline">Forgot password?</a>
                </div>
                <div className="flex items-center justify-between pt-2">
                  <Button type="button" variant="ghost" onClick={() => navigate(-1)}>
                    Back
                  </Button>
                  <Button type="submit" className="shadow-sm">Log in</Button>
                </div>
              </form>

            </TabsContent>
            <TabsContent value="signup">
              <form
                className="mt-4 space-y-4"
                onSubmit={(e) => {
                  e.preventDefault();
                  const fd = new FormData(e.currentTarget as HTMLFormElement);
                  const name = String(fd.get("name") || "").trim();
                  const username = String(fd.get("username") || "").trim();
                  const email = String(fd.get("email") || "").trim();
                  const password = String(fd.get("password") || "").trim();
                  const confirm = String(fd.get("confirm") || "").trim();
                  if (password !== confirm) {
                    toast.error("Passwords do not match");
                    return;
                  }

                  if (API_BASE_URL) {
                    const user = { id: Date.now(), name, username, email, role: role === "seller" ? "seller" : "customer" };
                    setSession(user);
                    // Redirect to cosmos-den home page
                      window.location.href = "/client/App.tsx";
                    return;
                  }

                  const users = loadUsers();
                  if (users.some(u => String(u.username).toLowerCase() === username.toLowerCase())) { toast.error("Username already taken"); return; }
                  if (users.some(u => String(u.email).toLowerCase() === email.toLowerCase())) { toast.error("Email already registered"); return; }
                  const user = { id: Date.now(), name, username, email, password, role: role === "seller" ? "seller" : "customer" };
                  saveUsers([user, ...users]);
                  setSession(user);
                  // Redirect to cosmos-den home page
                    window.location.href = "/client/App.tsx";
                }}
              >
                <div>
                  <label className="mb-1 block text-xs font-medium text-muted-foreground">Full name</label>
                  <Input name="name" type="text" required placeholder="Jane Doe" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-muted-foreground">Username</label>
                  <Input name="username" type="text" required placeholder="jane_doe" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-muted-foreground">Email</label>
                  <Input name="email" type="email" required placeholder="you@example.com" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-muted-foreground">Password</label>
                  <div className="relative">
                    <Input name="password" type={showSignupPassword ? "text" : "password"} required placeholder="••••••••" className="pr-10" />
                    <button
                      type="button"
                      className="absolute inset-y-0 right-0 flex items-center px-2 text-muted-foreground hover:text-foreground"
                      onClick={() => setShowSignupPassword((v) => !v)}
                      aria-label={showSignupPassword ? "Hide password" : "Show password"}
                    >
                      {showSignupPassword ? (<EyeOff className="h-4 w-4" />) : (<Eye className="h-4 w-4" />)}
                    </button>
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-muted-foreground">Confirm password</label>
                  <div className="relative">
                    <Input name="confirm" type={showSignupConfirm ? "text" : "password"} required placeholder="••••••••" className="pr-10" />
                    <button
                      type="button"
                      className="absolute inset-y-0 right-0 flex items-center px-2 text-muted-foreground hover:text-foreground"
                      onClick={() => setShowSignupConfirm((v) => !v)}
                      aria-label={showSignupConfirm ? "Hide password" : "Show password"}
                    >
                      {showSignupConfirm ? (<EyeOff className="h-4 w-4" />) : (<Eye className="h-4 w-4" />)}
                    </button>
                  </div>
                </div>
                <div className="flex items-center justify-between pt-2">
                  <Button type="button" variant="ghost" onClick={() => navigate(-1)}>
                    Back
                  </Button>
                  <Button type="submit">Create account</Button>
                </div>
              </form>

            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}
