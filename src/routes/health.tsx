import { createFileRoute } from "@tanstack/react-router";
import { Phone } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { PageHeader } from "@/components/PageHeader";
import { LocationField, NearbyPlaces } from "@/components/NearbyPlaces";
import { useT } from "@/lib/i18n";
import type { StringKey } from "@/lib/i18n-strings";

export const Route = createFileRoute("/health")({
  head: () => ({
    meta: [
      { title: "Health — Rural Roots" },
      { name: "description", content: "Emergency numbers and healthcare near Indian villages." },
      { property: "og:title", content: "Health — Rural Roots" },
      { property: "og:description", content: "Emergency numbers and healthcare near Indian villages." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: HealthPage,
});

const emergency: { num: string; label: StringKey }[] = [
  { num: "112", label: "health.112" },
  { num: "108", label: "health.108" },
  { num: "14555", label: "health.14555" },
];

function HealthPage() {
  const t = useT();
  return (
    <AppShell>
      <PageHeader title={t("health.title")} subtitle={t("health.subtitle")} />
      <p className="label-eyebrow">{t("health.emergency")}</p>
      <ul className="mt-2 mb-9">
        {emergency.map((e) => (
          <li key={e.num}>
            <a href={`tel:${e.num}`} className="row">
              <Phone strokeWidth={1.5} className="size-5 shrink-0 text-sage" />
              <span className="flex-1">{t(e.label)}</span>
              <span className="text-sm text-muted-foreground">{t("common.call")}</span>
            </a>
          </li>
        ))}
      </ul>
      <LocationField />
      <NearbyPlaces
        heading="health.nearby"
        categories={[
          { id: "hospitals", label: "health.hospitals" },
          { id: "phc", label: "health.phc" },
          { id: "pharmacy", label: "health.pharmacy" },
          { id: "blood", label: "health.blood" },
          { id: "vet", label: "health.vet" },
        ]}
      />
    </AppShell>
  );
}
