import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/AppShell";
import { PageHeader } from "@/components/PageHeader";
import { useT } from "@/lib/i18n";

export const Route = createFileRoute("/education")({
  head: () => ({
    meta: [
      { title: "Education — Rural Roots" },
      { name: "description", content: "Schools, colleges and skill centres near Indian villages." },
      { property: "og:title", content: "Education — Rural Roots" },
      { property: "og:description", content: "Schools, colleges and skill centres near Indian villages." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: EducationPage,
});

function EducationPage() {
  const t = useT();
  return (
    <AppShell>
      <PageHeader title={t("edu.title")} subtitle={t("edu.subtitle")} />
    </AppShell>
  );
}