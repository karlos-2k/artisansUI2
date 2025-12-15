import { useEffect, useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";

const CART_KEY = "cart_items";

type CartItem = { id: number; name: string; price: number; qty: number; imageUrl?: string };

function loadCart(): CartItem[] {
  try { const raw = localStorage.getItem(CART_KEY); return raw ? JSON.parse(raw) : []; } catch { return []; }
}
function saveCart(items: CartItem[]) { try { localStorage.setItem(CART_KEY, JSON.stringify(items)); } catch {} }

const SAMPLE: CartItem[] = [
  { id: 1, name: "Handmade Vase", price: 45, qty: 1, imageUrl: "/placeholder.svg" },
  { id: 3, name: "Ceramic Mug", price: 45, qty: 1, imageUrl: "/placeholder.svg" },
];

export default function CartPage() {
  const [items, setItems] = useState<CartItem[]>([]);

  useEffect(() => {
    const cur = loadCart();
    if (!cur || cur.length === 0) {
      setItems(SAMPLE);
    } else {
      setItems(cur);
    }
  }, []);

  useEffect(() => {
    if (items !== SAMPLE) saveCart(items);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items]);

  const subtotal = useMemo(() => items.reduce((s, i) => s + i.price * i.qty, 0), [items]);
  const fmt = (n: number) => {
    try { return new Intl.NumberFormat(undefined, { style: "currency", currency: "INR" }).format(n); } catch { return `₹${n.toFixed(2)}`; }
  };

  const remove = (id: number) => setItems((prev) => prev.filter((i) => i.id !== id));
  const inc = (id: number) => setItems((prev) => prev.map((i) => i.id === id ? { ...i, qty: i.qty + 1 } : i));
  const dec = (id: number) => setItems((prev) => prev.map((i) => i.id === id ? { ...i, qty: Math.max(1, i.qty - 1) } : i));

  if (!items || items.length === 0) {
    return (
      <div className="mx-auto max-w-4xl">
        <h1 className="mb-4 text-2xl font-semibold tracking-tight">Your Cart</h1>
        <Card>
          <CardContent className="p-6 text-sm text-muted-foreground">Your cart is empty. Browse products.</CardContent>
        </Card>
        <div className="mt-4"><Button asChild><Link to="/products">Browse Products</Link></Button></div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl">
      <h1 className="mb-4 text-2xl font-semibold tracking-tight">Your Cart</h1>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-3">
          {items.map((i) => (
            <Card key={i.id} className="overflow-hidden">
              <CardContent className="flex items-center gap-4 p-4">
                <img src={i.imageUrl || "/placeholder.svg"} alt={i.name} className="h-16 w-16 rounded-md object-cover" onError={(e) => { (e.currentTarget as HTMLImageElement).src = "/placeholder.svg"; }} />
                <div className="flex-1">
                  <div className="text-sm font-medium line-clamp-1">{i.name}</div>
                  <div className="text-xs text-muted-foreground">{fmt(i.price)}</div>
                </div>
                <div className="inline-flex items-center rounded-md border">
                  <button type="button" className="px-2" onClick={() => dec(i.id)}>-</button>
                  <div className="w-10 text-center text-sm">{i.qty}</div>
                  <button type="button" className="px-2" onClick={() => inc(i.id)}>+</button>
                </div>
                <Button type="button" variant="destructive" onClick={() => remove(i.id)}>Remove</Button>
              </CardContent>
            </Card>
          ))}
        </div>
        <div>
          <Card className="sticky top-20">
            <CardHeader>
              <CardTitle>Order Summary</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <div className="flex items-center justify-between text-sm"><span>Subtotal</span><span>{fmt(subtotal)}</span></div>
              <div className="flex items-center justify-between text-sm"><span>Total</span><span>{fmt(subtotal)}</span></div>
              <Button asChild className="w-full"><Link to="/checkout">Checkout</Link></Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
