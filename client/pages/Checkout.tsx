import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";

export default function CheckoutComingSoon() {
  return (
    <div className="mx-auto max-w-2xl text-center">
      <h1 className="mb-2 text-2xl font-semibold tracking-tight">Checkout</h1>
      <p className="text-sm text-muted-foreground">Coming soon. This is a static demo flow.</p>
      <div className="mt-4 flex items-center justify-center gap-3">
        <Button asChild variant="outline"><Link to="/products">Continue Shopping</Link></Button>
        <Button asChild><Link to="/cart">View Cart</Link></Button>
      </div>
    </div>
  );
}
