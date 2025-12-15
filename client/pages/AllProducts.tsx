import { Link } from "react-router-dom";
import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

const API_BASE_URL = (import.meta as any).env?.VITE_API_BASE_URL || "";

type Product = { id: number; name: string; price: number | string; imageUrl?: string | null };

const FALLBACK: Product[] = [
  { id: 1, name: "Handmade Vase", price: 45, imageUrl: "/placeholder.svg" },
  { id: 2, name: "Woven Basket", price: 35, imageUrl: "/placeholder.svg" },
  { id: 3, name: "Ceramic Mug", price: 25, imageUrl: "/placeholder.svg" },
  { id: 4, name: "Wooden Spoon", price: 15, imageUrl: "/placeholder.svg" },
  { id: 5, name: "Silk Scarf", price: 40, imageUrl: "/placeholder.svg" },
  { id: 6, name: "Clay Planter", price: 30, imageUrl: "/placeholder.svg" },
];

function formatPrice(p: number | string) {
  const n = typeof p === "string" ? Number(p) : p;
  if (!Number.isFinite(n)) return String(p);
  try { return new Intl.NumberFormat(undefined, { style: "currency", currency: "INR" }).format(n as number); } catch { return `₹${Number(n).toFixed(2)}`; }
}

function normalizeRole(r: any): "seller" | "customer" | "" {
  const v = String(r || "").toLowerCase();
  if (v === "artisan" || v === "seller") return "seller";
  if (v === "consumer" || v === "customer") return "customer";
  return "";
}

const CART_KEY = "cart_items";
function addToCart(item: { id: number; name: string; price: number }) {
  try {
    const raw = localStorage.getItem(CART_KEY);
    const arr: { id: number; name: string; price: number; qty: number }[] = raw ? JSON.parse(raw) : [];
    const i = arr.findIndex((x) => x.id === item.id);
    if (i >= 0) arr[i].qty += 1; else arr.unshift({ ...item, qty: 1 });
    localStorage.setItem(CART_KEY, JSON.stringify(arr));
    try { window.dispatchEvent(new CustomEvent("cart_updated")); } catch {}
  } catch {}
}

function RoleAwareAdd({ id, name, price }: { id: number; name: string; price: number }) {
  let role = "" as ReturnType<typeof normalizeRole>;
  try { const raw = localStorage.getItem("auth_session"); const s = raw ? JSON.parse(raw) : null; role = normalizeRole(s?.role); } catch {}
  if (role !== "customer") return null;
  return (
    <Button type="button" variant="outline" onClick={() => addToCart({ id, name, price })}>Add to Cart</Button>
  );
}

export default function AllProducts() {
  const [list, setList] = useState<Product[]>(FALLBACK);
  const [loading, setLoading] = useState<boolean>(!!API_BASE_URL);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      if (!API_BASE_URL) return;
      setLoading(true);
      try {
        const res = await fetch(`${API_BASE_URL}/api/products`, { headers: { Accept: "application/json" } });
        if (!res.ok) throw new Error(String(res.status));
        const data: Product[] = await res.json();
        if (!cancelled && Array.isArray(data) && data.length) setList(data);
      } catch {
        // fallback remains
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => { cancelled = true; };
  }, []);

  return (
    <div className="mx-auto max-w-6xl">
      <h1 className="mb-4 text-2xl font-semibold tracking-tight">All Products</h1>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {list.map((p) => (
          <Card key={p.id} className="overflow-hidden shadow-sm hover:shadow-md transition">
            <div className="aspect-square w-full bg-muted/30">
              <img src={(p as any)?.imageUrl || "/placeholder.svg"} alt={p.name} className="h-full w-full object-cover" onError={(e) => { (e.currentTarget as HTMLImageElement).src = "/placeholder.svg"; }} />
            </div>
            <CardContent className="p-4">
              <CardTitle className="text-base line-clamp-1">{p.name}</CardTitle>
              <div className="mt-1 text-sm text-muted-foreground">{formatPrice(p.price)}</div>
              <div className="mt-3 flex items-center gap-2">
                <Button asChild>
                  <Link to={`/products/${p.id}`}>View Details</Link>
                </Button>
                <RoleAwareAdd id={p.id} name={p.name} price={typeof p.price === "string" ? Number(p.price) : p.price} />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
      {!API_BASE_URL && (
        <p className="mt-4 text-xs text-muted-foreground">Using sample products. Set VITE_API_BASE_URL to load real products.</p>
      )}
    </div>
  );
}
