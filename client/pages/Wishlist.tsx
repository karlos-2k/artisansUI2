import { useEffect } from "react";
import { Card, CardContent, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Link, useNavigate } from "react-router-dom";

function normalizeRole(r: any): "seller" | "customer" | "" {
  const v = String(r || "").toLowerCase();
  if (v === "artisan" || v === "seller") return "seller";
  if (v === "consumer" || v === "customer") return "customer";
  return "";
}

const WISHLIST = [
  { id: 2, name: "Woven Basket", price: 35, imageUrl: "/placeholder.svg" },
  { id: 5, name: "Silk Scarf", price: 40, imageUrl: "/placeholder.svg" },
  { id: 6, name: "Clay Planter", price: 30, imageUrl: "/placeholder.svg" },
];

export default function WishlistPage() {
  const navigate = useNavigate();
  useEffect(() => {
    try { const raw = localStorage.getItem("auth_session"); const s = raw ? JSON.parse(raw) : null; if (normalizeRole(s?.role) !== "customer") navigate("/", { replace: true }); } catch { navigate("/", { replace: true }); }
  }, [navigate]);

  return (
    <div className="mx-auto max-w-6xl">
      <h1 className="mb-4 text-2xl font-semibold tracking-tight">Your Wishlist</h1>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {WISHLIST.map((p) => (
          <Card key={p.id} className="overflow-hidden shadow-sm hover:shadow-md transition">
            <div className="aspect-square w-full bg-muted/30">
              <img src={p.imageUrl} alt={p.name} className="h-full w-full object-cover" onError={(e) => { (e.currentTarget as HTMLImageElement).src = "/placeholder.svg"; }} />
            </div>
            <CardContent className="p-4">
              <CardTitle className="text-base line-clamp-1">{p.name}</CardTitle>
              <div className="mt-1 text-sm text-muted-foreground">₹{p.price}</div>
              <div className="mt-3 flex items-center gap-2">
                <Button asChild variant="outline"><Link to={`/products/${p.id}`}>View Details</Link></Button>
                <Button type="button">Add to Cart</Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
