import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/AppShell";
import { PageHeader } from "@/components/PageHeader";
import { useT } from "@/lib/i18n";

export const Route = createFileRoute("/agriculture")({
  head: () => ({
    meta: [
      { title: "Crop advice — Rural Roots" },
      { name: "description", content: "Crop advice for your place and season." },
      { property: "og:title", content: "Crop advice — Rural Roots" },
      { property: "og:description", content: "Crop advice for your place and season." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AgriculturePage,
});

function AgriculturePage() {
  const t = useT();
  return (
    <AppShell>
      <PageHeader title={t("agri.title")} subtitle={t("agri.subtitle")} />
    </AppShell>
  );
}