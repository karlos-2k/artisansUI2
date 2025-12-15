import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, ShoppingCart } from "lucide-react";
import { toast } from "sonner";

const API_BASE_URL = (import.meta as any).env?.VITE_API_BASE_URL || "";

type Product = {
  id: number;
  artisan?: { id?: number; username?: string | null; name?: string | null } | number | null;
  name: string;
  description: string;
  price: number | string;
  stock: number;
  category: string;
  createdAt?: string;
  imageUrl?: string | null;
};

function formatPrice(p: number | string) {
  const n = typeof p === "string" ? Number(p) : p;
  if (!Number.isFinite(n)) return String(p);
  try { return new Intl.NumberFormat(undefined, { style: "currency", currency: "INR" }).format(n as number); } catch { return `₹${n.toFixed(2)}`; }
}

const CART_KEY = "cart_items";
function loadCart(): { id: number; name: string; price: number; qty: number }[] {
  try { const raw = localStorage.getItem(CART_KEY); return raw ? JSON.parse(raw) : []; } catch { return []; }
}
function saveCart(items: { id: number; name: string; price: number; qty: number }[]) {
  try { localStorage.setItem(CART_KEY, JSON.stringify(items)); } catch {}
}
function addToCart(prod: Product, qty: number) {
  const priceNum = typeof prod.price === "string" ? Number(prod.price) : prod.price;
  const items = loadCart();
  const idx = items.findIndex(i => i.id === prod.id);
  if (idx >= 0) items[idx].qty += qty; else items.unshift({ id: prod.id, name: prod.name, price: priceNum || 0, qty });
  saveCart(items);
  try { window.dispatchEvent(new CustomEvent("cart_updated")); } catch {}
}

async function fetchProduct(id: string): Promise<Product> {
  const res = await fetch(`${API_BASE_URL}/api/products/${id}`, { headers: { Accept: "application/json" } });
  if (!res.ok) throw new Error(`Failed to load product: ${res.status}`);
  return await res.json();
}

async function fetchRelated(currentId: string): Promise<Product[]> {
  const res = await fetch(`${API_BASE_URL}/api/products`, { headers: { Accept: "application/json" } });
  if (!res.ok) throw new Error(`Failed to load related: ${res.status}`);
  const list: Product[] = await res.json();
  return list.filter(p => String(p.id) !== String(currentId)).slice(0, 4);
}

export default function ProductDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const productId = String(id || "");
  const [product, setProduct] = useState<Product | null>(null);
  const [related, setRelated] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [qty, setQty] = useState(1);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      try {
        if (!API_BASE_URL) {
          const sample: Product = {
            id: Number(productId) || 1,
            name: "Handmade Vase",
            description: "A beautiful handmade vase perfect for your home decor.",
            price: 45,
            stock: 5,
            category: "Home Decor",
            artisan: { id: 1, name: "Artisan A" },
            imageUrl: "/placeholder.svg",
          };
          const rel: Product[] = [
            { id: 2, name: "Woven Basket", description: "", price: 35, stock: 10, category: "Home Decor", artisan: { id: 2, name: "Artisan B" }, imageUrl: "/placeholder.svg" },
            { id: 3, name: "Ceramic Mug", description: "", price: 25, stock: 8, category: "Kitchen", artisan: { id: 3, name: "Artisan C" }, imageUrl: "/placeholder.svg" },
            { id: 4, name: "Wooden Spoon", description: "", price: 15, stock: 12, category: "Kitchen", artisan: { id: 4, name: "Artisan D" }, imageUrl: "/placeholder.svg" },
            { id: 5, name: "Silk Scarf", description: "", price: 40, stock: 6, category: "Fashion", artisan: { id: 5, name: "Artisan E" }, imageUrl: "/placeholder.svg" },
          ];
          if (!cancelled) { setProduct(sample); setRelated(rel); }
          return;
        }
        const p = await fetchProduct(productId);
        if (cancelled) return;
        setProduct(p);
        try {
          const r = await fetchRelated(productId);
          if (!cancelled) setRelated(r);
        } catch {}
      } catch (e: any) {
        setProduct(null);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    if (productId) load();
    return () => { cancelled = true; };
  }, [productId]);

  const inStock = (product?.stock || 0) > 0;
  const artisanName = useMemo(() => {
    const a: any = product?.artisan;
    if (!a) return "";
    return typeof a === "number" ? `Artisan #${a}` : (a.name || a.username || "");
  }, [product?.artisan]);

  return (
    <div className="mx-auto w-full max-w-6xl">
      <div className="mb-4">
        <Button type="button" variant="outline" size="sm" onClick={() => navigate(-1)}>
          <ArrowLeft className="h-4 w-4" />
          Back
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <Card className="overflow-hidden">
          <div className="aspect-square w-full bg-muted/30">
            <img
              src={(product as any)?.imageUrl || "/placeholder.svg"}
              alt={product?.name || "Product image"}
              className="h-full w-full object-cover"
              onError={(e) => { (e.currentTarget as HTMLImageElement).src = "/placeholder.svg"; }}
            />
          </div>
        </Card>
        <Card className="border">
          <CardHeader>
            <CardTitle className="text-2xl font-semibold tracking-tight">{product?.name || (loading ? "Loading..." : "Product")}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {artisanName && (<div className="text-sm text-muted-foreground">by <span className="font-medium text-foreground">{artisanName}</span></div>)}
            <div className="text-2xl font-bold">{product ? formatPrice(product.price) : ""}</div>
            <div className="flex items-center gap-2 text-sm">
              <Badge variant={inStock ? "default" : "secondary"} className={inStock ? "bg-emerald-600" : "bg-muted text-muted-foreground"}>{inStock ? "In Stock" : "Out of Stock"}</Badge>
              {product?.category && (<span className="inline-flex items-center gap-2 text-xs"><span className="rounded-full bg-primary/10 px-2 py-0.5">{product.category}</span></span>)}
            </div>
            <p className="text-sm text-muted-foreground whitespace-pre-line">{product?.description || ""}</p>
            <div className="flex items-center gap-3 pt-2">
              <div className="inline-flex items-center rounded-md border px-2">
                <button type="button" className="px-2 text-lg" onClick={() => setQty(q => Math.max(1, q - 1))} aria-label="Decrease quantity">-</button>
                <input
                  className="w-12 border-0 bg-transparent p-0 text-center outline-none"
                  type="number"
                  min={1}
                  value={qty}
                  onChange={(e) => setQty(Math.max(1, Number(e.target.value) || 1))}
                  aria-label="Quantity"
                />
                <button type="button" className="px-2 text-lg" onClick={() => setQty(q => q + 1)} aria-label="Increase quantity">+</button>
              </div>
              {(() => {
                let role = "";
                try { const raw = localStorage.getItem("auth_session"); const s = raw ? JSON.parse(raw) : null; const v = String(s?.role || "").toLowerCase(); role = (v === "artisan" || v === "seller") ? "seller" : (v === "consumer" || v === "customer") ? "customer" : ""; } catch {}
                if (role === "customer") {
                  return (
                    <Button
                      type="button"
                      onClick={() => {
                        if (!product) return;
                        addToCart(product, qty);
                        toast.success("Added to cart");
                      }}
                      disabled={!inStock || !product}
                      className="gap-2"
                    >
                      <ShoppingCart className="h-4 w-4" /> Add to Cart
                    </Button>
                  );
                }
                if (role === "seller") {
                  return (
                    <div className="flex items-center gap-2">
                      <Button type="button" variant="outline" onClick={() => toast.info("Edit Product (coming soon)")}>Edit Product</Button>
                      <Button type="button" variant="destructive" onClick={() => toast.info("Delete Product (coming soon)")}>Delete Product</Button>
                    </div>
                  );
                }
                return null;
              })()}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="mt-6">
        <CardContent>
          <Tabs defaultValue="description" className="w-full">
            <TabsList>
              <TabsTrigger value="description">Description</TabsTrigger>
              <TabsTrigger value="reviews">Reviews</TabsTrigger>
            </TabsList>
            <TabsContent value="description">
              <div className="prose prose-sm max-w-none dark:prose-invert">
                <p className="text-sm leading-6 whitespace-pre-line">{product?.description || "No description available."}</p>
              </div>
            </TabsContent>
            <TabsContent value="reviews">
              <div className="text-sm text-muted-foreground">No reviews yet.</div>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      <div className="mt-8">
        <h3 className="mb-3 text-lg font-semibold tracking-tight">Related products</h3>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {related.map((p) => (
            <Card key={p.id} className="overflow-hidden hover:shadow-sm transition">
              <Link to={`/products/${p.id}`}>
                <div className="aspect-square w-full bg-muted/30">
                  <img src={(p as any)?.imageUrl || "/placeholder.svg"} alt={p.name} className="h-full w-full object-cover" onError={(e) => { (e.currentTarget as HTMLImageElement).src = "/placeholder.svg"; }} />
                </div>
                <CardContent className="p-3">
                  <div className="line-clamp-1 text-sm font-medium">{p.name}</div>
                  <div className="mt-1 text-xs text-muted-foreground">{formatPrice(p.price)}</div>
                </CardContent>
              </Link>
            </Card>
          ))}
          {!API_BASE_URL && (
            <div className="col-span-full rounded-md border p-4 text-sm text-muted-foreground">
              Set VITE_API_BASE_URL to your Spring Boot server to load products.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
