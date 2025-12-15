import { cn } from "@/lib/utils";
import { ShoppingCart } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Logo } from "./Logo";

const CART_KEY = "cart_items";
function getCartCount(): number {
  try { const raw = localStorage.getItem(CART_KEY); const arr = raw ? JSON.parse(raw) : []; return Array.isArray(arr) ? arr.reduce((s, x) => s + (x.qty || 0), 0) : 0; } catch { return 0; }
}

function normalizeRole(r: any): "seller" | "customer" | "" {
  const v = String(r || "").toLowerCase();
  if (v === "artisan" || v === "seller") return "seller";
  if (v === "consumer" || v === "customer") return "customer";
  return "";
}

export function Header({ className }: { className?: string }) {
  const navigate = useNavigate();
  const [count, setCount] = useState(0);
  const [session, setSession] = useState<any>(null);
  useEffect(() => {
    const read = () => {
      try { const raw = localStorage.getItem("auth_session"); setSession(raw ? JSON.parse(raw) : null); } catch { setSession(null); }
      setCount(getCartCount());
    };
    read();
    const onStorage = () => read();
    const onCustom = () => read();
    window.addEventListener("storage", onStorage);
    window.addEventListener("cart_updated" as any, onCustom);
    window.addEventListener("session_updated" as any, onCustom);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("cart_updated" as any, onCustom);
      window.removeEventListener("session_updated" as any, onCustom);
    };
  }, []);
  const role = useMemo(() => normalizeRole(session?.role), [session?.role]);

  return (
    <header
      className={cn(
        "sticky top-0 z-30 w-full border-b bg-background/70 backdrop-blur",
        className,
      )}
    >
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4 sm:h-16 sm:px-6 lg:px-8">
        <Link to="/" aria-label="MAVIX home" className="flex items-center">
          <Logo showTagline className="hidden sm:flex" />
          <Logo showTagline={false} compact className="sm:hidden" />
        </Link>
        <nav className="hidden md:flex items-center gap-6 text-sm">
          <Link to="/" className="hover:underline">Home</Link>
          <Link to="/products" className="hover:underline">All Products</Link>
        </nav>
        <div className="flex items-center gap-4">
          <div className="hidden text-xs text-muted-foreground sm:block">
            Handcrafted goods, modern shopping
          </div>
          {role === "customer" && (
            <Link to="/cart" className="relative inline-flex h-9 w-9 items-center justify-center rounded-md border bg-background">
              <ShoppingCart className="h-4 w-4" />
              {count > 0 && (
                <span className="absolute -right-1 -top-1 inline-flex h-5 min-w-[1.25rem] items-center justify-center rounded-full bg-primary px-1 text-[10px] font-medium text-primary-foreground">{count}</span>
              )}
            </Link>
          )}
          {/* Auth actions */}
          {(!role) && (
            <Link to="/" className="inline-flex h-9 items-center justify-center rounded-md border bg-primary px-3 text-sm font-medium text-primary-foreground hover:opacity-90">Login</Link>
          )}
          {role === "customer" && (
            <div className="relative">
              <details className="group">
                <summary className="list-none inline-flex h-9 items-center justify-center rounded-md border bg-background px-3 text-sm cursor-pointer">Profile</summary>
                <div className="absolute right-0 z-50 mt-1 w-44 rounded-md border bg-popover p-1 text-sm shadow-md">
                  <Link to="/profile/consumer" className="block rounded px-2 py-1 hover:bg-accent">My Profile</Link>
                  <Link to="/orders" className="block rounded px-2 py-1 hover:bg-accent">Orders</Link>
                  <Link to="/wishlist" className="block rounded px-2 py-1 hover:bg-accent">Wishlist</Link>
                  <button type="button" className="block w-full rounded px-2 py-1 text-left hover:bg-accent" onClick={() => { try { localStorage.removeItem("auth_session"); } catch {} try { window.dispatchEvent(new CustomEvent("session_updated")); } catch {} navigate("/"); }}>Logout</button>
                </div>
              </details>
            </div>
          )}
          {role === "seller" && (
            <div className="relative">
              <details className="group">
                <summary className="list-none inline-flex h-9 items-center justify-center rounded-md border bg-background px-3 text-sm cursor-pointer">Profile</summary>
                <div className="absolute right-0 z-50 mt-1 w-48 rounded-md border bg-popover p-1 text-sm shadow-md">
                  <Link to="/profile/artisan" className="block rounded px-2 py-1 hover:bg-accent">My Profile</Link>
                  <Link to="/my-products" className="block rounded px-2 py-1 hover:bg-accent">My Products</Link>
                  <Link to="/products/add" className="block rounded px-2 py-1 hover:bg-accent">Add Product</Link>
                  <Link to="/artisan/dashboard" className="block rounded px-2 py-1 hover:bg-accent">Dashboard</Link>
                  <button type="button" className="block w-full rounded px-2 py-1 text-left hover:bg-accent" onClick={() => { try { localStorage.removeItem("auth_session"); } catch {} try { window.dispatchEvent(new CustomEvent("session_updated")); } catch {} navigate("/"); }}>Logout</button>
                </div>
              </details>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
