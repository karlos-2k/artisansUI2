import { ArrowRight, BadgeCheck, Store } from "lucide-react";
import { Link } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

const roles = [
  {
    key: "customer",
    title: "Consumer",
    desc: "Shop, manage orders, and track deliveries.",
    icon: BadgeCheck,
    to: "/login/customer",
    gradient: "from-amber-600 to-orange-600",
  },
  {
    key: "seller",
    title: "Artisan",
    desc: "Manage products, inventory, and sales.",
    icon: Store,
    to: "/login/seller",
    gradient: "from-emerald-600 to-teal-600",
  },
];

export default function LoginChoose() {
  return (
    <div className="mx-auto max-w-6xl">
      <section className="relative mb-8 overflow-hidden rounded-2xl border bg-card/65 shadow-sm">
        <div aria-hidden className="absolute inset-0 bg-[url('https://images.pexels.com/photos/3738088/pexels-photo-3738088.jpeg')] bg-cover bg-center opacity-50" />
        <div className="relative z-10 px-6 py-16 text-center sm:px-10">
          <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">MAVIX</h1>
          <p className="mt-2 text-sm sm:text-base text-muted-foreground italic">A Vivid Experience of Handmade Masterpieces</p>
          <div className="mt-6 flex items-center justify-center">
            <Button asChild size="lg">
              <Link to="/products">Shop Now</Link>
            </Button>
          </div>
        </div>
        <div className="absolute inset-0 bg-gradient-to-t from-background/60 to-transparent" />
      </section>

      <div className="mb-4 text-center">
        <h2 className="text-2xl font-semibold tracking-tight">Choose how you want to sign in</h2>
      </div>

      <div className="relative overflow-hidden rounded-2xl border bg-card/65 p-6 shadow-sm backdrop-blur sm:p-8">
        <div aria-hidden className="pointer-events-none absolute inset-0 bg-[url('https://images.pexels.com/photos/3738088/pexels-photo-3738088.jpeg')] bg-cover bg-center opacity-40 blur-[1px]" />
        <div className="relative z-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-2">
          {roles.map(({ key, title, desc, icon: Icon, to, gradient }) => (
            <Card key={key} className="group overflow-hidden transition-all hover:shadow-md">
              <CardHeader>
              <div className={`mb-4 inline-flex h-10 w-10 items-center justify-center rounded-md bg-gradient-to-br ${gradient} text-white` }>
                <Icon className="h-5 w-5" />
              </div>
              <CardTitle className="text-lg">{title} Profile</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="mb-4 text-sm text-muted-foreground">{desc}</p>
              <Button asChild className="group/btn">
                <Link to={to}>
                  Continue
                  <ArrowRight className="ml-1 h-4 w-4 transition-transform group-hover/btn:translate-x-0.5" />
                </Link>
              </Button>
            </CardContent>
          </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
