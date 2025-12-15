import { useEffect, useMemo, useState, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { BarChart, PieChart, ShoppingCart, Tag, Users, Maximize2, X } from "lucide-react";
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";

const API_BASE_URL = (import.meta as any).env?.VITE_API_BASE_URL || "";

type Order = {
  id: number | string;
  orderNumber?: string;
  status?: string;
  total?: number;
  createdAt?: string;
  items?: { id: number; name: string; qty: number; price: number }[];
  customer?: { id?: number; name?: string; email?: string };
};

const SAMPLE_ORDERS: Order[] = [
  { id: 1, orderNumber: "ORD-1001", status: "Delivered", total: 245, createdAt: "2025-09-01T10:00:00Z", customer: { name: "Alice" }, items: [{ id: 11, name: "Handmade Vase", qty: 1, price: 245 }] },
  { id: 2, orderNumber: "ORD-1002", status: "Processing", total: 89, createdAt: "2025-09-05T12:30:00Z", customer: { name: "Bob" }, items: [{ id: 12, name: "Woven Basket", qty: 2, price: 45 }] },
  { id: 3, orderNumber: "ORD-1003", status: "Shipped", total: 120, createdAt: "2025-09-08T09:15:00Z", customer: { name: "Carol" }, items: [{ id: 13, name: "Ceramic Mug", qty: 3, price: 40 }] },
];

const SAMPLE_PRODUCTS = [
  { id: 11, name: "Handmade Vase", added: "Dec 12, 2024", price: 245, earnings: 1723, stock: 10 },
  { id: 12, name: "Woven Basket", added: "Jan 28, 2025", price: 45, earnings: 532, stock: 20 },
  { id: 13, name: "Ceramic Mug", added: "Mar 22, 2025", price: 40, earnings: 412, stock: 15 },
];

export default function ArtisanDashboard() {
  const navigate = useNavigate();
  const [active, setActive] = useState<string>("overview");
  const [orders, setOrders] = useState<Order[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

  // Real-time order subscription refs/state
  const eventSourceRef = useRef<EventSource | null>(null);
  const [useSSE, setUseSSE] = useState(false);
  const pollingRef = useRef<number | null>(null);

  // Orders filters & search
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [productFilter, setProductFilter] = useState<string>("all");
  const [dateFrom, setDateFrom] = useState<string>("");
  const [dateTo, setDateTo] = useState<string>("");

  useEffect(() => {
    async function loadOrders() {
      setLoadingOrders(true);
      try {
        if (!API_BASE_URL) {
          setOrders(SAMPLE_ORDERS);
          return;
        }
        const res = await fetch(`${API_BASE_URL}/api/artisan/orders`, { headers: { Accept: "application/json" }, credentials: "include" });
        if (!res.ok) throw new Error(String(res.status));
        const data = await res.json();
        setOrders(data || []);
      } catch (e: any) {
        console.error(e);
        toast.error("Failed to load orders, using sample data");
        setOrders(SAMPLE_ORDERS);
      } finally {
        setLoadingOrders(false);
      }
    }
    if (active === "overview") loadOrders();
  }, [active]);

  // Fetch orders helper used by polling or manual refresh
  async function fetchOrdersFromApi() {
    try {
      if (!API_BASE_URL) {
        setOrders(SAMPLE_ORDERS);
        return;
      }
      const res = await fetch(`${API_BASE_URL}/api/artisan/orders`, { headers: { Accept: "application/json" }, credentials: "include" });
      if (!res.ok) throw new Error(String(res.status));
      const data = await res.json();
      setOrders(data || []);
    } catch (e: any) {
      console.error(e);
      toast.error("Failed to refresh orders");
    }
  }

  // Real-time subscription (SSE) with polling fallback when active === 'orders'
  useEffect(() => {
    if (active !== 'orders') return;
    let connectedViaSSE = false;

    if (API_BASE_URL) {
      try {
        const base = API_BASE_URL.replace(/\/$/, "");
        const esUrl = `${base}/api/artisan/orders/stream`;
        // Attempt to open EventSource; servers must support SSE at this endpoint
        const es = new EventSource(esUrl, { withCredentials: true });
        eventSourceRef.current = es;
        es.onmessage = (e) => {
          try {
            const payload = JSON.parse(e.data);
            // payload expected to be full orders list or a single order update
            if (Array.isArray(payload)) setOrders(payload);
            else if (payload && payload.id) setOrders((prev) => {
              const found = prev.findIndex(o => String(o.id) === String(payload.id));
              if (found === -1) return [payload, ...prev];
              const copy = [...prev]; copy[found] = payload; return copy;
            });
          } catch (err) {
            console.error('Invalid SSE data', err);
          }
        };
        es.onerror = (err) => {
          console.warn('SSE error, falling back to polling', err);
          es.close();
          eventSourceRef.current = null;
          // fallback to polling
          if (!pollingRef.current) {
            pollingRef.current = window.setInterval(fetchOrdersFromApi, 5000);
          }
        };
        connectedViaSSE = true;
        setUseSSE(true);
      } catch (e) {
        console.warn('SSE not available, using polling');
      }
    }

    if (!connectedViaSSE) {
      // start polling
      fetchOrdersFromApi();
      if (!pollingRef.current) pollingRef.current = window.setInterval(fetchOrdersFromApi, 5000);
    }

    return () => {
      if (eventSourceRef.current) {
        try { eventSourceRef.current.close(); } catch {}
        eventSourceRef.current = null;
      }
      if (pollingRef.current) {
        clearInterval(pollingRef.current);
        pollingRef.current = null;
      }
      setUseSSE(false);
    };
  }, [active]);

  async function fetchOrderDetails(id: string | number) {
    try {
      if (!API_BASE_URL) {
        const s = SAMPLE_ORDERS.find((o) => String(o.id) === String(id));
        setSelectedOrder(s || null);
        return;
      }
      const res = await fetch(`${API_BASE_URL}/api/artisan/orders/${id}`, { headers: { Accept: "application/json" }, credentials: "include" });
      if (!res.ok) throw new Error(String(res.status));
      const data = await res.json();
      setSelectedOrder(data);
    } catch (e: any) {
      toast.error("Failed to load order details");
    }
  }

  // Order actions
  async function markOrderShipped(id: string | number) {
    try {
      if (!API_BASE_URL) {
        setOrders((prev) => prev.map(o => String(o.id) === String(id) ? { ...o, status: 'Shipped' } : o));
        toast.success('Order marked as shipped (demo)');
        return;
      }
      const res = await fetch(`${API_BASE_URL}/api/artisan/orders/${id}/ship`, { method: 'POST', credentials: 'include' });
      if (!res.ok) throw new Error(String(res.status));
      toast.success('Order marked as shipped');
      fetchOrdersFromApi();
    } catch (e: any) {
      console.error(e);
      toast.error('Failed to mark shipped');
    }
  }

  async function cancelOrder(id: string | number) {
    try {
      if (!API_BASE_URL) {
        if (!confirm('Cancel order (demo)?')) return;
        setOrders((prev) => prev.map(o => String(o.id) === String(id) ? { ...o, status: 'Canceled' } : o));
        toast.success('Order canceled (demo)');
        return;
      }
      if (!confirm('Cancel this order?')) return;
      const res = await fetch(`${API_BASE_URL}/api/artisan/orders/${id}/cancel`, { method: 'POST', credentials: 'include' });
      if (!res.ok) throw new Error(String(res.status));
      toast.success('Order canceled');
      fetchOrdersFromApi();
    } catch (e: any) {
      console.error(e);
      toast.error('Failed to cancel order');
    }
  }

  async function updateTracking(id: string | number) {
    try {
      const tracking = prompt('Enter tracking number (optional)');
      if (tracking === null) return;
      if (!API_BASE_URL) {
        toast.success('Tracking updated (demo)');
        return;
      }
      const res = await fetch(`${API_BASE_URL}/api/artisan/orders/${id}/tracking`, { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ tracking }) });
      if (!res.ok) throw new Error(String(res.status));
      toast.success('Tracking updated');
      fetchOrdersFromApi();
    } catch (e: any) {
      console.error(e);
      toast.error('Failed to update tracking');
    }
  }

  async function downloadInvoice(id: string | number) {
    try {
      if (!API_BASE_URL) {
        toast.info('Download invoice (demo)');
        return;
      }
      const res = await fetch(`${API_BASE_URL}/api/artisan/orders/${id}/invoice`, { credentials: 'include' });
      if (!res.ok) throw new Error(String(res.status));
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `invoice-${id}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast.success('Invoice download started');
    } catch (e: any) {
      console.error(e);
      toast.error('Failed to download invoice');
    }
  }

  const salesSummary = useMemo(() => {
    const totalOrders = orders.length;
    const totalRevenue = orders.reduce((s, o) => s + (o.total || 0), 0);
    const avgOrder = totalOrders ? Math.round(totalRevenue / totalOrders) : 0;
    return { totalOrders, totalRevenue, avgOrder };
  }, [orders]);

  // small sparkline generator for demo
  const spark = (values: number[]) => {
    const max = Math.max(...values);
    const points = values.map((v, i) => `${(i / (values.length - 1)) * 100},${100 - (v / max) * 100}`);
    return points.join(" ");
  };

  // Chart period filter: 'month' -> last 30 days, 'year' -> last 12 months
  const [period, setPeriod] = useState<'month' | 'year'>('month');
  const [expanded, setExpanded] = useState(false);

  // handle escape to close expanded view
  useEffect(() => {
    if (!expanded) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setExpanded(false); };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [expanded]);

  const chartData = useMemo(() => {
    // helper to parse date and normalize
    const parseDate = (d?: string) => d ? new Date(d) : null;
    const now = new Date();

    if (period === 'month') {
      // last 30 days
      const days = 30;
      const arr: { label: string; dateISO: string; revenue: number }[] = [];
      for (let i = days - 1; i >= 0; i--) {
        const dt = new Date(now);
        dt.setDate(now.getDate() - i);
        const iso = dt.toISOString().slice(0,10);
        arr.push({ label: dt.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }), dateISO: iso, revenue: 0 });
      }
      orders.forEach((o) => {
        const d = parseDate(o.createdAt);
        if (!d) return;
        const iso = d.toISOString().slice(0,10);
        const idx = arr.findIndex(a => a.dateISO === iso);
        if (idx >= 0) arr[idx].revenue += (o.total || 0);
      });
      return arr.map(a => ({ label: a.label, revenue: Math.round(a.revenue) }));
    }

    // last 12 months
    const months = 12;
    const arrm: { label: string; year: number; month: number; revenue: number }[] = [];
    for (let i = months - 1; i >= 0; i--) {
      const dt = new Date(now.getFullYear(), now.getMonth() - i, 1);
      arrm.push({ label: dt.toLocaleDateString(undefined, { month: 'short', year: 'numeric' }), year: dt.getFullYear(), month: dt.getMonth(), revenue: 0 });
    }
    orders.forEach((o) => {
      const d = parseDate(o.createdAt);
      if (!d) return;
      const target = arrm.find(m => m.year === d.getFullYear() && m.month === d.getMonth());
      if (target) target.revenue += (o.total || 0);
    });
    return arrm.map(m => ({ label: m.label, revenue: Math.round(m.revenue) }));
  }, [orders, period]);

  const chartTotal = chartData.reduce((s, v) => s + (v.revenue || 0), 0);

  return (
    <div className="mx-auto max-w-7xl px-4 py-6">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Dashboard</h1>
          <div className="text-sm text-muted-foreground">Detailed information about your store</div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={() => navigate('/products/add')}>Add Product</Button>
          <Button onClick={() => navigate('/my-products')}>My Products</Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-4">
        {/* Sidebar */}
        <aside className="lg:col-span-1">
          <div className="sticky top-6 space-y-4">
            <Card>
              <CardContent className="p-4">
                <nav className="flex flex-col gap-1">
                  <button className={`text-left rounded px-3 py-2 ${active === "overview" ? "bg-primary/10" : "hover:bg-muted"}`} onClick={() => setActive("overview")}>Overview</button>
                  <button className={`text-left rounded px-3 py-2 ${active === "orders" ? "bg-primary/10" : "hover:bg-muted"}`} onClick={() => setActive("orders")}>Orders</button>
                  <button className={`text-left rounded px-3 py-2 ${active === "products" ? "bg-primary/10" : "hover:bg-muted"}`} onClick={() => navigate('/my-products')}>Product Management</button>
                  <button className={`text-left rounded px-3 py-2 ${active === "customers" ? "bg-primary/10" : "hover:bg-muted"}`} onClick={() => setActive("customers")}>Customer Interaction</button>
                  <button className={`text-left rounded px-3 py-2 ${active === "discounts" ? "bg-primary/10" : "hover:bg-muted"}`} onClick={() => setActive("discounts")}>Discounts & Coupons</button>
                  <button className={`text-left rounded px-3 py-2 ${active === "bulk" ? "bg-primary/10" : "hover:bg-muted"}`} onClick={() => setActive("bulk")}>Bulk Order Management</button>
                  <button className={`text-left rounded px-3 py-2 ${active === "story" ? "bg-primary/10" : "hover:bg-muted"}`} onClick={() => navigate('/profile/artisan#handicraft-story')}>Handicraft Storytelling</button>
                </nav>
              </CardContent>
            </Card>

          </div>
        </aside>

        {/* Main Content */}
        <main className="lg:col-span-3 space-y-6">
          {/* KPI cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
            <div className="rounded-xl border bg-card p-4">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-sm text-muted-foreground">Orders Completed</div>
                  <div className="mt-1 text-xl font-semibold">{salesSummary.totalOrders}</div>
                </div>
                <div className="rounded-md bg-primary/10 p-2">
                  <ShoppingCart className="h-6 w-6 text-primary" />
                </div>
              </div>
            </div>
            <div className="rounded-xl border bg-card p-4">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-sm text-muted-foreground">Total Revenue</div>
                  <div className="mt-1 text-xl font-semibold">₹{salesSummary.totalRevenue}</div>
                </div>
                <div className="rounded-md bg-primary/10 p-2">
                  <BarChart className="h-6 w-6 text-primary" />
                </div>
              </div>
            </div>
            <div className="rounded-xl border bg-card p-4">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-sm text-muted-foreground">Avg Order</div>
                  <div className="mt-1 text-xl font-semibold">₹{salesSummary.avgOrder}</div>
                </div>
                <div className="rounded-md bg-primary/10 p-2">
                  <Users className="h-6 w-6 text-primary" />
                </div>
              </div>
            </div>
            <div className="rounded-xl border bg-card p-4">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-sm text-muted-foreground">Total Inventory Remaining</div>
                  <div className="mt-1 text-xl font-semibold">{(() => {
                    const soldMap: Record<number, number> = {};
                    orders.forEach(o => (o.items || []).forEach(it => { soldMap[it.id] = (soldMap[it.id] || 0) + (it.qty || 0); }));
                    return SAMPLE_PRODUCTS.reduce((s, p) => s + Math.max(0, (p.stock || 0) - (soldMap[p.id] || 0)), 0);
                  })()}</div>
                </div>
                <div className="rounded-md bg-primary/10 p-2">
                  <Tag className="h-6 w-6 text-primary" />
                </div>
              </div>
            </div>
          </div>

          {/* Large chart and side cards */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <div className="lg:col-span-2 rounded-xl border bg-card p-4">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-sm text-muted-foreground">Revenue this week</div>
                  <div className="mt-1 text-lg font-semibold">₹8,792</div>
                </div>
                <div className="text-sm text-muted-foreground">This chart shows recent revenue trends</div>
              </div>
              <div className="mt-4 w-full">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex gap-2">
                    <button className={`rounded-md px-3 py-1 text-sm ${period === 'month' ? 'bg-primary text-white' : 'bg-muted/10 hover:bg-muted'}`} onClick={() => setPeriod('month')}>Last 30 days</button>
                    <button className={`rounded-md px-3 py-1 text-sm ${period === 'year' ? 'bg-primary text-white' : 'bg-muted/10 hover:bg-muted'}`} onClick={() => setPeriod('year')}>Last year</button>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="text-sm text-muted-foreground">Total: <span className="font-semibold">₹{chartTotal}</span></div>
                    <Button variant="outline" size="icon" onClick={() => setExpanded(true)} aria-label="Maximize chart">
                      <Maximize2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
                <div className="h-52">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={chartData} margin={{ top: 10, right: 20, left: -20, bottom: 0 }}>
                      <defs>
                        <linearGradient id="colorUv" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#7c3aed" stopOpacity={0.28} />
                          <stop offset="95%" stopColor="#7c3aed" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
                      <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                      <YAxis tickFormatter={(v) => `₹${v}`} />
                      <Tooltip formatter={(value:any) => [`₹${value}`, 'Revenue']} />
                      <Area type="monotone" dataKey="revenue" stroke="#7c3aed" fill="url(#colorUv)" strokeWidth={2} dot={{ r: 3 }} activeDot={{ r: 5 }} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>

                {expanded && (
                  <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-6">
                    <div className="relative w-full max-w-6xl h-[80vh] rounded-lg bg-card p-4 shadow-lg">
                      <div className="absolute right-3 top-3">
                        <Button variant="ghost" size="icon" onClick={() => setExpanded(false)} aria-label="Close chart">
                          <X className="h-5 w-5" />
                        </Button>
                      </div>
                      <div className="h-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <AreaChart data={chartData} margin={{ top: 10, right: 20, left: -20, bottom: 0 }}>
                            <defs>
                              <linearGradient id="colorUvFull" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#7c3aed" stopOpacity={0.28} />
                                <stop offset="95%" stopColor="#7c3aed" stopOpacity={0} />
                              </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
                            <XAxis dataKey="label" tick={{ fontSize: 13 }} />
                            <YAxis tickFormatter={(v) => `₹${v}`} />
                            <Tooltip formatter={(value:any) => [`₹${value}`, 'Revenue']} />
                            <Area type="monotone" dataKey="revenue" stroke="#7c3aed" fill="url(#colorUvFull)" strokeWidth={2} dot={{ r: 4 }} activeDot={{ r: 6 }} />
                          </AreaChart>
                        </ResponsiveContainer>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-md border p-3">
                  <div className="text-xs text-muted-foreground">Store visits</div>
                  <div className="text-sm font-semibold mt-1">2.5m</div>
                </div>
                <div className="rounded-md border p-3">
                  <div className="text-xs text-muted-foreground">Total refunds</div>
                  <div className="text-sm font-semibold mt-1">12</div>
                </div>
                <div className="rounded-md border p-3">
                  <div className="text-xs text-muted-foreground">Total sales</div>
                  <div className="text-sm font-semibold mt-1">52,712</div>
                </div>
              </div>
            </div>

            <div className="rounded-xl border bg-card p-4">
              <div className="flex items-center justify-between">
                <div className="text-sm text-muted-foreground">Top Products</div>
                <div className="text-xs text-muted-foreground">Best sellers</div>
              </div>
              <div className="mt-3 space-y-3">
                {(() => {
                  const soldMap: Record<number, number> = {};
                  orders.forEach(o => (o.items || []).forEach(it => { soldMap[it.id] = (soldMap[it.id] || 0) + (it.qty || 0); }));
                  const productsWithStats = SAMPLE_PRODUCTS.map(p => ({
                    ...p,
                    sold: soldMap[p.id] || 0,
                    remaining: Math.max(0, (p.stock || 0) - (soldMap[p.id] || 0)),
                  }));

                  const sorted = [...productsWithStats].sort((a,b) => b.sold - a.sold);
                  const most = sorted[0];
                  const least = sorted[sorted.length - 1];

                  return (
                    <>
                      {productsWithStats.map((p) => (
                        <div key={p.id} className="flex items-center justify-between">
                          <div>
                            <div className="text-sm font-medium">{p.name}</div>
                            <div className="text-xs text-muted-foreground">Added {p.added} • Sold {p.sold} • Remaining {p.remaining}</div>
                          </div>
                          <div className="text-right">
                            <div className="text-sm">₹{p.price}</div>
                            <div className="text-xs text-muted-foreground">Earned ₹{p.earnings}</div>
                          </div>
                        </div>
                      ))}

                      <div className="mt-3 rounded-md border p-3 bg-muted/5">
                        <div className="text-sm text-muted-foreground">Top movers</div>
                        <div className="mt-2 text-sm">
                          <div><strong>Most bought:</strong> {most ? `${most.name} (${most.sold})` : '—'}</div>
                          <div className="mt-1"><strong>Least bought:</strong> {least ? `${least.name} (${least.sold})` : '—'}</div>
                        </div>
                      </div>
                    </>
                  );
                })()}
              </div>

              <div className="mt-4">
                <Button asChild size="sm"><Link to="/my-products">Manage Products</Link></Button>
              </div>
            </div>
          </div>

          {/* Orders list */}
          <Card>
            <CardHeader>
              <CardTitle>Recent Orders</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex flex-wrap items-center gap-2 mb-2">
                  <input value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Search by customer or order ID" className="rounded-md border px-3 py-2 text-sm w-full sm:w-64" />
                  <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="rounded-md border px-3 py-2 text-sm">
                    <option value="all">All statuses</option>
                    <option value="Pending">Pending</option>
                    <option value="Processing">Processing</option>
                    <option value="Shipped">Shipped</option>
                    <option value="Delivered">Delivered</option>
                    <option value="Canceled">Canceled</option>
                  </select>
                  <select value={productFilter} onChange={(e) => setProductFilter(e.target.value)} className="rounded-md border px-3 py-2 text-sm">
                    <option value="all">All products</option>
                    {SAMPLE_PRODUCTS.map(p => <option key={p.id} value={String(p.id)}>{p.name}</option>)}
                  </select>
                  <Button variant="ghost" size="sm" onClick={() => fetchOrdersFromApi()}>Refresh</Button>
                </div>

                {loadingOrders ? (
                  <div className="text-sm text-muted-foreground">Loading orders...</div>
                ) : (
                  (() => {
                    // apply client-side filters
                    const filtered = orders.filter(o => {
                      if (searchQuery) {
                        const q = searchQuery.toLowerCase();
                        if (!(String(o.id).toLowerCase().includes(q) || (o.customer?.name || '').toLowerCase().includes(q))) return false;
                      }
                      if (statusFilter !== 'all' && o.status !== statusFilter) return false;
                      if (productFilter !== 'all') {
                        const pid = Number(productFilter);
                        if (!o.items || !o.items.some(it => it.id === pid)) return false;
                      }
                      if (dateFrom) {
                        const from = new Date(dateFrom);
                        if (!o.createdAt || new Date(o.createdAt) < from) return false;
                      }
                      if (dateTo) {
                        const to = new Date(dateTo);
                        if (!o.createdAt || new Date(o.createdAt) > to) return false;
                      }
                      return true;
                    });

                    if (filtered.length === 0) return <div className="text-sm text-muted-foreground">No orders found</div>;

                    return filtered.map((o) => (
                      <div key={String(o.id)} className="flex items-center justify-between rounded-md border p-3">
                        <div>
                          <div className="text-sm font-medium">{o.orderNumber || `#${o.id}`}</div>
                          <div className="text-xs text-muted-foreground">{o.customer?.name || 'Customer'} • {new Date(o.createdAt || '').toLocaleString()}</div>
                          <div className="mt-1 text-xs text-muted-foreground">{(o.items || []).map(it => `${it.name} × ${it.qty}`).join(', ')}</div>
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="text-sm font-medium">₹{o.total}</div>
                          <div className="text-xs text-muted-foreground">{o.status || '—'}</div>
                          <Button size="sm" onClick={() => fetchOrderDetails(o.id)}>View</Button>
                          <Button size="sm" variant="ghost" onClick={() => downloadInvoice(o.id)}>Invoice</Button>
                          <Button size="sm" variant="outline" onClick={() => markOrderShipped(o.id)}>Mark shipped</Button>
                          <Button size="sm" variant="ghost" onClick={() => updateTracking(o.id)}>Update tracking</Button>
                          <Button size="sm" variant="destructive" onClick={() => cancelOrder(o.id)}>Cancel</Button>
                        </div>
                      </div>
                    ));
                  })()
                )}
              </div>

              {selectedOrder && (
                <div className="mt-4 rounded-md border p-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-sm font-medium">Order {selectedOrder.orderNumber || selectedOrder.id}</div>
                      <div className="text-xs text-muted-foreground">{selectedOrder.customer?.name || 'Customer'} • {selectedOrder.customer?.email || ''}</div>
                    </div>
                    <div className="text-sm font-medium">₹{selectedOrder.total}</div>
                  </div>
                  <div className="mt-3">
                    <div className="text-sm font-medium">Items</div>
                    <ul className="mt-2 space-y-2">
                      {(selectedOrder.items || []).map((it) => (
                        <li key={it.id} className="flex items-center justify-between">
                          <div className="text-sm">{it.name} × {it.qty}</div>
                          <div className="text-sm">₹{it.price}</div>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </main>
      </div>
    </div>
  );
}
