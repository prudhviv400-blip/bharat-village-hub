import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/AppShell";
import { PageHeader } from "@/components/PageHeader";
import { useT } from "@/lib/i18n";

export const Route = createFileRoute("/schemes")({
  head: () => ({
    meta: [
      { title: "Government schemes — Rural Roots" },
      { name: "description", content: "Find government schemes and learn how to apply." },
      { property: "og:title", content: "Government schemes — Rural Roots" },
      { property: "og:description", content: "Find government schemes and learn how to apply." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: SchemesPage,
});

function SchemesPage() {
  const t = useT();
  return (
    <AppShell>
      <PageHeader title={t("schemes.title")} subtitle={t("schemes.subtitle")} />
    </AppShell>
  );
}