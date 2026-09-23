import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/AppShell";
import { PageHeader } from "@/components/PageHeader";
import { useT } from "@/lib/i18n";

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

function HealthPage() {
  const t = useT();
  return (
    <AppShell>
      <PageHeader title={t("health.title")} subtitle={t("health.subtitle")} />
    </AppShell>
  );
}