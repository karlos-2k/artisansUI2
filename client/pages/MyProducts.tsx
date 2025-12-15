import { useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";

function normalizeRole(r: any): "seller" | "customer" | "" {
  const v = String(r || "").toLowerCase();
  if (v === "artisan" || v === "seller") return "seller";
  if (v === "consumer" || v === "customer") return "customer";
  return "";
}

const MINE = [
  { id: 101, name: "Handmade Vase", price: 45, imageUrl: "/placeholder.svg" },
  { id: 102, name: "Woven Basket", price: 35, imageUrl: "/placeholder.svg" },
  { id: 103, name: "Ceramic Mug", price: 25, imageUrl: "/placeholder.svg" },
];

export default function MyProductsPage() {
  const navigate = useNavigate();
  useEffect(() => {
    try { const raw = localStorage.getItem("auth_session"); const s = raw ? JSON.parse(raw) : null; if (normalizeRole(s?.role) !== "seller") navigate("/", { replace: true }); } catch { navigate("/", { replace: true }); }
  }, [navigate]);

  return (
    <div className="mx-auto max-w-6xl">
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-2xl font-semibold tracking-tight">My Products</h1>
        <Button onClick={() => navigate("/products/add")}>Add Product</Button>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {MINE.map((p) => (
          <Card key={p.id} className="overflow-hidden shadow-sm hover:shadow-md transition">
            <div className="aspect-square w-full bg-muted/30">
              <img src={p.imageUrl} alt={p.name} className="h-full w-full object-cover" onError={(e) => { (e.currentTarget as HTMLImageElement).src = "/placeholder.svg"; }} />
            </div>
            <CardContent className="p-4">
              <CardTitle className="text-base line-clamp-1">{p.name}</CardTitle>
              <div className="mt-1 text-sm text-muted-foreground">₹{p.price}</div>
              <div className="mt-3 flex items-center gap-2">
                <Button type="button" variant="outline" onClick={() => toast.info("Edit (demo)")}>Edit</Button>
                <Button type="button" variant="destructive" onClick={() => toast.info("Delete (demo)")}>Delete</Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
