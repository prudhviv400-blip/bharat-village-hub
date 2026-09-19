import { createFileRoute, Link } from "@tanstack/react-router";
import { HeartPulse, GraduationCap, Landmark, PlusCircle, Package, CloudSun, ChevronRight, AlertTriangle } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useAuth } from "@/lib/auth";
import { useProfile } from "@/lib/profile";
import { useLocation } from "@/lib/location";
import { buildAlerts, describeCode, useWeather } from "@/lib/weather";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Rural Roots — Help for farmers and villages" },
      { name: "description", content: "Crop suggestions, weather alerts, nearby hospitals and schools, government schemes and a farmer market in your language." },
      { property: "og:title", content: "Rural Roots — Help for farmers and villages" },
      { property: "og:description", content: "Crop suggestions, weather alerts, nearby hospitals and schools, government schemes and a farmer market in your language." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const cards = [
  { to: "/health", label: "Health", desc: "Hospitals & health centres near you", icon: HeartPulse },
  { to: "/education", label: "Education", desc: "Schools & colleges nearby", icon: GraduationCap },
  { to: "/schemes", label: "Schemes", desc: "Government schemes you may get", icon: Landmark },
  { to: "/market/add", label: "Add Product", desc: "Sell your produce", icon: PlusCircle },
  { to: "/market/mine", label: "My Products", desc: "Edit or mark as sold", icon: Package },
] as const;

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

function Index() {
  const { user } = useAuth();
  const { data: profile } = useProfile(user?.id);
  const { location } = useLocation();
  const { data: weather } = useWeather(location?.lat, location?.lon);
  const name = profile?.full_name?.split(" ")[0];

  return (
    <AppShell>
      <p className="text-sm font-medium uppercase tracking-wide text-primary">Rural Roots</p>
      <h1 className="mt-1 text-3xl font-semibold tracking-tight">
        {greeting()}
        {name ? `, ${name}` : ""}
      </h1>
      <p className="mt-1 text-muted-foreground">How can we help you today?</p>

      <Link to="/agriculture" className="mt-6 block rounded-xl bg-accent px-4 py-3 text-accent-foreground">
        {weather ? (
          <div className="flex items-center gap-3">
            <CloudSun strokeWidth={1.5} className="size-7 shrink-0" />
            <div className="min-w-0 flex-1">
              <p className="font-medium">
                {Math.round(weather.tempNow)}°C · {describeCode(weather.code)} · {location?.name}
              </p>
              <p className="flex items-start gap-1 text-sm">
                {buildAlerts(weather)[0].level === "warning" && <AlertTriangle className="mt-0.5 size-4 shrink-0" strokeWidth={1.5} />}
                {buildAlerts(weather)[0].text}
              </p>
            </div>
            <ChevronRight strokeWidth={1.5} className="size-5 shrink-0" />
          </div>
        ) : (
          <div className="flex items-center gap-3">
            <CloudSun strokeWidth={1.5} className="size-7 shrink-0" />
            <p className="flex-1 text-sm">Set your location to see weather and climate alerts.</p>
            <ChevronRight strokeWidth={1.5} className="size-5 shrink-0" />
          </div>
        )}
      </Link>

      <ul className="mt-6 space-y-3">
        {cards.map(({ to, label, desc, icon: Icon }) => (
          <li key={to}>
            <Link to={to} className="card-link">
              <div className="icon-tile">
                <Icon strokeWidth={1.5} className="size-6" />
              </div>
              <div className="flex-1">
                <p className="text-lg font-medium">{label}</p>
                <p className="text-sm text-muted-foreground">{desc}</p>
              </div>
              <ChevronRight strokeWidth={1.5} className="size-5 text-muted-foreground" />
            </Link>
          </li>
        ))}
      </ul>
    </AppShell>
  );
}
