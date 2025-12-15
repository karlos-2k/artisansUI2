import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

function normalizeRole(r: any): "seller" | "customer" | "" {
  const v = String(r || "").toLowerCase();
  if (v === "artisan" || v === "seller") return "seller";
  if (v === "consumer" || v === "customer") return "customer";
  return "";
}

export default function AddProductPage() {
  const navigate = useNavigate();
  useEffect(() => {
    try { const raw = localStorage.getItem("auth_session"); const s = raw ? JSON.parse(raw) : null; if (normalizeRole(s?.role) !== "seller") navigate("/", { replace: true }); } catch { navigate("/", { replace: true }); }
  }, [navigate]);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [stock, setStock] = useState("");
  const [category, setCategory] = useState("");

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="mb-4 text-2xl font-semibold tracking-tight">Add Product</h1>
      <Card>
        <CardHeader><CardTitle>Product Details</CardTitle></CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2"><label className="mb-1 block text-xs">Product Name</label><Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Handmade Vase" /></div>
          <div className="sm:col-span-2"><label className="mb-1 block text-xs">Description</label><Textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Short description" rows={5} /></div>
          <div><label className="mb-1 block text-xs">Price</label><Input type="number" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="45" /></div>
          <div><label className="mb-1 block text-xs">Stock</label><Input type="number" value={stock} onChange={(e) => setStock(e.target.value)} placeholder="10" /></div>
          <div className="sm:col-span-2"><label className="mb-1 block text-xs">Category</label><Input value={category} onChange={(e) => setCategory(e.target.value)} placeholder="Home Decor" /></div>
          <div className="sm:col-span-2"><label className="mb-1 block text-xs">Upload Image</label><Input type="file" accept="image/*" /></div>
          <div className="sm:col-span-2 flex items-center justify-end">
            <Button type="button" onClick={() => { toast.success("Product submitted (demo)"); navigate("/products"); }}>Submit</Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
