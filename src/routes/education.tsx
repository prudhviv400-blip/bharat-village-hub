import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronRight, ScrollText } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { PageHeader } from "@/components/PageHeader";
import { LocationField, NearbyPlaces } from "@/components/NearbyPlaces";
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
      <LocationField />
      <NearbyPlaces
        heading="edu.nearby"
        categories={[
          { id: "schools", label: "edu.schools" },
          { id: "govSchools", label: "edu.govSchools" },
          { id: "colleges", label: "edu.colleges" },
          { id: "iti", label: "edu.iti" },
          { id: "anganwadi", label: "edu.anganwadi" },
        ]}
      />
      <Link to="/schemes" className="row mt-9">
        <ScrollText strokeWidth={1.5} className="size-5 shrink-0 text-sage" />
        <span className="flex-1">
          {t("edu.schemesLink")}
          <span className="block text-sm text-muted-foreground">{t("edu.schemesHelp")}</span>
        </span>
        <ChevronRight strokeWidth={1.5} className="size-5 text-sage rtl:rotate-180" />
      </Link>
    </AppShell>
  );
}
