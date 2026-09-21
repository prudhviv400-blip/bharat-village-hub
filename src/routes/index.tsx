import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { ChevronRight, HeartPulse, GraduationCap, Landmark, PlusCircle, Package, LocateFixed } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Logo } from "@/components/Logo";
import { LanguagePicker } from "@/components/LanguagePicker";
import { useAuth } from "@/lib/auth";
import { useProfile } from "@/lib/profile";
import { useI18n } from "@/lib/i18n";
import { indianStates, nextSeason, seasonWhenKey, suggestCrops } from "@/lib/crops";
import { reverseGeocode } from "@/lib/location";
import type { StringKey } from "@/lib/i18n-strings";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Rural Roots — Help for farmers and villages" },
      {
        name: "description",
        content:
          "Crop advice, weather alerts, nearby hospitals and schools, government schemes and a farmer market in your own language.",
      },
      { property: "og:title", content: "Rural Roots — Help for farmers and villages" },
      {
        property: "og:description",
        content: "Crop advice, weather alerts, hospitals, schools, schemes and a farmer market in 12 Indian languages.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const rows = [
  { to: "/health", label: "home.health", desc: "home.healthDesc", icon: HeartPulse },
  { to: "/education", label: "home.education", desc: "home.educationDesc", icon: GraduationCap },
  { to: "/schemes", label: "home.schemes", desc: "home.schemesDesc", icon: Landmark },
  { to: "/market/add", label: "home.addProduct", desc: "home.addProductDesc", icon: PlusCircle },
  { to: "/market/mine", label: "home.myProducts", desc: "home.myProductsDesc", icon: Package },
] as const satisfies readonly { to: string; label: StringKey; desc: StringKey; icon: unknown }[];

function greetingKey(): StringKey {
  const h = new Date().getHours();
  if (h < 12) return "home.morning";
  if (h < 17) return "home.afternoon";
  return "home.evening";
}

function StateCard() {
  const { setState, t } = useI18n();
  const [busy, setBusy] = useState(false);

  const detect = () => {
    if (!navigator.geolocation) return;
    setBusy(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const place = await reverseGeocode(pos.coords.latitude, pos.coords.longitude);
          if (place.state) setState(place.state);
        } finally {
          setBusy(false);
        }
      },
      () => setBusy(false),
      { timeout: 10000 },
    );
  };

  return (
    <section className="mt-8 border-y border-sand py-6">
      <p className="label-eyebrow">{t("home.stateCard")}</p>
      <p className="mt-2 text-muted-foreground">{t("home.stateCardHelp")}</p>
      <select className="field mt-4" defaultValue="" onChange={(e) => e.target.value && setState(e.target.value)}>
        <option value="" disabled>
          {t("common.chooseState")}
        </option>
        {indianStates.map((s) => (
          <option key={s} value={s}>
            {s}
          </option>
        ))}
      </select>
      <button type="button" className="btn-outline mt-3 w-full" onClick={detect} disabled={busy}>
        <LocateFixed strokeWidth={1.5} className="size-5 text-sage" />
        {busy ? t("common.detecting") : t("common.useLocation")}
      </button>
    </section>
  );
}

function Index() {
  const { user } = useAuth();
  const { data: profile } = useProfile(user?.id);
  const { state, t } = useI18n();
  const name = profile?.full_name?.trim().split(" ")[0];
  const season = nextSeason();
  const picks = suggestCrops(season, state ?? undefined).slice(0, 3);

  return (
    <AppShell>
      <div className="flex items-start justify-between gap-3">
        <Logo />
        <LanguagePicker />
      </div>

      <h1 className="mt-8 text-3xl">
        {t(greetingKey())}
        {name ? `, ${name}` : ""}
      </h1>
      <p className="mt-1 text-muted-foreground">{t("home.help")}</p>

      {!state && <StateCard />}

      <Link to="/agriculture" className="mt-8 block border-y border-sand py-5">
        <p className="label-eyebrow">{t("home.seasonLabel")}</p>
        <p className="mt-2 text-xl">
          {t(`season.${season.toLowerCase()}` as StringKey)} · {t(seasonWhenKey(season))}
        </p>
        <p className="mt-2 text-muted-foreground">
          {t("home.seasonCrops")}: {picks.map((c) => c.name).join(", ")}
        </p>
      </Link>

      <ul className="mt-8">
        {rows.map(({ to, label, desc, icon: Icon }) => (
          <li key={to}>
            <Link to={to} className="row">
              <Icon strokeWidth={1.5} className="size-6 shrink-0 text-sage" />
              <span className="flex-1">
                <span className="block text-lg">{t(label)}</span>
                <span className="block text-sm text-muted-foreground">{t(desc)}</span>
              </span>
              <ChevronRight strokeWidth={1.5} className="size-5 shrink-0 text-sand" />
            </Link>
          </li>
        ))}
      </ul>
    </AppShell>
  );
}
