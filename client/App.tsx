import "./global.css";

import { Toaster } from "@/components/ui/toaster";
import { createRoot } from "react-dom/client";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Index from "./pages/Index";
import NotFound from "./pages/NotFound";
import LoginChoose from "./pages/LoginChoose";
import RoleLogin from "./pages/RoleLogin";
import ArtisanProfilePage from "./pages/ArtisanProfile";
import ProductDetail from "./pages/ProductDetail";
import CartPage from "./pages/Cart";
import CheckoutComingSoon from "./pages/Checkout";
import OrdersPage from "./pages/Orders";
import WishlistPage from "./pages/Wishlist";
import AddProductPage from "./pages/AddProduct";
import MyProductsPage from "./pages/MyProducts";
import ArtisanDashboard from "./pages/ArtisanDashboard";
import PublicArtisanProfile from "./pages/PublicArtisanProfile";
import UserProfile from "./pages/UserProfile";

const queryClient = new QueryClient();

import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Header />
        <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          <Routes>
            <Route path="/" element={<LoginChoose />} />
            <Route path="/login/:role" element={<RoleLogin />} />
            <Route path="/artisan/profile" element={<ArtisanProfilePage />} />
            <Route path="/profile/artisan" element={<ArtisanProfilePage />} />
            <Route path="/artisan/:id" element={<PublicArtisanProfile />} />
            <Route path="/products/:id" element={<ProductDetail />} />
            <Route path="/cart" element={<CartPage />} />
            <Route path="/checkout" element={<CheckoutComingSoon />} />
            <Route path="/orders" element={<OrdersPage />} />
            <Route path="/wishlist" element={<WishlistPage />} />
            <Route path="/products/add" element={<AddProductPage />} />
            <Route path="/my-products" element={<MyProductsPage />} />
            <Route path="/artisan/dashboard" element={<ArtisanDashboard />} />
            <Route path="/user/profile" element={<UserProfile />} />
            <Route path="/profile/consumer" element={<UserProfile />} />
            <Route path="/admin/login-activity" element={<Index />} />
            {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </main>
        <Footer />
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

const container = document.getElementById("root")! as HTMLElement & { _reactRoot?: ReturnType<typeof createRoot> };
const existing = container._reactRoot;
const root = existing ?? createRoot(container);
if (!existing) container._reactRoot = root;
root.render(<App />);
export { App };