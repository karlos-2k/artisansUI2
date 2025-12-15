import { useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useNavigate } from "react-router-dom";

function normalizeRole(r: any): "seller" | "customer" | "" {
  const v = String(r || "").toLowerCase();
  if (v === "artisan" || v === "seller") return "seller";
  if (v === "consumer" || v === "customer") return "customer";
  return "";
}

const ORDERS = [
  { id: "A-1001", date: "2025-09-01", status: "Delivered", total: 145 },
  { id: "A-1002", date: "2025-09-07", status: "Shipped", total: 89 },
  { id: "A-1003", date: "2025-09-09", status: "Processing", total: 45 },
];

export default function OrdersPage() {
  const navigate = useNavigate();
  useEffect(() => {
    try { const raw = localStorage.getItem("auth_session"); const s = raw ? JSON.parse(raw) : null; if (normalizeRole(s?.role) !== "customer") navigate("/", { replace: true }); } catch { navigate("/", { replace: true }); }
  }, [navigate]);

  return (
    <div className="mx-auto max-w-4xl">
      <h1 className="mb-4 text-2xl font-semibold tracking-tight">Your Orders</h1>
      <div className="space-y-3">
        {ORDERS.map(o => (
          <Card key={o.id}>
            <CardHeader><CardTitle className="text-base">Order {o.id}</CardTitle></CardHeader>
            <CardContent className="text-sm text-muted-foreground flex items-center justify-between">
              <span>{o.date} • {o.status}</span>
              <span>₹{o.total}</span>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
